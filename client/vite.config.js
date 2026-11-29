import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: /api is proxied to the local Express server.
// Prod: requests go to VITE_API_URL (set in deployment env vars).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    allowedHosts: ['configure-vercel-services-classmate-0528723609755585.v0.build'],
    proxy: {
      '/api': {
        // Override when the backend runs on another port (e.g. 5000 is taken):
        // VITE_PROXY_TARGET=http://localhost:5010 npm run dev
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:5000',
        changeOrigin: true,
        // Pass the browser-facing host as X-Forwarded-Host so the API's same-origin CSRF check works behind proxies.
        xfwd: true,
      },
    },
  },
});
