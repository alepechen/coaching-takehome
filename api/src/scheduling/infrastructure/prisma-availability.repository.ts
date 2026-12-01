import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma.service';
import type {
  AvailabilityRepository,
  BlockWithBooking,
} from '../application/availability.repository';
import type { Block, TimeRange } from '../domain/block';

const BLOCK_FIELDS = {
  id: true,
  coachId: true,
  startsAt: true,
  endsAt: true,
} as const;

@Injectable()
export class PrismaAvailabilityRepository implements AvailabilityRepository {
  constructor(private readonly prisma: PrismaService) {}

  async publish(
    coachId: string,
    blocks: readonly TimeRange[],
  ): Promise<Block[]> {
    // One INSERT statement, so it is one transaction: all rows or none.
    const created = await this.prisma.availabilityBlock.createManyAndReturn({
      data: blocks.map(({ startsAt, endsAt }) => ({
        coachId,
        startsAt,
        endsAt,
      })),
      select: BLOCK_FIELDS,
    });
    return created.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }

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
