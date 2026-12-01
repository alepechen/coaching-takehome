import { ApiError, GENERIC_ERROR_MESSAGE } from '../../shared/http/api-error';

export function loginErrorMessage(error: Error): string {
  return error instanceof ApiError && error.code === 'UNAUTHENTICATED'
    ? 'Wrong email or password.'
    : GENERIC_ERROR_MESSAGE;
}
