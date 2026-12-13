import { expect, test } from '@playwright/test';

test('loads the app shell and placeholder dashboard', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Habit Tracker');
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
});
