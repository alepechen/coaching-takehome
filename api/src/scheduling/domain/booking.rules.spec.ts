import { assertWithinBookingLimit } from './booking.rules';
import { BookingLimitReached } from './errors';

describe('booking rules', () => {
  it('A fourth upcoming session is rejected', () => {
    // With 2 upcoming sessions, the third is still allowed.
    expect(() => assertWithinBookingLimit(2)).not.toThrow();
    expect(() => assertWithinBookingLimit(3)).toThrow(BookingLimitReached);
  });
});
