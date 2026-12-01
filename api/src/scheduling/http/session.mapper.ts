import type { SessionView } from '@contracts';
import type { SessionWithCancellable } from '../application/session-with-cancellable';

export function toSessionView(session: SessionWithCancellable): SessionView {
  return {
    id: session.id,
    blockId: session.blockId,
    coachId: session.coachId,
    studentId: session.studentId,
    startsAt: session.startsAt.toISOString(),
    endsAt: session.endsAt.toISOString(),
    status: session.status,
    bookedAt: session.bookedAt.toISOString(),
    cancelledAt: session.cancelledAt?.toISOString() ?? null,
    cancellable: session.cancellable,
  };
}
