// Internal events: the only scheduling file that other modules may import.

type SessionEventBase = {
  eventId: string; // uuid, used for idempotency
  occurredAt: string; // ISO-8601 UTC, from the Clock
  sessionId: string;
  studentId: string;
  coachId: string;
  startsAt: string;
  endsAt: string;
};

export type SessionBooked = SessionEventBase & { type: 'SESSION_BOOKED' };
export type SessionCancelled = SessionEventBase & { type: 'SESSION_CANCELLED' };
