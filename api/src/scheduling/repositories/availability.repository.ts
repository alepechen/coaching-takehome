import type { Block, TimeRange } from '../domain/block';

export type BlockWithBooking = Block & { booked: boolean };

/** Every range is half-open on the start time: `from <= startsAt < to`. */
export interface AvailabilityRepository {
  /**
   * Inserts all the blocks or none. Throws `AvailabilityOverlaps` if one
   * overlaps a block the coach already has.
   */
  publish(coachId: string, blocks: readonly TimeRange[]): Promise<Block[]>;

  /** Ordered by start time. */
  listByCoach(
    coachId: string,
    from: Date,
    to: Date,
  ): Promise<BlockWithBooking[]>;

  /** Blocks with no BOOKED session that start after `now`, by start time. */
  listOpen(coachId: string, from: Date, to: Date, now: Date): Promise<Block[]>;
}

export const AVAILABILITY_REPOSITORY = Symbol('AVAILABILITY_REPOSITORY');
