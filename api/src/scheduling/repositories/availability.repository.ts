import { Injectable } from '@nestjs/common';
import { pgErrorCode } from '../../shared/pg-error';
import { PrismaService } from '../../shared/prisma.service';
import type { Block, TimeRange } from '../domain/block';
import { AvailabilityOverlaps } from '../domain/errors';

const EXCLUSION_VIOLATION = '23P01';

const BLOCK_FIELDS = {
  id: true,
  coachId: true,
  startsAt: true,
  endsAt: true,
} as const;

export type BlockWithBooking = Block & { booked: boolean };

/** Every range is half-open on the start time: `from <= startsAt < to`. */
@Injectable()
export class AvailabilityRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Inserts all the blocks or none. Throws `AvailabilityOverlaps` if one
   * overlaps a block the coach already has.
   */
  async publish(
    coachId: string,
    blocks: readonly TimeRange[],
  ): Promise<Block[]> {
    try {
      // One INSERT statement, so it is one transaction: all rows or none.
      const created = await this.prisma.availabilityBlock.createManyAndReturn({
        data: blocks.map(({ startsAt, endsAt }) => ({
          coachId,
          startsAt,
          endsAt,
        })),
        select: BLOCK_FIELDS,
      });
      return created.sort(
        (a, b) => a.startsAt.getTime() - b.startsAt.getTime(),
      );
    } catch (error) {
      if (pgErrorCode(error) === EXCLUSION_VIOLATION) {
        throw new AvailabilityOverlaps(
          'A block overlaps availability you already published',
        );
      }
      throw error;
    }
  }

  /** Ordered by start time. */
  async listByCoach(
    coachId: string,
    from: Date,
    to: Date,
  ): Promise<BlockWithBooking[]> {
    const rows = await this.prisma.availabilityBlock.findMany({
      where: { coachId, startsAt: { gte: from, lt: to } },
      select: {
        ...BLOCK_FIELDS,
        sessions: {
          where: { status: 'BOOKED' },
          select: { id: true },
          take: 1,
        },
      },
      orderBy: { startsAt: 'asc' },
    });
    return rows.map(({ sessions, ...block }) => ({
      ...block,
      booked: sessions.length > 0,
    }));
  }

  /** Blocks with no BOOKED session that start after `now`, by start time. */
  listOpen(coachId: string, from: Date, to: Date, now: Date): Promise<Block[]> {
    return this.prisma.availabilityBlock.findMany({
      where: {
        coachId,
        startsAt: { gte: from, lt: to, gt: now },
        sessions: { none: { status: 'BOOKED' } },
      },
      select: BLOCK_FIELDS,
      orderBy: { startsAt: 'asc' },
    });
  }
}
