import type { SessionView } from '@contracts';
import { useState } from 'react';
import { GENERIC_ERROR_MESSAGE } from '../../../shared/http/api-error';
import { nowUtc } from '../../../shared/time/now';
import { formatInZone, timeUntil } from '../../../shared/time/zone';
import { useCoaches, useCurrentUser } from '../../identity';
import { schedulingErrorMessage } from '../errors';
import { useCancelSession, useMySessions } from '../hooks';

export function MySessionsPage() {
  const user = useCurrentUser();
  const coaches = useCoaches();
  const [showAll, setShowAll] = useState(false);
  const sessions = useMySessions(showAll ? 'all' : 'upcoming');
  const cancellation = useCancelSession();

  if (!user) return null;
  const { timeZone } = user;

  function coachName(coachId: string): string {
    const coach = coaches.data?.find(({ id }) => id === coachId);
    return coach?.displayName ?? 'your coach';
  }

  function describe(session: SessionView): string {
    const start = formatInZone(session.startsAt, timeZone, 'dayTime');
    const end = formatInZone(session.endsAt, timeZone, 'time');
    return `${start}–${end} with ${coachName(session.coachId)}`;
  }

  return (
    <>
      <h1>My sessions</h1>
      <label>
        <input
          type="checkbox"
          checked={showAll}
          onChange={(event) => setShowAll(event.target.checked)}
        />{' '}
        Show all sessions
      </label>
      <p>Times are in {timeZone}.</p>
      {cancellation.error && (
        <p role="alert">{schedulingErrorMessage(cancellation.error)}</p>
      )}
      {sessions.isPending && <p>Loading…</p>}
      {sessions.isError && <p role="alert">{GENERIC_ERROR_MESSAGE}</p>}
      {sessions.data?.length === 0 && (
        <p>{showAll ? 'No sessions yet.' : 'No upcoming sessions.'}</p>
      )}
      <ul>
        {sessions.data?.map((session) => (
          <li key={session.id}>
            {describe(session)}{' '}
            {session.status === 'CANCELLED' ? (
              <em>Cancelled</em>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!session.cancellable || cancellation.isPending}
                  onClick={() => cancellation.mutate(session.id)}
                >
                  Cancel
                </button>
                {!session.cancellable && (
                  <small>
                    {' '}
                    Starts in {timeUntil(session.startsAt, nowUtc())}. Too late
                    to cancel (less than 24 hours before the session).
                  </small>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
