import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { socialPreviewHtml } from './social-preview.ts';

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
  createdAt: new Date(Date.now() - 140 * DAY).toISOString(),
  updatedAt: new Date(Date.now() - 140 * DAY).toISOString(),
}));

const STATS: Record<string, [number, number, number, number]> = {
  g1: [24, 31, 92, 96],
  g2: [3, 12, 64, 58],
  g3: [0, 7, 41, 33],
};

const NOTES: Record<string, string> = {
  'g1-0': 'Chapter 12, finally getting good.',
  'g1-6': 'Finished the second part.',
  'g1-19': 'Read on the train.',
  'g2-1': '5 km, easy pace.',
  'g2-15': 'Rainy, ran anyway.',
  'g3-4': 'Morning pages about the trip.',
};

function isoDay(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * DAY).toISOString().slice(0, 10);
}

/** A stable number in [0, 1) per goal and day, so the pictures are the same on every run. */
function chance(seed: number, day: number): number {
  let hash = (Math.imul(seed, 374761393) + Math.imul(day, 668265263)) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 0;
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}

// Share of days done by goal, so the heatmap and the charts show different shapes.
const RATES: Record<string, number> = { g1: 0.9, g2: 0.6, g3: 0.45 };

function checkInsFor(id: string) {
  const seed = Number(id.slice(1));
  // Recent days follow the streaks shown in the stats; older days are scattered.
  return Array.from({ length: 130 }, (_, daysAgo) => daysAgo)
    .filter((daysAgo) => {
      if (id === 'g3' && daysAgo === 0) {
        return false;
      }
      const streak = STATS[id]?.[0] ?? 0;
      return daysAgo < streak || chance(seed, daysAgo) < (RATES[id] ?? 0.5);
    })
    .map((daysAgo) => ({
      id: `${id}-${String(daysAgo)}`,
      goalId: id,
      date: isoDay(daysAgo),
      note: NOTES[`${id}-${String(daysAgo)}`] ?? null,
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

async function settle(page: Page, extra = 0): Promise<void> {
  await page.waitForLoadState('networkidle');
  // The dev server adds a TanStack Query devtools button that is not part of the app.
  await page.addStyleTag({ content: '.tsqd-parent-container { display: none !important; }' });
  // Let the bars finish drawing and the animations end before the picture is taken.
  await page.waitForTimeout(1200 + extra);
}

test.describe('README screenshots', () => {
  // Twice the pixels, so the images stay sharp when GitHub scales them down.
  test.use({ viewport: { width: 1280, height: 600 }, deviceScaleFactor: 2 });

  async function shoot(page: Page, name: string, extra = 0): Promise<void> {
    await settle(page, extra);
    // The page is as tall as its content, so there is no empty band under the last card.
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  }

  test('dashboard', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: "Today's check-ins" })).toBeVisible();
    await expect(page.getByRole('img', { name: /current and longest streak/i })).toBeVisible();
    await shoot(page, 'dashboard');
  });

  test('goals', async ({ page }) => {
    await mockApi(page);
    await page.goto('/goals');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Read for 20 minutes' }),
    ).toBeVisible();
    await shoot(page, 'goals');
  });

  test('goal detail', async ({ page }) => {
    await mockApi(page);
    await page.goto('/goals/g1');
    await expect(page.getByRole('grid')).toBeVisible();
    await shoot(page, 'goal-detail');
  });

  test('calendar', async ({ page }) => {
    await mockApi(page);
    await page.goto('/calendar');
    await expect(page.getByRole('grid', { name: 'Check-ins of all goals' })).toBeVisible();
    await shoot(page, 'calendar');
  });

  test('history', async ({ page }) => {
    await mockApi(page);
    await page.goto('/history');
    await expect(page.getByLabel('Only with notes')).toBeVisible();
    await page.getByLabel('Only with notes').check();
    await shoot(page, 'history');
  });

  test('insights', async ({ page }) => {
    await mockApi(page);
    await page.goto('/insights');
    await expect(page.getByRole('img', { name: /Activity heatmap/ })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Completion rate per goal' })).toBeAttached();
    await shoot(page, 'insights', 1500);
  });

  test('achievements', async ({ page }) => {
    await mockApi(page);
    await page.goto('/achievements');
    await expect(page.getByRole('heading', { name: 'Streaks', level: 2 })).toBeVisible();
    // The page is long: show the first groups only.
    await settle(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.screenshot({ path: `${OUT}/achievements.png` });
  });

  test('sign in', async ({ page }) => {
    await mockApi(page, false);
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 720 });
    await settle(page);
    await page.screenshot({ path: `${OUT}/sign-in.png` });
  });
});

// Runs after the dashboard picture above, which it frames.
test.describe('social preview', () => {
  test.use({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });

  test('banner', async ({ page }) => {
    await page.setContent(
      socialPreviewHtml({
        screenshot: readFileSync(`${OUT}/dashboard.png`).toString('base64'),
        font: readFileSync('public/fonts/inter-latin-wght-normal.woff2').toString('base64'),
      }),
    );
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: 'docs/social-preview.png' });
  });
});

test.describe('README screenshots on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

  test('dashboard', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: "Today's check-ins" })).toBeVisible();
    await settle(page);
    await page.screenshot({ path: `${OUT}/dashboard-mobile.png` });
  });

  test('calendar', async ({ page }) => {
    await mockApi(page);
    await page.goto('/calendar');
    await expect(page.getByRole('grid', { name: 'Check-ins of all goals' })).toBeVisible();
    await settle(page);
    await page.screenshot({ path: `${OUT}/calendar-mobile.png` });
  });

  test('menu', async ({ page }) => {
    await mockApi(page);
    await page.goto('/insights');
    await expect(page.getByRole('img', { name: /Activity heatmap/ })).toBeVisible();
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await settle(page);
    await page.screenshot({ path: `${OUT}/menu-mobile.png` });
  });
});
