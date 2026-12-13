import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

// Every test registers a user and page loads restore the session, so a full run makes many
// calls to the API's rate-limited auth routes (10 per minute per address by default).
// Start the API used for e2e with a high `AUTH_RATE_LIMIT` (for example 1000), or run the
// specs one at a time, otherwise a restore can answer 429 and look like a signed-out user.

export const PASSWORD = 'a-long-passphrase';

export function uniqueEmail(): string {
  return `${randomUUID()}@e2e.example.com`;
}

/** Registers through the UI; the app signs the new user in and opens the dashboard. */
export async function register(page: Page, email: string): Promise<void> {
  await page.goto('/register');
  await page.getByLabel('Name (optional)').fill('E2E User');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
}

export async function registerAndOpenGoals(page: Page): Promise<void> {
  await register(page, uniqueEmail());
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  await page.getByRole('link', { name: 'Goals' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Goals' })).toBeVisible();
}

export async function createGoal(page: Page, title: string): Promise<void> {
  await page.getByRole('button', { name: 'New goal' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'New goal' });
  await dialog.getByLabel('Title').fill(title);
  await dialog.getByRole('button', { name: 'Create goal' }).click();
  await expect(page.getByRole('heading', { level: 3, name: title })).toBeVisible();
}
