import {
  assertBookable,
  assertWithinBookingLimit,
  canCancel,
} from '../../../src/scheduling/domain/booking.rules';
import {
  BookingLimitReached,
  SlotInPast,
} from '../../../src/scheduling/domain/errors';

describe('booking rules', () => {
  it('Cancelling exactly 24h before is allowed; at 23h59m it is not', () => {
    const session = {
      status: 'BOOKED' as const,
      startsAt: new Date('2027-01-05T09:00:00Z'),
    };

    expect(canCancel(session, new Date('2027-01-04T09:00:00Z'))).toBe(true);
    expect(canCancel(session, new Date('2027-01-04T09:01:00Z'))).toBe(false);
  });

  it("A slot that has already started can't be booked", () => {
    const now = new Date('2027-01-04T09:00:00Z');
    const slotStartingAt = (startsAt: string) => ({
      startsAt: new Date(startsAt),
      endsAt: new Date('2027-01-04T10:00:00Z'),
    });

    expect(() =>
      assertBookable(slotStartingAt('2027-01-04T09:01:00Z'), now),
    ).not.toThrow();
    expect(() =>
      assertBookable(slotStartingAt('2027-01-04T09:00:00Z'), now),
    ).toThrow(SlotInPast);
    expect(() =>
      assertBookable(slotStartingAt('2027-01-04T08:59:00Z'), now),
    ).toThrow(SlotInPast);
  });

  it('A fourth upcoming session is rejected', () => {
    // With 2 upcoming sessions, the third is still allowed.
    expect(() => assertWithinBookingLimit(2)).not.toThrow();
    expect(() => assertWithinBookingLimit(3)).toThrow(BookingLimitReached);
  });
});
