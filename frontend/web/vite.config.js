import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // In production nginx sends /api to the backend, so the site always calls its own address
    proxy: { '/api': { target: process.env.API_PROXY || 'http://localhost:5153' } }
  }
});
