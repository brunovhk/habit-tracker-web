import { http, HttpResponse, type HttpHandler } from 'msw';
import type { User } from '@/features/auth/schemas/auth.schemas';
import type { CheckIn } from '@/features/check-ins/schemas/check-in.schemas';
import type { Goal } from '@/features/goals/schemas/goal.schemas';
import type { GoalStats } from '@/features/stats/schemas/stats.schemas';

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

export function makeGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: 'goal-1',
    title: 'Read for 20 minutes',
    description: null,
    timezone: null,
    isArchived: false,
    createdAt: '2026-12-01T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
    ...overrides,
  };
}

export function makeCheckIn(overrides: Partial<CheckIn> = {}): CheckIn {
  return {
    id: 'check-in-1',
    goalId: 'goal-1',
    date: '2026-12-01',
    note: null,
    createdAt: '2026-12-01T21:00:00.000Z',
    ...overrides,
  };
}

export const emptyStats: GoalStats = {
  currentStreak: 0,
  longestStreak: 0,
  completionRate: 0,
  totalCheckIns: 0,
};
