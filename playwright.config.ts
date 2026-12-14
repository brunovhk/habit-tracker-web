import { defineConfig, devices } from '@playwright/test';

// `E2E_PORT` lets the suite use another port when 5173 is taken by a dev server of its own.
const PORT = Number(process.env.E2E_PORT ?? 5173);
const BASE_URL = `http://localhost:${String(PORT)}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: BASE_URL, trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -- --port ${String(PORT)}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
  },
});
