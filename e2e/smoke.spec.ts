import { expect, test } from '@playwright/test';

test('redirects a visitor without a session to the sign-in page', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Habit Tracker');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
});
