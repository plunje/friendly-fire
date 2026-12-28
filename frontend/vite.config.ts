import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Dev: Vite op :5173, ook bereikbaar vanaf telefoons op het netwerk; /api gaat naar de backend op :8080.
// Productie: de backend serveert frontend/dist zelf, alles op één origin.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    proxy: { '/api': 'http://localhost:8080' },
    // De view-types komen uit ../backend/src/types.ts
    fs: { allow: ['..'] }
  }
});
