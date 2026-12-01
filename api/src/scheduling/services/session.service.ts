import type { SessionScope } from '@contracts';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { CLOCK } from '../../shared/clock';
import type { Clock } from '../../shared/clock';
import {
  assertBookable,
  assertCanCancel,
  assertSlotFree,
  assertWithinBookingLimit,
} from '../domain/booking.rules';
import {
  BookingNotAllowed,
  NotFound,
  SessionNotActive,
} from '../domain/errors';
import { SESSION_EVENTS } from '../ports/session-events.port';
import type { SessionEvents } from '../ports/session-events.port';
import { STUDENT_ACCESS } from '../ports/student-access.port';
import type { StudentAccess } from '../ports/student-access.port';
import { SESSION_REPOSITORY } from '../repositories/session.repository';
import type { SessionRepository } from '../repositories/session.repository';
import { publishAfterCommit, toSessionEvent } from './session-event';
import { withCancellable } from './session-with-cancellable';
import type { SessionWithCancellable } from './session-with-cancellable';

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(STUDENT_ACCESS) private readonly studentAccess: StudentAccess,
    @Inject(SESSION_EVENTS) private readonly sessionEvents: SessionEvents,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** The only way to book: its locks are what prevent double booking. */
  async book(
    studentId: string,
    blockId: string,
  ): Promise<SessionWithCancellable> {
    // Outside the transaction on purpose: this may become a network call.
    if (!(await this.studentAccess.canBook(studentId))) {
      throw new BookingNotAllowed('Your account is not allowed to book');
    }

    const now = this.clock.now();
    const session = await this.sessions.bookAtomically(
      { studentId, blockId, now },
      ({ block, slotTaken, upcomingCount }) => {
        assertBookable(block, now);
        assertSlotFree(slotTaken);
        assertWithinBookingLimit(upcomingCount);
      },
    );

    const event = toSessionEvent('SESSION_BOOKED', session, this.clock.now());
    await publishAfterCommit(this.logger, () =>
      this.sessionEvents.sessionBooked(event),
    );
    return withCancellable(session, this.clock.now());
  }

  /** No access check: suspended students may still cancel. */
  async cancel(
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

  /** No access check: suspended students can still see their sessions. */
  async listMine(
    studentId: string,
    scope: SessionScope,
  ): Promise<SessionWithCancellable[]> {
    const now = this.clock.now();
    const sessions =
      scope === 'all'
        ? await this.sessions.listAll(studentId)
        : await this.sessions.listUpcoming(studentId, now);
    return sessions.map((session) => withCancellable(session, now));
  }
}
