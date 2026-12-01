// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createAuthClient } from '../api/auth';
import TrainingSummary from './TrainingSummary';

const ok = (data: unknown) => ({ ok: true, status: 200, json: async () => data });
const mondays = ['2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];
const data = (totalCompleted = 12, counts = [2, 0, 1, 0, 0, 3, 0, 4]) => ({ totalCompleted, weeks: mondays.map((weekStart, index) => ({ weekStart, count: counts[index] })) });
const empty = data(0, [0, 0, 0, 0, 0, 0, 0, 0]);
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
async function open(response: unknown = ok(data())) {
  const fetch = vi.fn().mockResolvedValueOnce(ok({ accessToken: 'token', tokenType: 'Bearer', expiresIn: 3600, user: { id: 'member', displayName: 'Member', role: 'MEMBER', isActive: true } })).mockResolvedValueOnce(response);
  vi.stubGlobal('fetch', fetch); const client = createAuthClient(); await client.login('a@b.com', 'password');
  const view = render(<TrainingSummary client={client}/>);
  return { fetch, ...view };
}
const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1).map(row => within(row).getAllByRole('cell').map(cell => cell.textContent));

it('shows the total and all 8 weeks from the oldest to the current one', async () => {
  const { fetch } = await open();
  expect((await screen.findByText('Total completed workouts:', { exact: false })).textContent).toBe('Total completed workouts: 12');
  expect(screen.getByRole('heading', { name: 'Training summary' })).toBeTruthy();
  expect(rows()).toEqual([
    ['12 Oct 2026', '2'], ['19 Oct 2026', '0'], ['26 Oct 2026', '1'], ['2 Nov 2026', '0'],
    ['9 Nov 2026', '0'], ['16 Nov 2026', '3'], ['23 Nov 2026', '0'], ['30 Nov 2026', '4'],
  ]);
  expect(fetch.mock.calls[1][0]).toContain('/api/progress/summary');
  expect((fetch.mock.calls[1][1].headers as Headers).get('Authorization')).toBe('Bearer token');
});
it('shows a loading status and cancels the request when removed', async () => {
  const { fetch, unmount } = await open(new Promise(() => {}));
  expect(screen.getByRole('status').textContent).toBe('Loading training summary…');
  const signal = fetch.mock.calls[1][1].signal as AbortSignal;
  expect(signal.aborted).toBe(false); unmount(); expect(signal.aborted).toBe(true);
});
it('shows a message when there are no completed workouts', async () => {
  await open(ok(empty));
  expect(await screen.findByText('No completed workouts yet')).toBeTruthy();
  expect(screen.queryByRole('table')).toBeNull(); expect(screen.queryByRole('status')).toBeNull();
});
it('shows data when all completed workouts are older than 8 weeks', async () => {
  await open(ok(data(3, [0, 0, 0, 0, 0, 0, 0, 0])));
  expect(await screen.findByRole('table')).toBeTruthy();
  expect(rows()).toHaveLength(8); expect(screen.queryByText('No completed workouts yet')).toBeNull();
});
it('shows an error and loads the summary again on retry', async () => {
  const { fetch } = await open({ ok: false, status: 500, json: async () => ({ error: 'Internal server error' }) });
  expect((await screen.findByRole('alert')).textContent).toBe('Could not load progress. Please try again.');
  expect(screen.queryByRole('table')).toBeNull();
  fetch.mockResolvedValueOnce(ok(data()));
  fireEvent.click(screen.getByRole('button', { name: 'Retry loading summary' }));
  expect(await screen.findByRole('table')).toBeTruthy(); expect(screen.queryByRole('alert')).toBeNull();
});
it('reports an incomplete response as an error', async () => {
  await open(ok({ totalCompleted: 1, weeks: data().weeks.slice(1) }));
  expect(await screen.findByRole('alert')).toBeTruthy(); expect(screen.queryByRole('table')).toBeNull();
});
