import { expect, test } from '@playwright/test';
import { createGoal, registerAndOpenGoals } from './helpers.ts';

// These flows talk to a real habit-tracker-api on http://localhost:3000 through the Vite dev proxy.

test.describe('goals and check-ins', () => {
  test('creates a goal, checks in, undoes, edits, archives and deletes it', async ({ page }) => {
    await registerAndOpenGoals(page);
    await expect(page.getByText('No active goals yet')).toBeVisible();

    await createGoal(page, 'Read for 20 minutes');
    await expect(page.getByText('0-day streak')).toBeVisible();

    // Check in: the card flips right away and the streak follows once stats are refreshed.
    await page.getByRole('button', { name: 'Check in today' }).click();
    await expect(page.getByRole('button', { name: "Undo today's check-in" })).toBeVisible();
    await expect(page.getByText('1-day streak')).toBeVisible();

    // The check-in survives a reload because it was really saved.
    await page.reload();
    await expect(page.getByRole('button', { name: "Undo today's check-in" })).toBeVisible();

    await page.getByRole('button', { name: "Undo today's check-in" }).click();
    await expect(page.getByRole('button', { name: 'Check in today' })).toBeVisible();
    await expect(page.getByText('0-day streak')).toBeVisible();

    await page.getByRole('button', { name: 'Edit Read for 20 minutes' }).click();
    const editDialog = page.getByRole('dialog', { name: 'Edit goal' });
    await editDialog.getByLabel('Title').fill('Read for 30 minutes');
    await editDialog.getByLabel('Description (optional)').fill('Fiction counts too.');
    await editDialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Read for 30 minutes' }),
    ).toBeVisible();
    await expect(page.getByText('Fiction counts too.')).toBeVisible();

    await page.getByRole('button', { name: 'Archive Read for 30 minutes' }).click();
    await expect(page.getByText('No active goals yet')).toBeVisible();
    await page.getByRole('button', { name: 'Archived' }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Read for 30 minutes' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Check in today' })).toBeDisabled();

    await page.getByRole('button', { name: 'Delete Read for 30 minutes' }).click();
    await page
      .getByRole('dialog', { name: 'Delete goal' })
      .getByRole('button', { name: 'Delete goal' })
      .click();
    await expect(page.getByText('No archived goals')).toBeVisible();
  });

  test('rolls the check-in back and warns the user when the request fails', async ({ page }) => {
    await registerAndOpenGoals(page);
    await createGoal(page, 'Stretch');

    await page.route('**/api/goals/*/check-ins', async (route) => {
      if (route.request().method() === 'POST') {
        await route.abort();
        return;
      }
      await route.continue();
    });
    await page.getByRole('button', { name: 'Check in today' }).click();

    await expect(page.getByText('Cannot reach the server', { exact: false }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Check in today' })).toBeVisible();
  });

  test('keeps goals private to their owner across sessions', async ({ page }) => {
    await registerAndOpenGoals(page);
    await createGoal(page, 'Meditate');
    await page.getByRole('button', { name: 'Sign out' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();

    await registerAndOpenGoals(page);

    await expect(page.getByText('No active goals yet')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Meditate' })).toHaveCount(0);
  });
});
