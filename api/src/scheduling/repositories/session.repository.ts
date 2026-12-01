import type { Block } from '../domain/block';
import type { Session } from '../domain/session';

/** What the booking rules need to know, read while the locks are held. */
export type BookingContext = {
  block: Block;
  slotTaken: boolean;
  upcomingCount: number;
};

export interface SessionRepository {
  /**
   * Books a block in one transaction, serialized per student and per block.
   * `check` throws a DomainError to abort. Throws `NotFound` for an unknown
   * block and `Busy` if the locks can't be had in time.
   */
  bookAtomically(
    input: { studentId: string; blockId: string; now: Date },
    check: (context: BookingContext) => void,
  ): Promise<Session>;

  findById(sessionId: string): Promise<Session | null>;

  /**
   * Cancels the session only if it is still BOOKED, and returns it. Returns
   * null if it isn't, e.g. because a parallel cancel got there first.
   */
  cancelIfBooked(sessionId: string): Promise<Session | null>;

  /** BOOKED sessions that start after `now`, ordered by start time. */
  listUpcoming(studentId: string, now: Date): Promise<Session[]>;

  /** Every session of the student, ordered by start time. */
  listAll(studentId: string): Promise<Session[]>;
}

export const SESSION_REPOSITORY = Symbol('SESSION_REPOSITORY');
