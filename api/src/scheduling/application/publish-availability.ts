import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../../shared/clock';
import type { Clock } from '../../shared/clock';
import {
  assertNoOverlapWithin,
  validateBlock,
} from '../domain/availability.rules';
import type { TimeRange } from '../domain/block';
import { AVAILABILITY_REPOSITORY } from './availability.repository';
import type {
  AvailabilityRepository,
  BlockWithBooking,
} from './availability.repository';

@Injectable()
export class PublishAvailability {
  constructor(
    @Inject(AVAILABILITY_REPOSITORY)
    private readonly availability: AvailabilityRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    coachId: string,
    blocks: readonly TimeRange[],
  ): Promise<BlockWithBooking[]> {
    const now = this.clock.now();
    blocks.forEach((block) => validateBlock(block, now));
    assertNoOverlapWithin(blocks);

    const published = await this.availability.publish(coachId, blocks);
    return published.map((block) => ({ ...block, booked: false }));
  }
}
