import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../../shared/clock';
import type { Clock } from '../../shared/clock';
import { assertValidRange } from '../domain/availability.rules';
import type { Block } from '../domain/block';
import { AVAILABILITY_REPOSITORY } from './availability.repository';
import type { AvailabilityRepository } from './availability.repository';
import { MAX_RANGE_DAYS } from './max-range-days';

@Injectable()
export class ListOpenSlots {
  constructor(
    @Inject(AVAILABILITY_REPOSITORY)
    private readonly availability: AvailabilityRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** An unknown coach simply has no open slots. */
  async execute(coachId: string, from: Date, to: Date): Promise<Block[]> {
    assertValidRange(from, to, MAX_RANGE_DAYS);
    return this.availability.listOpen(coachId, from, to, this.clock.now());
  }
}
