import type { NotificationType, NotificationView } from '@contracts';
import { GENERIC_ERROR_MESSAGE } from '../../shared/http/api-error';
import { formatInZone } from '../../shared/time/zone';
import { useCoaches, useCurrentUser } from '../identity';
import { useMyNotifications } from './hooks';

const OUTCOMES: Record<NotificationType, string> = {
  SESSION_BOOKED: 'booked',
  SESSION_CANCELLED: 'cancelled',
};

export function InboxPage() {
  const user = useCurrentUser();
  const coaches = useCoaches();
  const notifications = useMyNotifications();

  if (!user) return null;
  const { timeZone } = user;

  function describe({ type, payload }: NotificationView): string {
    const coach = coaches.data?.find(({ id }) => id === payload.coachId);
    const name = coach?.displayName ?? 'your coach';
    const start = formatInZone(payload.startsAt, timeZone, 'dayTime');
    return `Your session with ${name} on ${start} was ${OUTCOMES[type]}.`;
  }

  return (
    <>
      <h1>Inbox</h1>
      <p>Times are in {timeZone}.</p>
      {notifications.isPending && <p>Loading…</p>}
      {notifications.isError && <p role="alert">{GENERIC_ERROR_MESSAGE}</p>}
      {notifications.data?.length === 0 && <p>No notifications yet.</p>}
      {/* The API sends them newest first. */}
      <ul>
        {notifications.data?.map((notification) => (
          <li key={notification.id}>{describe(notification)}</li>
        ))}
      </ul>
    </>
  );
}
