/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves this project at /<repo>/. Override with BASE_PATH for
// another host (e.g. BASE_PATH=/ for a custom domain root).
const base = process.env.BASE_PATH ?? '/canadian-amateur-radio-course/';

export default defineConfig({
  base,
  build: {
    rollupOptions: {
      output: {
        // Keep every precached file under the 2 MiB workbox cap: the course
        // content and the Canadian Basic bank each get their own chunk
        // instead of riding the entry chunk.
        manualChunks(id) {
          if (id.includes('/src/data/content/')) return 'course-content';
          if (id.endsWith('/src/data/banks/ca-basic.json')) return 'bank-ca-basic';
          return undefined;
        },
      },
    },
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico'],
      manifest: {
        name: 'Canadian Amateur Radio Course',
        short_name: 'Ham Course CA',
        description:
          "Free, offline study course for the ISED Amateur Radio Operator Certificate (Basic Qualification) — Open Source Canadian Amateur's Radio Operator Guild.",
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#F4EFE5',
        theme_color: '#2F5E5B',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache = the app shell, every SHIPPED bank's chunk (the bank data
        // rides the entry chunks) and every figure emitted into dist (today:
        // us-tech's). PARKED banks are deliberately absent from the build.
        globPatterns: ['**/*.{js,css,html,ico,jpg,png,svg,woff2}'],
        // Guard against a stray oversized asset ballooning the precache.
        maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
        // Offline navigations to any subpath of the app fall back to the shell.
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    environment: 'happy-dom',
    globals: true,
    // IndexedDB is absent in happy-dom: fake-indexeddb implements it for tests.
    setupFiles: ['fake-indexeddb/auto'],
  },
});
