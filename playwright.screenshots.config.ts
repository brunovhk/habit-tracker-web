import { defineConfig, devices } from '@playwright/test';

// Regenerates the README images with `npm run screenshots`. Kept apart from the e2e suite so it
// never runs in CI: it only needs the dev server, because the API is mocked.
const PORT = Number(process.env.E2E_PORT ?? 5173);

export default defineConfig({
  testDir: './scripts',
  testMatch: 'screenshots.spec.ts',
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://localhost:${String(PORT)}`, ...devices['Desktop Chrome'] },
  webServer: {
    command: `npm run dev -- --port ${String(PORT)}`,
    url: `http://localhost:${String(PORT)}`,
    reuseExistingServer: true,
    env: { VITE_DEMO_EMAIL: 'demo@example.com', VITE_DEMO_PASSWORD: 'demo-pass-123' },
  },
});
