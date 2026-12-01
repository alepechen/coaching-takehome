import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../shared/http/api-error';

/** A 4xx won't change if asked again; anything else gets one more try. */
function shouldRetry(failureCount: number, error: Error): boolean {
  if (error instanceof ApiError && error.status < 500) return false;
  return failureCount < 1;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: shouldRetry } },
  });
}
