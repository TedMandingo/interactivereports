import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:3001',
      '/mcp': 'http://127.0.0.1:3001',
      '/oembed': 'http://127.0.0.1:3001',
      '/s/': 'http://127.0.0.1:3001',
      '/preview/': 'http://127.0.0.1:3001',
      '/templates/': 'http://127.0.0.1:3001',
      '/app-assets/': 'http://127.0.0.1:3001',
      '/.well-known/': 'http://127.0.0.1:3001',
      '/oauth/': 'http://127.0.0.1:3001',
    },
  },
});
