import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: /api is proxied to the local Express server.
// Prod: requests go to VITE_API_URL (set in deployment env vars).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        // Override when the backend runs on another port (e.g. 5000 is taken):
        // VITE_PROXY_TARGET=http://localhost:5010 npm run dev
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
