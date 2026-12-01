import { Injectable } from '@nestjs/common';
// Types only: the one scheduling file other modules may import.
import type {
  SessionBooked,
  SessionCancelled,
} from '../../scheduling/contracts/session-events';
import type { NewNotification } from '../domain/notification';
import { NotificationService } from '../services/notification.service';

/**
 * Scheduling's `SessionEvents` port, fed into the student's inbox. It doesn't
 * import the port: `AppModule` binds it, and TypeScript checks the shape there.
 * SMS and email will plug in behind the same port.
 */
@Injectable()
export class NotifyOnSessionEvents {
  constructor(private readonly notifications: NotificationService) {}

  sessionBooked(event: SessionBooked): Promise<void> {
    return this.notifications.notify(toNotification(event));
  }

  sessionCancelled(event: SessionCancelled): Promise<void> {
    return this.notifications.notify(toNotification(event));
  }
}

/** Only the student is notified. */
function toNotification(
  event: SessionBooked | SessionCancelled,
): NewNotification {
  return {
    eventId: event.eventId,
    recipientId: event.studentId,
    type: event.type,
    payload: {
      sessionId: event.sessionId,
      coachId: event.coachId,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
    },
  };
}
