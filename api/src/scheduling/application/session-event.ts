import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { Session } from '../domain/session';

export function toSessionEvent<
  T extends 'SESSION_BOOKED' | 'SESSION_CANCELLED',
>(type: T, session: Session, occurredAt: Date) {
  return {
    type,
    eventId: randomUUID(),
    occurredAt: occurredAt.toISOString(),
    sessionId: session.id,
    studentId: session.studentId,
    coachId: session.coachId,
    startsAt: session.startsAt.toISOString(),
    endsAt: session.endsAt.toISOString(),
  };
}

/**
 * Publishes an event for a change that is already committed, so a failure is
 * logged and never fails the request. Delivery is at-most-once.
 */
export async function publishAfterCommit(
  logger: Logger,
  publish: () => Promise<void>,
): Promise<void> {
  try {
    await publish();
  } catch (error) {
    logger.error(
      'Failed to publish a session event',
      error instanceof Error ? error.stack : String(error),
    );
  }
}
