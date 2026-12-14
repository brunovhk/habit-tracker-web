import { isApiError } from '@/core/http/api-error';
import { QueryClient } from '@tanstack/react-query';

/** One retry for network failures and server errors; a 4xx (404, 429...) will not heal by itself. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (isApiError(error) && error.status !== null && error.status < 500) {
    return false;
  }
  return failureCount < 1;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: shouldRetryQuery, refetchOnWindowFocus: false },
    },
  });
}
