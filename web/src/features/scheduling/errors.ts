import type { ErrorCode } from '@contracts';
import { ApiError, GENERIC_ERROR_MESSAGE } from '../../shared/http/api-error';

const MESSAGES: Partial<Record<ErrorCode | 'UNKNOWN', string>> = {
  SLOT_ALREADY_BOOKED:
    'Someone just booked this slot. The list has been refreshed.',
  SLOT_IN_PAST: 'This time has already passed.',
  AVAILABILITY_OVERLAPS: 'This overlaps a time you have already published.',
  BOOKING_LIMIT_REACHED:
    'You already have the maximum number of upcoming sessions.',
  BOOKING_NOT_ALLOWED:
    "You can't book sessions right now. Please contact the enrollment team.",
  CANCELLATION_TOO_LATE: "It's too late to cancel this session.",
  SESSION_NOT_ACTIVE: 'This session is no longer active.',
};

export function schedulingErrorMessage(error: Error): string {
  const message = error instanceof ApiError ? MESSAGES[error.code] : undefined;
  return message ?? GENERIC_ERROR_MESSAGE;
}
