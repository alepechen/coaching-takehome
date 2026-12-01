import { Inject, Injectable, Logger } from '@nestjs/common';
import { CLOCK } from '../../shared/clock';
import type { Clock } from '../../shared/clock';
import {
  assertBookable,
  assertSlotFree,
  assertWithinBookingLimit,
} from '../domain/booking.rules';
import { BookingNotAllowed } from '../domain/errors';
import { SESSION_EVENTS } from '../ports/session-events.port';
import type { SessionEvents } from '../ports/session-events.port';
import { STUDENT_ACCESS } from '../ports/student-access.port';
import type { StudentAccess } from '../ports/student-access.port';
import { publishAfterCommit, toSessionEvent } from './session-event';
import { withCancellable } from './session-with-cancellable';
import type { SessionWithCancellable } from './session-with-cancellable';
import { SESSION_REPOSITORY } from './session.repository';
import type { SessionRepository } from './session.repository';

/** The only way to book: its locks are what prevent double booking. */
@Injectable()
export class BookSession {
  private readonly logger = new Logger(BookSession.name);

  constructor(
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(STUDENT_ACCESS) private readonly studentAccess: StudentAccess,
    @Inject(SESSION_EVENTS) private readonly sessionEvents: SessionEvents,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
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
}
