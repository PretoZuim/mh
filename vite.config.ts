import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: 'img',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: 'index.html',
        builds: 'builds.html',
        items: 'items.html',
        'monster-detail': 'monster-detail.html',
        planner: 'planner.html'
      }
    }
  },
  server: {
    port: 3000,
    open: true
  }
});