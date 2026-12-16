import { expect, test } from '@playwright/test';
import { MOCK_GOALS, mockApi } from './mock-api.ts';

const MANY_GOALS = Array.from({ length: 14 }, (_, index) => ({
  ...MOCK_GOALS[1],
  id: `g${String(index + 10)}`,
  title: `Goal number ${String(index + 1)}`,
}));

test.describe('app shell', () => {
  test.use({ viewport: { width: 1280, height: 600 } });

  test('keeps the user panel on screen however long the page is', async ({ page }) => {
    await mockApi(page);
    // Registered last, so it wins over the default list.
    await page.route(
      (url) => url.pathname === '/api/goals',
      (route) => route.fulfill({ json: MANY_GOALS }),
    );
    await page.goto('/goals');
    await expect(page.getByRole('heading', { name: 'Goals', level: 1 })).toBeVisible();

    const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    // The check is only meaningful when the page is taller than the window.
    expect(pageHeight).toBeGreaterThan(600);

    const signOut = page.getByRole('button', { name: 'Sign out' });
    await expect(signOut).toBeInViewport();

    await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    await expect(signOut).toBeInViewport();

    const aside = await page.locator('aside').boundingBox();
    expect(aside?.height).toBeGreaterThanOrEqual(pageHeight - 1);
  });
});

test.describe('sign-in page', () => {
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [2576, 835],
    [3440, 1100],
  ] as const) {
    test(`centers the card at ${String(width)} x ${String(height)}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.route('**/api/auth/refresh', (route) =>
        route.fulfill({ status: 401, json: { statusCode: 401, message: 'Unauthorized' } }),
      );
      await page.goto('/login');
      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

      const card = await page.locator('main').boundingBox();
      const column = await page.locator('main').locator('..').boundingBox();
      expect(card).not.toBeNull();
      expect(column).not.toBeNull();
      if (!card || !column) return;

      expect(Math.abs(card.x + card.width / 2 - (column.x + column.width / 2))).toBeLessThan(2);
      expect(Math.abs(card.y + card.height / 2 - (column.y + column.height / 2))).toBeLessThan(2);
    });
  }
});
