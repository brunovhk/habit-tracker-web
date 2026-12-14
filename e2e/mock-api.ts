import type { Page } from '@playwright/test';

const USER = {
  id: 'user-1',
  email: 'jane@example.com',
  name: 'Jane',
  timezone: 'UTC',
  createdAt: '2026-11-01T00:00:00.000Z',
};

function goal(id: string, title: string, description: string | null = null) {
  return {
    id,
    title,
    description,
    timezone: null,
    isArchived: false,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  };
}

export const MOCK_GOALS = [
  goal('g1', 'Read for 20 minutes every single day before going to bed', 'Any book counts.'),
  goal('g2', 'Run'),
];

/**
 * Answers the API for a signed-in user without a backend, so layout and keyboard checks do not
 * depend on the real API or its auth rate limit. Only `/api/` requests are intercepted.
 */
export async function mockApi(page: Page): Promise<void> {
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    async (route) => {
      const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
      const json = (body: unknown) => route.fulfill({ json: body });

      if (path === '/auth/refresh') return json({ accessToken: 'token' });
      if (path === '/auth/me') return json(USER);
      if (path === '/goals') return json(MOCK_GOALS);
      const detail = /^\/goals\/(g\d)$/.exec(path);
      if (detail) return json(MOCK_GOALS.find((item) => item.id === detail[1]));
      if (/^\/goals\/g\d\/stats$/.test(path)) {
        return json({
          currentStreak: 12,
          longestStreak: 21,
          completionRate: 80,
          totalCheckIns: 40,
        });
      }
      if (/^\/goals\/g\d\/check-ins$/.test(path)) return json([]);
      return route.fulfill({ status: 404, json: { statusCode: 404, message: 'Not found' } });
    },
  );
}
