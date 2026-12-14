import { ApiError } from '@/core/http/api-error';
import { createQueryClient, shouldRetryQuery } from './query-client';

describe('shouldRetryQuery', () => {
  it('retries a network failure and a server error once', () => {
    expect(shouldRetryQuery(0, new ApiError('offline', null))).toBe(true);
    expect(shouldRetryQuery(0, new ApiError('boom', 503))).toBe(true);
    expect(shouldRetryQuery(1, new ApiError('boom', 503))).toBe(false);
  });

  it.each([400, 404, 429])('does not retry a %i, which will not heal by itself', (status) => {
    expect(shouldRetryQuery(0, new ApiError('nope', status))).toBe(false);
  });

  it('retries an unexpected error once', () => {
    expect(shouldRetryQuery(0, new Error('parse'))).toBe(true);
    expect(shouldRetryQuery(1, new Error('parse'))).toBe(false);
  });

  it('is the default for every query', () => {
    expect(createQueryClient().getDefaultOptions().queries?.retry).toBe(shouldRetryQuery);
  });
});
