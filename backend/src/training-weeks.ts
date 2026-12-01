const weekMs = 7 * 24 * 60 * 60 * 1000;

// Mondays (UTC, YYYY-MM-DD) of the last 8 ISO weeks, oldest first; the last one is the week of `now`.
export function weekStarts(now: Date): string[] {
  const monday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  return Array.from({ length: 8 }, (_, index) => new Date(monday - (7 - index) * weekMs).toISOString().slice(0, 10));
}
