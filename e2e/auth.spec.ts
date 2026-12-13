import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

// These flows talk to a real habit-tracker-api on http://localhost:3000 through the
// Vite dev proxy, so the HttpOnly refresh cookie is exercised end to end.

const PASSWORD = 'a-long-passphrase';

function uniqueEmail(): string {
  return `${randomUUID()}@e2e.example.com`;
}

async function register(page: Page, email: string): Promise<void> {
  await page.goto('/register');
  await page.getByLabel('Name (optional)').fill('E2E User');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
}

test.describe('authentication', () => {
  test('registers, keeps the session across a reload and signs out', async ({ page }) => {
    await register(page, uniqueEmail());

    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

    // The refresh cookie restores the session; nothing is persisted in web storage.
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    const storedKeys = await page.evaluate(() => [
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
    ]);
    expect(storedKeys).toEqual([]);

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();

    // After signing out, a reload must not bring the session back.
    await page.reload();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('signs in with an existing account', async ({ page, context }) => {
    const email = uniqueEmail();
    await register(page, email);
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await context.clearCookies();

    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  });

  test('rejects a wrong password with a clear message', async ({ page }) => {
    const email = uniqueEmail();
    await register(page, email);
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign out' }).click();

    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('not-the-password');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByText('Invalid email or password.')).toBeVisible();
  });

  test('reports an already registered email on the email field', async ({ page }) => {
    const email = uniqueEmail();
    await register(page, email);
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign out' }).click();
    // Wait for the sign-out to finish: navigating away would cancel the logout request.
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();

    await register(page, email);

    await expect(page.getByText('This email is already registered.')).toBeVisible();
  });
});
