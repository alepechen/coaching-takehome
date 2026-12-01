import { Inject, Injectable } from '@nestjs/common';
import { assertValidRange } from '../domain/availability.rules';
import { AVAILABILITY_REPOSITORY } from './availability.repository';
import type {
  AvailabilityRepository,
  BlockWithBooking,
} from './availability.repository';
import { MAX_RANGE_DAYS } from './max-range-days';

@Injectable()
export class ListMyAvailability {
  constructor(
    @Inject(AVAILABILITY_REPOSITORY)
    private readonly availability: AvailabilityRepository,
  ) {}

  async execute(
    coachId: string,
    from: Date,
    to: Date,
  ): Promise<BlockWithBooking[]> {
    assertValidRange(from, to, MAX_RANGE_DAYS);
    return this.availability.listByCoach(coachId, from, to);
  }
}
