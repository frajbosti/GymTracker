import { expect, it } from 'vitest';
import { weekStarts } from './training-weeks.js';

it('returns 8 consecutive Mondays from the oldest to the current week', () => {
  expect(weekStarts(new Date('2026-12-02T12:00:00Z'))).toEqual([
    '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30',
  ]);
});

it('keeps Sunday until its last millisecond in the week that started the previous Monday', () => {
  expect(weekStarts(new Date('2026-12-06T23:59:59.999Z')).at(-1)).toBe('2026-11-30');
});

it('starts a new week on Monday at 00:00 UTC', () => {
  expect(weekStarts(new Date('2026-12-07T00:00:00.000Z')).slice(-2)).toEqual(['2026-11-30', '2026-12-07']);
});

it('crosses the year boundary', () => {
  expect(weekStarts(new Date('2027-01-01T12:00:00Z'))).toEqual([
    '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28',
  ]);
});
