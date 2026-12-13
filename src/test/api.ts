import { http, HttpResponse, type HttpHandler } from 'msw';
import type { User } from '@/features/auth/schemas/auth.schemas';

export const API_URL = 'http://localhost:3000';

export const testUser: User = {
  id: 'user-1',
  email: 'jane@example.com',
  name: 'Jane',
  timezone: 'America/Sao_Paulo',
  createdAt: '2026-12-01T12:00:00.000Z',
};

export function apiError(statusCode: number, message: string | string[]): Response {
  return HttpResponse.json({ statusCode, message }, { status: statusCode });
}

/** Handlers for a visitor with a valid refresh cookie: the session is restored on load. */
export function signedInHandlers(user: User = testUser): HttpHandler[] {
  return [
    http.post(`${API_URL}/auth/refresh`, () => HttpResponse.json({ accessToken: 'token-1' })),
    http.get(`${API_URL}/auth/me`, () => HttpResponse.json(user)),
  ];
}

/** Handlers for a visitor with no (or an expired) refresh cookie. */
export function signedOutHandlers(): HttpHandler[] {
  return [http.post(`${API_URL}/auth/refresh`, () => apiError(401, 'Missing refresh token'))];
}
