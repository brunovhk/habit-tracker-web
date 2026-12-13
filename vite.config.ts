import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The API does not enable CORS, so the dev server proxies `/api` to it and the
// browser only ever talks to its own origin.
const API_TARGET = 'http://localhost:3000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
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
