import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The API does not enable CORS, so the dev server proxies `/api` to it and the
// browser only ever talks to its own origin. `API_PROXY_TARGET` points the proxy at an API that
// is not on port 3000 (CI, or a throwaway stack next to a running one).
const API_TARGET = process.env.API_PROXY_TARGET ?? 'http://localhost:3000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              // React is needed by the app and by the charts: its own chunk keeps it from being
              // pulled into the charts chunk, which would make every page download the charts.
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              // Charts are only used by the dashboard: keep their dependencies in one named chunk
              // that is downloaded on demand instead of being folded into a shared page chunk.
              name: 'recharts',
              test: /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|internmap|decimal\.js-light|@reduxjs[\\/]toolkit|react-redux|redux|redux-thunk|immer|reselect|es-toolkit)[\\/]/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        // The API scopes its refresh cookie to `/auth`; behind the `/api` prefix the browser
        // would never send it back, so the cookie path is rewritten to match.
        cookiePathRewrite: { '/auth': '/api/auth' },
      },
    },
  },
});
