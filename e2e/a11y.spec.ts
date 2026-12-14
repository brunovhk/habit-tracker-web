/// <reference lib="dom" />
// (the DOM types are only for the code that runs inside the page in `evaluate`)
import { expect, test } from '@playwright/test';
import { mockApi } from './mock-api.ts';

// Keyboard, focus and layout checks. They run against a mocked API (see mock-api.ts), so they
// are fast and never touch the real API or its auth rate limit.

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test.describe('keyboard navigation', () => {
  test('skips to the content, then follows a link and lands on the new page', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();

    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Goals' })
      .focus();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('heading', { level: 1, name: 'Goals' })).toBeVisible();
    await expect(page.getByRole('main')).toBeFocused();
    await expect(page).toHaveTitle('Goals · Habit Tracker');
  });

  test('returns focus to the button that opened a dialog', async ({ page }) => {
    await page.goto('/goals');
    const opener = page.getByRole('button', { name: 'New goal' }).first();
    await opener.focus();

    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'New goal' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Title')).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test('moves through the calendar with the arrow keys', async ({ page }) => {
    await page.goto('/goals/g2');
    const cells = page.getByRole('gridcell', { name: /20\d\d:/ });
    await cells.first().focus();

    await page.keyboard.press('ArrowRight');
    await expect(cells.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(cells.nth(8)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(cells.first()).toBeFocused();
  });
});

test.describe('mobile drawer', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('traps focus, closes on Escape and hands focus back to the menu button', async ({
    page,
  }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Open menu' });
    await expect(toggle).toBeVisible();

    await toggle.click();
    const drawer = page.getByRole('dialog', { name: 'Navigation' });
    await expect(drawer).toBeVisible();

    // Tabbing around never reaches the page behind the drawer.
    for (let press = 0; press < 8; press++) {
      await page.keyboard.press('Tab');
      await expect(page.locator('main :focus')).toHaveCount(0);
    }

    await page.keyboard.press('Escape');

    await expect(drawer).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test('closes after choosing a destination', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();

    await page
      .getByRole('dialog', { name: 'Navigation' })
      .getByRole('link', { name: 'Goals' })
      .click();

    await expect(page.getByRole('heading', { level: 1, name: 'Goals' })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeHidden();
  });
});

for (const [name, width, height] of [
  ['mobile', 360, 740],
  ['tablet', 768, 900],
  ['desktop', 1280, 800],
] as const) {
  test.describe(`layout on ${name}`, () => {
    test.use({ viewport: { width, height } });

    for (const path of [
      '/',
      '/goals',
      '/goals/g1',
      '/calendar',
      '/history',
      '/insights',
      '/achievements',
    ]) {
      test(`${path} does not scroll sideways`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await page.waitForLoadState('networkidle');

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  });
}

test.describe('connection', () => {
  test('warns when offline and welcomes the user back', async ({ page, context }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

    await context.setOffline(true);
    await expect(
      page.getByText('You are offline. Your changes will be sent when you reconnect.'),
    ).toBeVisible();

    await context.setOffline(false);
    await expect(page.getByText('You are offline.')).toBeHidden();
    await expect(page.getByText('Back online')).toBeVisible();
  });
});
