/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

// GitHub Pages serves this project at /<repo>/. Override with BASE_PATH for
// another host (e.g. BASE_PATH=/ for a custom domain root).
const base = process.env.BASE_PATH ?? '/canadian-amateur-radio-course/';

// Set by the edition-trim plugin once Vite resolves the build's outDir.
let trimOutDir = resolve(__dirname, 'dist');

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
    // This edition ships the Canadian Basic bank only (src/data/app-config.ts).
    // Upstream's US and Canadian Advanced banks stay in the source for their
    // tests and the data pipeline, but the production build replaces their
    // data with empty lists and drops their figures, so learners don't
    // download them. Dev server and tests are unaffected (apply: 'build').
    {
      name: 'edition-trim',
      apply: 'build',
      enforce: 'pre',
      load(id: string) {
        if (/[\\/]src[\\/]data[\\/]banks[\\/](us-tech|us-general|us-extra|ca-advanced)\.json$/.test(id)) return '[]';
        return undefined;
      },
      configResolved(config: { root: string; build: { outDir: string } }) {
        trimOutDir = resolve(config.root, config.build.outDir);
      },
      closeBundle() {
        rmSync(resolve(trimOutDir, 'figures'), { recursive: true, force: true });
      },
    },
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
        // Precache = the app shell, the Canadian Basic bank and course content
        // chunks, the icons and ISED's two reference-sheet PDFs. Upstream
        // banks and their figures are trimmed out (see edition-trim above).
        globPatterns: ['**/*.{js,css,html,ico,jpg,png,svg,woff2,pdf}'],
        globIgnores: ['figures/**'],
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
