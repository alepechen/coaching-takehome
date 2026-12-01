import { applyDecorators } from '@nestjs/common';
import { IsISO8601, Matches } from 'class-validator';

// Date, time, then a mandatory `Z` or offset: without one, the instant would
// depend on the server's time zone.
const INSTANT =
  /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/;

/** An ISO-8601 timestamp that `new Date()` reads as one exact instant. */
export function IsInstant(): PropertyDecorator {
  const message = '$property must be an ISO-8601 timestamp with Z or an offset';
  return applyDecorators(
    Matches(INSTANT, { message }),
    // Rejects dates that don't exist, such as 30 February.
    IsISO8601({ strict: true }, { message }),
  );
}
