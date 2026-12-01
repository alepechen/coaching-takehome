import { Inject, Injectable, Logger } from '@nestjs/common';
import { CLOCK } from '../../shared/clock';
import type { Clock } from '../../shared/clock';
import { assertCanCancel } from '../domain/booking.rules';
import { NotFound, SessionNotActive } from '../domain/errors';
import { SESSION_EVENTS } from '../ports/session-events.port';
import type { SessionEvents } from '../ports/session-events.port';
import { publishAfterCommit, toSessionEvent } from './session-event';
import { withCancellable } from './session-with-cancellable';
import type { SessionWithCancellable } from './session-with-cancellable';
import { SESSION_REPOSITORY } from './session.repository';
import type { SessionRepository } from './session.repository';

/** No access check: suspended students may still cancel. */
@Injectable()
export class CancelSession {
  private readonly logger = new Logger(CancelSession.name);

  constructor(
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(SESSION_EVENTS) private readonly sessionEvents: SessionEvents,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    studentId: string,
    sessionId: string,
  ): Promise<SessionWithCancellable> {
    const session = await this.sessions.findById(sessionId);
    // Someone else's session looks like a missing one.
    if (!session || session.studentId !== studentId) {
      throw new NotFound('Session not found');
    }
    assertCanCancel(session, this.clock.now());

    const cancelled = await this.sessions.cancelIfBooked(sessionId);
    if (!cancelled) {
      throw new SessionNotActive('This session is not active');
    }

    const event = toSessionEvent(
      'SESSION_CANCELLED',
      cancelled,
      this.clock.now(),
    );
    await publishAfterCommit(this.logger, () =>
      this.sessionEvents.sessionCancelled(event),
    );
    return withCancellable(cancelled, this.clock.now());
  }
}
