import {
  assertNoOverlapWithin,
  validateBlock,
} from '../../../src/scheduling/domain/availability.rules';
import type { TimeRange } from '../../../src/scheduling/domain/block';
import {
  AvailabilityOverlaps,
  InvalidBlock,
} from '../../../src/scheduling/domain/errors';

const NOW = new Date('2027-01-01T00:00:00Z');

/** A range on one future day, from "HH:mm" or "HH:mm:ss" UTC times. */
function range(start: string, end: string): TimeRange {
  return {
    startsAt: new Date(`2027-01-04T${start}Z`),
    endsAt: new Date(`2027-01-04T${end}Z`),
  };
}

describe('availability rules', () => {
  it.each([
    { start: '09:00', end: '09:30', allowed: true },
    { start: '09:30', end: '10:00', allowed: true },
    { start: '09:00', end: '10:00', allowed: true },
    { start: '09:30', end: '10:30', allowed: true },
    { start: '09:00', end: '09:15', allowed: false },
    { start: '09:00', end: '09:45', allowed: false },
    { start: '09:00', end: '10:30', allowed: false },
    { start: '09:00', end: '09:00', allowed: false },
    { start: '10:00', end: '09:30', allowed: false },
    { start: '09:15', end: '09:45', allowed: false },
    { start: '09:00:30', end: '09:30:30', allowed: false },
    { start: '09:00:00.500', end: '09:30:00.500', allowed: false },
  ])(
    'A block must be 30 or 60 minutes and start on :00 or :30 ($start to $end, allowed: $allowed)',
    ({ start, end, allowed }) => {
      const validate = () => validateBlock(range(start, end), NOW);

      if (allowed) expect(validate).not.toThrow();
      else expect(validate).toThrow(InvalidBlock);
    },
  );

  it('Overlapping blocks in one request are rejected; back-to-back blocks are accepted', () => {
    // Out of order on purpose: the rule must not depend on how blocks are sent.
    const backToBack = [
      range('10:00', '10:30'),
      range('09:00', '10:00'),
      range('10:30', '11:30'),
    ];
    const overlapping = [
      range('10:00', '10:30'),
      range('09:00', '10:00'),
      range('09:30', '10:00'),
    ];

    expect(() => assertNoOverlapWithin(backToBack)).not.toThrow();
    expect(() => assertNoOverlapWithin(overlapping)).toThrow(
      AvailabilityOverlaps,
    );
  });
});
