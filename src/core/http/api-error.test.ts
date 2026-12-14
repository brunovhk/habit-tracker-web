import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { ApiError, mapFieldErrors, normalizeError } from './api-error';

function axiosErrorWith(
  status: number,
  data: unknown,
  headers: Record<string, string> = {},
): AxiosError {
  const config = { headers: new AxiosHeaders() };
  const response = { status, data, statusText: '', headers, config } as AxiosResponse;
  return new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response);
}

describe('normalizeError', () => {
  it('uses a single API message', () => {
    const error = normalizeError(axiosErrorWith(409, { statusCode: 409, message: 'Taken' }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(409);
    expect(error.message).toBe('Taken');
    expect(error.messages).toEqual(['Taken']);
  });

  it('keeps every validation message and shows the first one', () => {
    const error = normalizeError(
      axiosErrorWith(400, { message: ['email must be an email', 'password is too short'] }),
    );

    expect(error.message).toBe('email must be an email');
    expect(error.messages).toHaveLength(2);
  });

  it.each([
    [403, /not allowed/],
    [404, /could not find/],
    [429, /Too many requests/],
  ])('falls back to a friendly message for a %i without a usable body', (status, pattern) => {
    expect(normalizeError(axiosErrorWith(status, '<html>')).message).toMatch(pattern);
  });

  it('reports a network error when no response arrived', () => {
    const error = normalizeError(new AxiosError('Network Error', 'ERR_NETWORK'));

    expect(error.status).toBeNull();
    expect(error.isNetworkError).toBe(true);
  });

  it('wraps unknown failures and passes ApiError through unchanged', () => {
    const existing = new ApiError('Boom', 500);

    expect(normalizeError(new Error('oops')).message).toBe('oops');
    expect(normalizeError('weird').message).toBe('Unexpected error');
    expect(normalizeError(existing)).toBe(existing);
  });
});

describe('mapFieldErrors', () => {
  it('maps class-validator messages onto the matching field', () => {
    expect(
      mapFieldErrors(
        ['email must be an email', 'timezone must be a valid IANA time zone', 'unknown bit'],
        ['email', 'password', 'timezone'],
      ),
    ).toEqual({
      email: 'email must be an email',
      timezone: 'timezone must be a valid IANA time zone',
    });
  });

  it('keeps the first message per field and ignores partial name matches', () => {
    expect(
      mapFieldErrors(['name is empty', 'name is too long', 'nameless thing'], ['name']),
    ).toEqual({ name: 'name is empty' });
  });
});

describe('Retry-After on a 429', () => {
  const rateLimited = (headers: Record<string, string>) =>
    normalizeError(axiosErrorWith(429, { statusCode: 429, message: 'Too many requests' }, headers));

  it('reads the seconds to wait', () => {
    expect(rateLimited({ 'retry-after': '42' }).retryAfterSeconds).toBe(42);
  });

  it.each([['Wed, 21 Oct 2026 07:28:00 GMT'], ['0'], ['soon']])('ignores %s', (value) => {
    expect(rateLimited({ 'retry-after': value }).retryAfterSeconds).toBeNull();
  });

  it('is null when the header is missing, and for other statuses', () => {
    expect(rateLimited({}).retryAfterSeconds).toBeNull();
    expect(
      normalizeError(axiosErrorWith(503, { message: 'Down' }, { 'retry-after': '5' }))
        .retryAfterSeconds,
    ).toBeNull();
  });
});
