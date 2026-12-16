import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    // Pinned so a developer's .env.local (for example the demo account) never changes the tests.
    env: {
      VITE_API_BASE_URL: 'http://localhost:3000',
      VITE_DEMO_EMAIL: '',
      VITE_DEMO_PASSWORD: '',
    },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/test/**', 'src/**/*.test.{ts,tsx}', 'src/main.tsx', 'src/vite-env.d.ts'],
      reporter: ['text', 'text-summary', 'json-summary', 'lcov', 'html'],
      // A floor a little under what the suite measures, so a regression fails CI without
      // making unrelated changes flaky. Raise it when coverage grows.
      thresholds: { statements: 98, lines: 98, functions: 98, branches: 93 },
    },
  },
});
