import {
  assertWithinBookingLimit,
  canCancel,
} from '../../../src/scheduling/domain/booking.rules';
import { BookingLimitReached } from '../../../src/scheduling/domain/errors';

describe('booking rules', () => {
  it('Cancelling exactly 24h before is allowed; at 23h59m it is not', () => {
    const session = {
      status: 'BOOKED' as const,
      startsAt: new Date('2027-01-05T09:00:00Z'),
    };

    expect(canCancel(session, new Date('2027-01-04T09:00:00Z'))).toBe(true);
    expect(canCancel(session, new Date('2027-01-04T09:01:00Z'))).toBe(false);
  });

  it('A fourth upcoming session is rejected', () => {
    // With 2 upcoming sessions, the third is still allowed.
    expect(() => assertWithinBookingLimit(2)).not.toThrow();
    expect(() => assertWithinBookingLimit(3)).toThrow(BookingLimitReached);
  });
});
