import { expect, test, type Page } from '@playwright/test';

// Produces the images used by the README (docs/screenshots). The API is mocked with made-up
// data, so the pictures are the same on every run and show no real account.

const DAY = 24 * 60 * 60 * 1000;
const OUT = 'docs/screenshots';

const USER = {
  id: 'user-1',
  email: 'jane@example.com',
  name: 'Jane Doe',
  timezone: 'UTC',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const GOALS = [
  { id: 'g1', title: 'Read for 20 minutes', description: 'Any book counts.', skip: [] },
  { id: 'g2', title: 'Run 5 km', description: null, skip: [2, 3, 8, 9, 15] },
  {
    id: 'g3',
    title: 'Write 300 words',
    description: 'Morning pages before email.',
    skip: [0, 1, 4, 6, 7, 11],
  },
].map((goal) => ({
  ...goal,
  timezone: null,
  isArchived: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}));

const STATS: Record<string, [number, number, number, number]> = {
  g1: [24, 31, 92, 96],
  g2: [3, 12, 64, 58],
  g3: [0, 7, 41, 33],
};

function isoDay(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * DAY).toISOString().slice(0, 10);
}

function checkInsFor(id: string) {
  const skipped = GOALS.find((goal) => goal.id === id)?.skip ?? [];
  // `g3` has not checked in today, so the dashboard shows both states.
  return Array.from({ length: 40 }, (_, daysAgo) => daysAgo)
    .filter((daysAgo) => !skipped.includes(daysAgo) && !(id === 'g3' && daysAgo === 0))
    .map((daysAgo) => ({
      id: `${id}-${String(daysAgo)}`,
      goalId: id,
      date: isoDay(daysAgo),
      note: null,
      createdAt: `${isoDay(daysAgo)}T08:00:00.000Z`,
    }));
}

async function mockApi(page: Page, signedIn = true): Promise<void> {
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    async (route) => {
      const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
      const json = (body: unknown) => route.fulfill({ json: body });
      if (path === '/auth/refresh') {
        return signedIn
          ? json({ accessToken: 'token' })
          : route.fulfill({ status: 401, json: { statusCode: 401, message: 'No session' } });
      }
      if (path === '/auth/me') return json(USER);
      if (path === '/goals') return json(GOALS);
      const goal = /^\/goals\/(g\d)$/.exec(path);
      if (goal) return json(GOALS.find((item) => item.id === goal[1]));
      const stats = /^\/goals\/(g\d)\/stats$/.exec(path);
      if (stats?.[1]) {
        const [currentStreak, longestStreak, completionRate, totalCheckIns] = STATS[stats[1]] ?? [
          0, 0, 0, 0,
        ];
        return json({ currentStreak, longestStreak, completionRate, totalCheckIns });
      }
      const checkIns = /^\/goals\/(g\d)\/check-ins$/.exec(path);
      if (checkIns?.[1]) {
        // The app asks for one month at a time (`?month=YYYY-MM`).
        const month = new URL(route.request().url()).searchParams.get('month') ?? '';
        return json(checkInsFor(checkIns[1]).filter((checkIn) => checkIn.date.startsWith(month)));
      }
      return route.fulfill({ status: 404, json: { statusCode: 404, message: 'Not found' } });
    },
  );
}

async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
  // The dev server adds a TanStack Query devtools button that is not part of the app.
  await page.addStyleTag({ content: '.tsqd-parent-container { display: none !important; }' });
  // Let the bars finish drawing and the animations end before the picture is taken.
  await page.waitForTimeout(1200);
}

test.describe('README screenshots', () => {
  test.use({ viewport: { width: 1280, height: 1000 } });

  test('dashboard', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: "Today's check-ins" })).toBeVisible();
    await expect(page.getByRole('img', { name: /current and longest streak/i })).toBeVisible();
    await settle(page);
    await page.screenshot({ path: `${OUT}/dashboard.png` });
  });

  test('goals', async ({ page }) => {
    await mockApi(page);
    await page.goto('/goals');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Read for 20 minutes' }),
    ).toBeVisible();
    await settle(page);
    await page.screenshot({
      path: `${OUT}/goals.png`,
      clip: { x: 0, y: 0, width: 1280, height: 520 },
    });
  });

  test('goal detail', async ({ page }) => {
    await mockApi(page);
    await page.goto('/goals/g1');
    await expect(page.getByRole('grid')).toBeVisible();
    await settle(page);
    await page.screenshot({ path: `${OUT}/goal-detail.png` });
  });

  test('sign in', async ({ page }) => {
    await mockApi(page, false);
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await settle(page);
    await page.screenshot({
      path: `${OUT}/sign-in.png`,
      clip: { x: 0, y: 0, width: 1280, height: 720 },
    });
  });
});

test.describe('README screenshots on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('dashboard', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: "Today's check-ins" })).toBeVisible();
    await settle(page);
    await page.screenshot({ path: `${OUT}/dashboard-mobile.png` });
  });
});
