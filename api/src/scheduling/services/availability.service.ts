import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../../shared/clock';
import type { Clock } from '../../shared/clock';
import {
  assertNoOverlapWithin,
  assertValidRange,
  validateBlock,
} from '../domain/availability.rules';
import type { Block, TimeRange } from '../domain/block';
import { AVAILABILITY_REPOSITORY } from '../repositories/availability.repository';
import type {
  AvailabilityRepository,
  BlockWithBooking,
} from '../repositories/availability.repository';
import { MAX_RANGE_DAYS } from './max-range-days';

@Injectable()
export class AvailabilityService {
  constructor(
    @Inject(AVAILABILITY_REPOSITORY)
    private readonly availability: AvailabilityRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async publish(
    coachId: string,
    blocks: readonly TimeRange[],
  ): Promise<BlockWithBooking[]> {
    const now = this.clock.now();
    blocks.forEach((block) => validateBlock(block, now));
    assertNoOverlapWithin(blocks);

    const published = await this.availability.publish(coachId, blocks);
    return published.map((block) => ({ ...block, booked: false }));
  }

  async listMine(
    coachId: string,
    from: Date,
    to: Date,
  ): Promise<BlockWithBooking[]> {
    assertValidRange(from, to, MAX_RANGE_DAYS);
    return this.availability.listByCoach(coachId, from, to);
  }

  /** An unknown coach simply has no open slots. */
  async listOpenSlots(coachId: string, from: Date, to: Date): Promise<Block[]> {
    assertValidRange(from, to, MAX_RANGE_DAYS);
    return this.availability.listOpen(coachId, from, to, this.clock.now());
  }
}
