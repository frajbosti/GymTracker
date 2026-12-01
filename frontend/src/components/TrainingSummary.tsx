import { useEffect, useMemo, useState } from 'react';
import type { AuthClient } from '../api/auth';
import { createProgressApi, type TrainingSummaryData } from '../api/progress';
import { Button, EmptyState } from './ui';

// Weeks are UTC calendar dates, so format them in UTC to avoid shifting the day.
const formatWeek = (weekStart: string) => new Date(weekStart).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export default function TrainingSummary({ client }: { client: AuthClient }) {
  const api = useMemo(() => createProgressApi(client), [client]);
  const [summary, setSummary] = useState<TrainingSummaryData | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setSummary(null); setError('');
    api.summary(controller.signal).then(data => {
      if (!controller.signal.aborted) setSummary(data);
    }).catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [api, attempt]);
  return <section className="panel progress-panel mt-6"><div className="section-heading"><div><h2>Training summary</h2><p className="muted small">Completed workouts in total and in the last 8 weeks (Monday to Sunday, UTC)</p></div></div>
    {error ? <><p role="alert" className="field-error">{error}</p><Button onClick={() => setAttempt(value => value + 1)}>Retry loading summary</Button></>
      : !summary ? <p role="status">Loading training summary…</p>
      : !summary.totalCompleted ? <EmptyState title="No completed workouts yet">Finish a workout to see your training summary here.</EmptyState>
      : <><p>Total completed workouts: <strong>{summary.totalCompleted}</strong></p><div className="overflow-x-auto"><table><caption>Completed workouts per week</caption><thead><tr><th scope="col">Week starting</th><th scope="col">Completed workouts</th></tr></thead><tbody>{summary.weeks.map(week => <tr key={week.weekStart}><td>{formatWeek(week.weekStart)}</td><td>{week.count}</td></tr>)}</tbody></table></div></>}
  </section>;
}
