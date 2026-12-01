import { Router } from 'express';
import { z } from 'zod';
import { prisma } from './db.js';
import { authenticatedUser, HttpError } from './permissions.js';
import { weekStarts } from './training-weeks.js';

const noQuery = z.strictObject({});
export const progressSummaryRouter = Router();
progressSummaryRouter.get('/', async (req, res) => {
  if (!noQuery.safeParse(req.query).success) throw new HttpError(400, 'Progress summary does not accept query parameters');
  const memberId = authenticatedUser(res).id;
  const starts = weekStarts(new Date());
  const from = new Date(`${starts[0]}T00:00:00Z`);
  const to = new Date(`${starts[7]}T00:00:00Z`);
  to.setUTCDate(to.getUTCDate() + 7);
  const totalCompleted = await prisma.workoutSession.count({ where: { memberId, status: 'COMPLETED' } });
  const rows = await prisma.$queryRaw<{ weekStart: string; count: number }[]>`
    SELECT to_char(date_trunc('week', finished_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS "weekStart",
           COUNT(*)::int AS "count"
    FROM workout_sessions
    WHERE member_id = ${memberId}::uuid AND status = 'COMPLETED'
      AND finished_at >= ${from.toISOString()}::timestamptz AND finished_at < ${to.toISOString()}::timestamptz
    GROUP BY 1
  `;
  const counts = new Map(rows.map(row => [row.weekStart, row.count]));
  res.json({ totalCompleted, weeks: starts.map(weekStart => ({ weekStart, count: counts.get(weekStart) ?? 0 })) });
});
