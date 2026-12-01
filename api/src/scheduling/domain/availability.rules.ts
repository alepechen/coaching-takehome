import type { TimeRange } from './block';
import {
  AvailabilityOverlaps,
  InvalidBlock,
  InvalidRange,
  SlotInPast,
} from './errors';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export const BLOCK_DURATIONS_MINUTES: readonly number[] = [30, 60];

export function validateBlock(
  { startsAt, endsAt }: TimeRange,
  now: Date,
): void {
  const minutes = (endsAt.getTime() - startsAt.getTime()) / MINUTE_MS;
  if (!BLOCK_DURATIONS_MINUTES.includes(minutes)) {
    throw new InvalidBlock('A block must last 30 or 60 minutes');
  }
  const onHalfHour =
    startsAt.getUTCMinutes() % 30 === 0 &&
    startsAt.getUTCSeconds() === 0 &&
    startsAt.getUTCMilliseconds() === 0;
  if (!onHalfHour) {
    throw new InvalidBlock('A block must start on :00 or :30');
  }
  if (startsAt.getTime() <= now.getTime()) {
    throw new SlotInPast('A block must start in the future');
  }
}

/** Ranges are half-open, so a block may start when the previous one ends. */
export function assertNoOverlapWithin(blocks: readonly TimeRange[]): void {
  const sorted = [...blocks].sort(
    (a, b) => a.startsAt.getTime() - b.startsAt.getTime(),
  );
  sorted.forEach((block, index) => {
    const previous = sorted[index - 1];
    if (previous && block.startsAt.getTime() < previous.endsAt.getTime()) {
      throw new AvailabilityOverlaps('Blocks in the request overlap');
    }
  });
}

export function assertValidRange(from: Date, to: Date, maxDays: number): void {
  const length = to.getTime() - from.getTime();
  if (length <= 0) {
    throw new InvalidRange('"from" must be before "to"');
  }
  if (length > maxDays * DAY_MS) {
    throw new InvalidRange(`The range can span at most ${maxDays} days`);
  }
}
