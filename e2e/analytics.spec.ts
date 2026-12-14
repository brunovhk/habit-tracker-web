import { expect, test } from '@playwright/test';
import { createGoal, registerAndOpenGoals } from './helpers.ts';

// These flows talk to a real habit-tracker-api on http://localhost:3000 through the Vite dev proxy.

test.describe('dashboard, stats and heatmap', () => {
  test('shows today, streaks and the calendar after a check-in', async ({ page }) => {
    await registerAndOpenGoals(page);
    await createGoal(page, 'Read for 20 minutes');

    // The dashboard starts with a goal that is waiting for today's check-in.
    await page.getByRole('link', { name: 'Dashboard' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Checked in today' })).toContainText('0/1');

    await page.getByRole('button', { name: 'Check in today' }).click();
    await expect(page.getByRole('group', { name: 'Checked in today' })).toContainText('1/1');
    await expect(page.getByText('All done for today')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Best current streak' })).toContainText('1');
    await expect(page.getByRole('table', { name: 'Completion rate per goal' })).toBeAttached();

    // The goal page has the same numbers and a calendar with today marked.
    await page.getByRole('link', { name: 'Read for 20 minutes' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Read for 20 minutes' }),
    ).toBeVisible();
    await expect(page.getByRole('group', { name: 'Current streak' })).toContainText('1');
    await expect(page.getByRole('group', { name: 'Total check-ins' })).toContainText('1');
    await expect(page.getByRole('gridcell', { name: /: checked in$/ })).toHaveCount(1);
    await expect(page.getByRole('status').filter({ hasText: 'this month' })).toHaveText(
      '1 check-in this month',
    );

    // Months before the goal existed are not offered; the current month has no next month.
    await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Previous month' })).toBeDisabled();
  });

  test('walks the calendar with the keyboard', async ({ page }) => {
    await registerAndOpenGoals(page);
    await createGoal(page, 'Stretch');
    await page.getByRole('link', { name: 'Stretch' }).click();

    const cells = page.getByRole('gridcell', { name: /2\d\d\d:/ });
    await cells.first().focus();
    await page.keyboard.press('ArrowRight');

    await expect(cells.nth(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(cells.last()).toBeFocused();
  });

  test('says so when a goal does not exist', async ({ page }) => {
    await registerAndOpenGoals(page);

    await page.goto('/goals/00000000-0000-4000-8000-000000000000');

    await expect(page.getByRole('heading', { name: 'Goal not found' })).toBeVisible();
    await page.getByRole('link', { name: 'All goals' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Goals' })).toBeVisible();
  });
});
