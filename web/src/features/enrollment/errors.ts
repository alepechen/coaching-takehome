import type { ErrorCode } from '@contracts';
import { ApiError, GENERIC_ERROR_MESSAGE } from '../../shared/http/api-error';

const MESSAGES: Partial<Record<ErrorCode | 'UNKNOWN', string>> = {
  ALREADY_ENROLLED: 'This student is already enrolled.',
  NOT_FOUND: "This student or their enrollment couldn't be found.",
};

export function enrollmentErrorMessage(error: Error): string {
  const message = error instanceof ApiError ? MESSAGES[error.code] : undefined;
  return message ?? GENERIC_ERROR_MESSAGE;
}
