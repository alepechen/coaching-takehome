import type { TimeRange } from './block';
import {
  BookingLimitReached,
  CancellationTooLate,
  SessionNotActive,
  SlotAlreadyBooked,
  SlotInPast,
} from './errors';
import type { Session } from './session';

export const MAX_UPCOMING_SESSIONS = 3;
export const CANCELLATION_NOTICE_HOURS = 24;

const HOUR_MS = 60 * 60_000;

/** `upcomingCount` is what the student holds before this booking. */
export function assertWithinBookingLimit(upcomingCount: number): void {
  if (upcomingCount >= MAX_UPCOMING_SESSIONS) {
    throw new BookingLimitReached(
      `You can hold at most ${MAX_UPCOMING_SESSIONS} upcoming sessions`,
    );
  }
}

export function assertBookable(block: TimeRange, now: Date): void {
  if (block.startsAt.getTime() <= now.getTime()) {
    throw new SlotInPast('This slot has already started');
  }
}

export function assertSlotFree(slotTaken: boolean): void {
  if (slotTaken) {
    throw new SlotAlreadyBooked('This slot is already booked');
  }
}

/** Cancelling exactly 24 hours before the start is still allowed. */
export function canCancel(
  session: Pick<Session, 'status' | 'startsAt'>,
  now: Date,
): boolean {
  const deadline =
    session.startsAt.getTime() - CANCELLATION_NOTICE_HOURS * HOUR_MS;
  return session.status === 'BOOKED' && now.getTime() <= deadline;
}

export function assertCanCancel(
  session: Pick<Session, 'status' | 'startsAt'>,
  now: Date,
): void {
  if (session.status !== 'BOOKED') {
    throw new SessionNotActive('This session is not active');
  }
  if (!canCancel(session, now)) {
    throw new CancellationTooLate(
      `Sessions can be cancelled up to ${CANCELLATION_NOTICE_HOURS} hours before they start`,
    );
  }
}

/** `SessionRepository` counts upcoming sessions with this same rule. */
export function isUpcoming(
  session: Pick<Session, 'status' | 'startsAt'>,
  now: Date,
): boolean {
  return (
    session.status === 'BOOKED' && session.startsAt.getTime() > now.getTime()
  );
}
