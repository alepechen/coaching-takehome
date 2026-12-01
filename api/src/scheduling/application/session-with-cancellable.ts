import { canCancel } from '../domain/booking.rules';
import type { Session } from '../domain/session';

export type SessionWithCancellable = Session & { cancellable: boolean };

export function withCancellable(
  session: Session,
  now: Date,
): SessionWithCancellable {
  return { ...session, cancellable: canCancel(session, now) };
}
