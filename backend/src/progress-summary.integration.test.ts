import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import type { Role, WorkoutStatus } from '@prisma/client';
import { createApp } from './app.js';
import { prisma } from './db.js';
import { weekStarts } from './training-weeks.js';

const secret = 'summary-test-secret-at-least-32-characters';
const app = createApp('http://localhost:5173', secret);
const users: string[] = [];
let member: string;
const bearer = (id: string) => `Bearer ${jwt.sign({ sid: id }, secret, { subject: id, issuer: 'gymtracker', audience: 'gymtracker-api', expiresIn: 3600 })}`;
async function account(role: Role) {
  const row = await prisma.user.create({ data: { email: `${randomUUID()}@summary.test`, displayName: role, passwordHash: 'not-used', role } }); users.push(row.id);
  await prisma.authSession.create({ data: { id: row.id, userId: row.id, tokenHash: randomUUID(), expiresAt: new Date(Date.now() + 86400000) } });
  return row.id;
}
async function workout(finishedAt: Date | null, { actor = member, status = 'COMPLETED' as WorkoutStatus, startedAt = finishedAt ?? new Date() } = {}) {
  const program = await prisma.workoutProgram.create({ data: { ownerId: actor, name: 'Summary plan', days: { create: { dayNumber: 1, title: 'Day' } } }, include: { days: true } });
  await prisma.workoutSession.create({ data: { memberId: actor, programDayId: program.days[0].id, status, startedAt, finishedAt } });
}
const summary = (actor = member) => request(app).get('/api/progress/summary').set('Authorization', bearer(actor));
const emptyWeeks = () => weekStarts(new Date()).map(weekStart => ({ weekStart, count: 0 }));
const counts = (body: { weeks: { count: number }[] }) => body.weeks.map(week => week.count);
// Freezes only Date, so that a test cannot cross a week boundary while it runs.
function frozenWeeks() {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() });
  const mondays = weekStarts(new Date()).map(day => new Date(`${day}T00:00:00.000Z`));
  const offset = (date: Date, milliseconds: number) => new Date(date.getTime() + milliseconds);
  return { mondays, offset };
}

beforeAll(async () => {
  const require = createRequire(import.meta.url);
  execFileSync(process.execPath, [join(dirname(require.resolve('prisma/package.json')), 'build/index.js'), 'migrate', 'deploy'], { stdio: 'pipe' });
  member = await account('MEMBER');
}, 30_000);
afterEach(async () => {
  vi.useRealTimers();
  await prisma.workoutSession.deleteMany({ where: { memberId: { in: users } } });
});
afterAll(async () => {
  try {
    await prisma.programDay.deleteMany({ where: { program: { ownerId: { in: users } } } });
    await prisma.workoutProgram.deleteMany({ where: { ownerId: { in: users } } });
    await prisma.user.deleteMany({ where: { id: { in: users } } });
  } finally { await prisma.$disconnect(); }
});

it('returns zero totals and 8 empty weeks for a user without workouts', async () => {
  const response = await summary();
  expect(response.status).toBe(200); expect(response.headers['cache-control']).toBe('no-store');
  expect(response.body).toEqual({ totalCompleted: 0, weeks: emptyWeeks() });
});
it('counts only completed workouts and keeps weeks without them at zero', async () => {
  const { mondays } = frozenWeeks();
  await workout(mondays[3]); await workout(mondays[3]); await workout(mondays[7]);
  await workout(mondays[5], { status: 'IN_PROGRESS' });
  const response = await summary();
  expect(response.body.totalCompleted).toBe(3);
  expect(counts(response.body)).toEqual([0, 0, 0, 2, 0, 0, 0, 1]);
});
it('assigns a workout to the week of finished_at, not started_at', async () => {
  const { mondays, offset } = frozenWeeks();
  await workout(mondays[4], { startedAt: offset(mondays[4], -3_600_000) });
  expect(counts((await summary()).body)).toEqual([0, 0, 0, 0, 1, 0, 0, 0]);
});
it('splits weeks at Monday 00:00 UTC', async () => {
  const { mondays, offset } = frozenWeeks();
  await workout(mondays[0]);
  await workout(offset(mondays[1], -1));
  await workout(mondays[1]);
  await workout(offset(mondays[7], -1));
  await workout(mondays[7]);
  expect(counts((await summary()).body)).toEqual([2, 1, 0, 0, 0, 0, 1, 1]);
});
it('includes older workouts and workouts without finished_at only in the total', async () => {
  const { mondays, offset } = frozenWeeks();
  await workout(offset(mondays[0], -1));
  await workout(null);
  expect((await summary()).body).toEqual({ totalCompleted: 2, weeks: emptyWeeks() });
});
it('returns only own workouts, also for a trainer with a linked member', async () => {
  const { mondays } = frozenWeeks();
  const trainer = await account('TRAINER');
  const link = await prisma.trainerLink.create({ data: { trainerId: trainer, memberId: member, status: 'ACCEPTED' } });
  try {
    await workout(mondays[7]); await workout(mondays[7]);
    await workout(mondays[6], { actor: trainer });
    const own = await summary(trainer);
    expect(own.status).toBe(200); expect(own.body.totalCompleted).toBe(1);
    expect(counts(own.body)).toEqual([0, 0, 0, 0, 0, 0, 1, 0]);
    const members = (await summary()).body;
    expect(members.totalCompleted).toBe(2);
    expect(counts(members)).toEqual([0, 0, 0, 0, 0, 0, 0, 2]);
  } finally { await prisma.trainerLink.delete({ where: { id: link.id } }); }
});
it('rejects unauthenticated requests with 401', async () => {
  expect((await request(app).get('/api/progress/summary')).status).toBe(401);
});
it('rejects an administrator with 403', async () => {
  expect((await summary(await account('ADMIN'))).status).toBe(403);
});
it.each([{ memberId: randomUUID() }, { weeks: '4' }, { unknown: '' }])('rejects the query parameters %j with 400', async query => {
  expect((await summary().query(query)).status).toBe(400);
});
