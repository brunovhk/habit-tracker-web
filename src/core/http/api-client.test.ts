import { http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { emitSessionExpired, getAccessToken, onSessionExpired } from '@/core/auth/token-store';
import { API_URL, apiError } from '@/test/api';
import { server } from '@/test/server';
import { setAccessToken } from '@/core/auth/token-store';
import { ApiError } from './api-error';
import { apiClient } from './api-client';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), info: vi.fn() } }));

/** `/goals` answers 401 until it sees the refreshed token, like an expired access token. */
function protectedGoals(validToken: string) {
  return http.get(`${API_URL}/goals`, ({ request }) =>
    request.headers.get('Authorization') === `Bearer ${validToken}`
      ? HttpResponse.json([{ id: 'g1' }])
      : apiError(401, 'Unauthorized'),
  );
}

describe('apiClient', () => {
  it('sends the in-memory access token as a Bearer header', async () => {
    setAccessToken('token-0');
    let header: string | null = null;
    server.use(
      http.get(`${API_URL}/goals`, ({ request }) => {
        header = request.headers.get('Authorization');
        return HttpResponse.json([]);
      }),
    );

    await apiClient.get('/goals');

    expect(header).toBe('Bearer token-0');
  });

  it('silently refreshes on a 401 and retries the request with the new token', async () => {
    setAccessToken('expired');
    let refreshes = 0;
    server.use(
      protectedGoals('fresh'),
      http.post(`${API_URL}/auth/refresh`, () => {
        refreshes += 1;
        return HttpResponse.json({ accessToken: 'fresh' });
      }),
    );

    const response = await apiClient.get<unknown[]>('/goals');

    expect(response.data).toEqual([{ id: 'g1' }]);
    expect(refreshes).toBe(1);
    expect(getAccessToken()).toBe('fresh');
  });

  it('shares one refresh between concurrent 401s (no refresh storm)', async () => {
    setAccessToken('expired');
    let refreshes = 0;
    server.use(
      protectedGoals('fresh'),
      http.post(`${API_URL}/auth/refresh`, async () => {
        refreshes += 1;
        await new Promise((resolve) => setTimeout(resolve, 30));
        return HttpResponse.json({ accessToken: 'fresh' });
      }),
    );

    const responses = await Promise.all([
      apiClient.get('/goals'),
      apiClient.get('/goals'),
      apiClient.get('/goals'),
    ]);

    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
    expect(refreshes).toBe(1);
  });

  it('clears the session and announces it when the refresh fails', async () => {
    setAccessToken('expired');
    const listener = vi.fn();
    const unsubscribe = onSessionExpired(listener);
    server.use(
      protectedGoals('never'),
      http.post(`${API_URL}/auth/refresh`, () => apiError(401, 'Invalid or expired refresh token')),
    );

    await expect(apiClient.get('/goals')).rejects.toMatchObject({ status: 401 });

    expect(getAccessToken()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('gives up after one retry instead of looping on a persistent 401', async () => {
    setAccessToken('expired');
    let refreshes = 0;
    server.use(
      http.get(`${API_URL}/goals`, () => apiError(401, 'Unauthorized')),
      http.post(`${API_URL}/auth/refresh`, () => {
        refreshes += 1;
        return HttpResponse.json({ accessToken: 'fresh' });
      }),
    );

    await expect(apiClient.get('/goals')).rejects.toMatchObject({ status: 401 });

    expect(refreshes).toBe(1);
  });

  it('does not try to refresh when the login itself is rejected', async () => {
    let refreshes = 0;
    server.use(
      http.post(`${API_URL}/auth/login`, () => apiError(401, 'Invalid email or password')),
      http.post(`${API_URL}/auth/refresh`, () => {
        refreshes += 1;
        return HttpResponse.json({ accessToken: 'x' });
      }),
    );

    await expect(apiClient.post('/auth/login', {})).rejects.toBeInstanceOf(ApiError);

    expect(refreshes).toBe(0);
  });

  it('tells the user how long to wait when the API says so', async () => {
    server.use(
      http.get(`${API_URL}/goals`, () =>
        HttpResponse.json(
          { statusCode: 429, message: 'Too many requests' },
          { status: 429, headers: { 'Retry-After': '30' } },
        ),
      ),
    );

    await expect(apiClient.get('/goals')).rejects.toMatchObject({
      status: 429,
      retryAfterSeconds: 30,
    });

    expect(toast.error).toHaveBeenCalledWith('Too many requests', {
      id: 'rate-limit',
      description: 'Try again in 30 seconds.',
    });
  });

  it('shows a single rate-limit toast on a 429 and rejects with a normalized error', async () => {
    server.use(
      http.get(`${API_URL}/goals`, () => apiError(429, 'Too many requests, try again later')),
    );

    await expect(apiClient.get('/goals')).rejects.toMatchObject({ status: 429 });

    expect(toast.error).toHaveBeenCalledWith('Too many requests, try again later', {
      id: 'rate-limit',
    });
  });

  it('rejects with a network ApiError when the server is unreachable', async () => {
    server.use(http.get(`${API_URL}/goals`, () => HttpResponse.error()));

    await expect(apiClient.get('/goals')).rejects.toMatchObject({ status: null });
  });
});

describe('session expiry events', () => {
  it('stops notifying a listener once it unsubscribes', () => {
    const listener = vi.fn();
    const unsubscribe = onSessionExpired(listener);

    emitSessionExpired();
    unsubscribe();
    emitSessionExpired();

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
