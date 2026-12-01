import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { pgErrorCode } from '../../shared/pg-error';
import { PrismaService } from '../../shared/prisma.service';
import { Busy, NotFound } from '../domain/errors';
import type { Block } from '../domain/block';
import type { Session } from '../domain/session';

const TRANSACTION_OPTIONS = {
  // Each statement must see what the previous lock holder committed.
  isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  maxWait: 5_000, // to get a connection
  timeout: 10_000, // for the whole transaction
};

// The transaction timeout can't interrupt a statement that is waiting for a
// lock, so Postgres has to give up on the wait itself. Two locks at 4 s each
// stay within the transaction timeout.
const LOCK_TIMEOUT = '4s';
const LOCK_NOT_AVAILABLE = '55P03';

/** Prisma's code for a transaction that could not start or ran out of time. */
const TRANSACTION_API_ERROR = 'P2028';

/** The repository form of `isUpcoming`. */
function upcoming(studentId: string, now: Date) {
  return { studentId, status: 'BOOKED', startsAt: { gt: now } } as const;
}

function isContention(error: unknown): boolean {
  return (
    pgErrorCode(error) === LOCK_NOT_AVAILABLE ||
    (error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === TRANSACTION_API_ERROR)
  );
}

/** What the booking rules need to know, read while the locks are held. */
export type BookingContext = {
  block: Block;
  slotTaken: boolean;
  upcomingCount: number;
};

@Injectable()
export class SessionRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Books a block in one transaction, serialized per student and per block.
   * `check` throws a DomainError to abort. Throws `NotFound` for an unknown
   * block and `Busy` if the locks can't be had in time.
   */
  async bookAtomically(
    {
      studentId,
      blockId,
      now,
    }: { studentId: string; blockId: string; now: Date },
    check: (context: BookingContext) => void,
  ): Promise<Session> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // set_config(..., true) is SET LOCAL, which can't take a parameter.
        await tx.$executeRaw`SELECT set_config('lock_timeout', ${LOCK_TIMEOUT}, true)`;
        // Always lock the student first, then the block, to avoid deadlocks.
        // 1. One booking at a time per student, so the count below holds.
        // $executeRaw because the function returns void.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(1, hashtext(${studentId}))`;
        // 2. One booking at a time per block. This is the only protection
        // against double booking: there is no unique index behind it.
        const locked = await tx.$queryRaw<unknown[]>`
          SELECT 1 FROM availability_block WHERE id = ${blockId}::uuid FOR UPDATE
        `;
        if (locked.length === 0) throw new NotFound('Slot not found');

        const block = await tx.availabilityBlock.findUniqueOrThrow({
          where: { id: blockId },
        });
        const bookedOnBlock = await tx.session.count({
          where: { blockId, status: 'BOOKED' },
        });
        const upcomingCount = await tx.session.count({
          where: upcoming(studentId, now),
        });

        check({ block, slotTaken: bookedOnBlock > 0, upcomingCount });

        const { coachId, startsAt, endsAt } = block;
        return tx.session.create({
          data: { blockId, studentId, coachId, startsAt, endsAt },
        });
      }, TRANSACTION_OPTIONS);
    } catch (error) {
      if (isContention(error)) {
        throw new Busy('The server is busy, please try again');
      }
      throw error;
    }
  }

  findById(sessionId: string): Promise<Session | null> {
    return this.prisma.session.findUnique({ where: { id: sessionId } });
  }

  /**
   * Cancels the session only if it is still BOOKED, and returns it. Returns
   * null if it isn't, e.g. because a parallel cancel got there first.
   */
  async cancelIfBooked(sessionId: string): Promise<Session | null> {
    // Raw SQL so that the audit timestamp comes from the database's now().
    const updated = await this.prisma.$executeRaw`
      UPDATE session SET status = 'CANCELLED', cancelled_at = now()
      WHERE id = ${sessionId}::uuid AND status = 'BOOKED'
    `;
    // A cancelled session never changes again, so reading it back is safe.
    return updated === 0 ? null : this.findById(sessionId);
  }

  /** BOOKED sessions that start after `now`, ordered by start time. */
  listUpcoming(studentId: string, now: Date): Promise<Session[]> {
    return this.prisma.session.findMany({
      where: upcoming(studentId, now),
      orderBy: { startsAt: 'asc' },
    });
  }

  /** Every session of the student, ordered by start time. */
  listAll(studentId: string): Promise<Session[]> {
    return this.prisma.session.findMany({
      where: { studentId },
      orderBy: { startsAt: 'asc' },
    });
  }
}
