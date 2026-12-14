import { expect, test } from '@playwright/test';
import { createGoal, registerAndOpenGoals } from './helpers.ts';

// These flows talk to a real habit-tracker-api on http://localhost:3000 through the Vite dev proxy.

test.describe('calendar, history, insights and achievements', () => {
  test('checks in with a note from the calendar and finds it everywhere', async ({ page }) => {
    await registerAndOpenGoals(page);
    await createGoal(page, 'Read for 20 minutes');

    // The calendar opens on today, with the goal waiting for a check-in.
    await page.getByRole('link', { name: 'Calendar' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'Calendar' })).toBeVisible();
    const panel = page.getByRole('region', { name: /, \d{4}$/ });
    await expect(panel.getByText('0 of 1 goal checked in')).toBeVisible();

    await panel.getByLabel('Note for Read for 20 minutes').fill('Two chapters');
    await panel.getByRole('button', { name: 'Check in Read for 20 minutes' }).click();
    await expect(panel.getByText('1 of 1 goal checked in')).toBeVisible();
    await expect(panel.getByText(/Two chapters/)).toBeVisible();
    await expect(page.getByRole('button', { name: /: 1 of 1 goals checked in$/ })).toBeVisible();

    // History lists it with the note.
    await page.getByRole('link', { name: 'History' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
    await expect(page.getByText('1 check-in in')).toBeVisible();
    await expect(page.getByText('Two chapters')).toBeVisible();

    // Insights counts it.
    await page.getByRole('link', { name: 'Insights' }).first().click();
    await expect(page.getByRole('group', { name: 'Check-ins' })).toContainText('1');
    await expect(page.getByRole('group', { name: 'Perfect days' })).toContainText('1');
    await expect(page.getByRole('img', { name: /Activity heatmap: 1 check-in/ })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Completion rate per goal' })).toBeAttached();

    // Achievements unlock the first milestones.
    await page.getByRole('link', { name: 'Achievements' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'Achievements' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'First step' }).locator('xpath=ancestor::li'),
    ).toContainText('Unlocked');
    await expect(
      page.getByRole('heading', { name: 'Goal setter' }).locator('xpath=ancestor::li'),
    ).toContainText('Unlocked');
    await expect(
      page.getByRole('heading', { name: 'One week strong' }).locator('xpath=ancestor::li'),
    ).toContainText('1 of 7 days');
  });

  test('undoes a check-in from the calendar', async ({ page }) => {
    await registerAndOpenGoals(page);
    await createGoal(page, 'Stretch');
    await page.getByRole('link', { name: 'Calendar' }).first().click();
    const panel = page.getByRole('region', { name: /, \d{4}$/ });

    await panel.getByRole('button', { name: 'Check in Stretch' }).click();
    await expect(panel.getByText('1 of 1 goal checked in')).toBeVisible();
    await panel.getByRole('button', { name: 'Undo check-in for Stretch' }).click();

    await expect(panel.getByText('0 of 1 goal checked in')).toBeVisible();
    await expect(page.getByRole('button', { name: /: 0 of 1 goals checked in$/ })).toBeVisible();
  });

  test('shows friendly empty states for a new account', async ({ page }) => {
    await registerAndOpenGoals(page);

    for (const [link, text] of [
      ['Calendar', 'Nothing to show yet'],
      ['History', 'No history yet'],
      ['Insights', 'Nothing to analyse yet'],
      ['Achievements', 'No achievements yet'],
    ] as const) {
      await page.getByRole('link', { name: link }).first().click();
      await expect(page.getByText(text)).toBeVisible();
    }
  });
});
