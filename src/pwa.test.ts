import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

/**
 * The precache promise, as it actually ships (Canadian Basic edition):
 *
 *  - the app shell, the CSS, the Canadian Basic bank chunk and the course
 *    content chunk are PRECACHED, so a first install works fully offline;
 *  - ISED's two reference-sheet PDFs are precached, unaltered;
 *  - upstream's US and Canadian Advanced banks and their figures are trimmed
 *    out of the build (vite.config.ts, edition-trim), so learners never
 *    download them;
 *  - every precached asset stays under workbox's 2 MiB per-asset cap.
 *
 * These tests read dist/, so run `npm run build` first.
 */
describe('pwa precache manifest (after build)', () => {
  const dist = resolve('dist');
  const built = existsSync(resolve(dist, 'sw.js'));

  /** Built-artifact preflight: names the missing `npm run build`, never builds in-process. */
  const swText = () => {
    if (!existsSync(resolve(dist, 'sw.js'))) {
      throw new Error('dist/sw.js missing — run npm run build first');
    }
    return readFileSync(resolve(dist, 'sw.js'), 'utf8');
  };

  it('the build artifacts exist (run npm run build first)', () => {
    expect(built, 'dist/sw.js missing — run `npm run build` first').toBe(true);
    expect(existsSync(resolve(dist, 'manifest.webmanifest'))).toBe(true);
  });

  it('manifest.webmanifest has the Guild edition identity (GitHub Pages base path)', () => {
    const m = JSON.parse(readFileSync(resolve(dist, 'manifest.webmanifest'), 'utf8'));
    expect(m.name).toBe('Canadian Amateur Radio Course');
    expect(m.start_url).toBe('/canadian-amateur-radio-course/');
    expect(m.scope).toBe('/canadian-amateur-radio-course/');
    expect(m.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true);
    expect(m.theme_color.toLowerCase()).toBe('#2f5e5b');
    expect(m.display).toBe('standalone');
  });

  it('the precache manifest covers the shell, the shipped bank chunk and the css', () => {
    const sw = swText();
    // index.html shell,
    expect(sw).toMatch(/index\.html/);
    // the single shipped entry chunk that carries both banks' question data,
    const chunk = sw.match(/assets\/index-[\w-]+\.js/);
    expect(chunk, 'entry chunk precached').not.toBeNull();
    expect(existsSync(resolve(dist, chunk![0]))).toBe(true);
    // and the stylesheet.
    const css = sw.match(/assets\/index-[\w-]+\.css/);
    expect(css, 'stylesheet precached').not.toBeNull();
  });

  it('the offline download carries the Canadian Basic edition only', () => {
    const sw = swText();
    // no upstream bank figures and no parked bank names in the precache
    expect(sw).not.toMatch(/figures\//);
    expect(sw).not.toMatch(/us-tech|us-general|us-extra|ca-advanced/);
    expect(existsSync(resolve(dist, 'figures'))).toBe(false);
    // no upstream question data in any shipped script (T1A01 is the first
    // US Technician question id; B-001-001-001 the first Canadian Basic one)
    const js = readdirSync(resolve(dist, 'assets')).filter(f => f.endsWith('.js'))
      .map(f => readFileSync(resolve(dist, 'assets', f), 'utf8')).join('\n');
    expect(js).not.toContain('"T1A01"');
    expect(js).toContain('B-001-001-001');
  });

  it('precaches both ISED reference sheets, unaltered', () => {
    const sw = swText();
    for (const [f, sha] of [
      ['reference/ised-basic-reference-exam-2025.pdf', 'e4e6a0ec35d9ccec2732b6c2a950b3ea721f826d44160b54b4e6298e86b93ae9'],
      ['reference/ised-basic-reference-training-2025.pdf', '2e0bf5e30a621852db0bf3c1e3954bbd60f906b19c531d97eab9b35c8f1a831e'],
    ] as const) {
      expect(sw).toContain(f);
      expect(createHash('sha256').update(readFileSync(resolve(dist, f))).digest('hex')).toBe(sha);
    }
  });

  it('course content and the Canadian Basic bank ship in their own precached chunks', () => {
    const sw = swText();
    for (const name of ['course-content', 'bank-ca-basic']) {
      const chunk = sw.match(new RegExp(`assets/${name}-[\\w-]+\\.js`));
      expect(chunk, `${name} chunk precached`).not.toBeNull();
      expect(existsSync(resolve(dist, chunk![0]))).toBe(true);
    }
  });

  it('every precached asset stays under the 2 MiB per-asset cap', () => {
    const sw = swText();
    const urls = [...sw.matchAll(/url:"([^"]+)"/g)].map(m => m[1]!);
    expect(urls.length, 'non-empty precache manifest').toBeGreaterThan(0);
    for (const url of urls) {
      const file = resolve(dist, url);
      expect(existsSync(file), `precache entry exists in dist: ${url}`).toBe(true);
      expect(statSync(file).size, url).toBeLessThan(2 * 1024 * 1024);
    }
  });

  it('offline navigations fall back to the app shell (navigateFallback)', () => {
    const sw = swText();
    // the SW registers a NavigationRoute bound to index.html —
    // any subpath of the app falls back to the app shell offline.
    expect(sw).toContain('registerRoute');
    expect(sw).toMatch(/NavigationRoute\(/);
    expect(sw).toMatch(/createHandlerBoundToURL\("index\.html"\)/);
  });
});

describe('pwa icons (installability)', () => {
  it('the manifest declares 192 + 512 icons that exist in dist', () => {
    const dist = resolve('dist');
    if (!existsSync(resolve(dist, 'manifest.webmanifest'))) {
      throw new Error('dist/manifest.webmanifest missing — run npm run build first');
    }
    expect(existsSync(resolve(dist, 'pwa-192.png'))).toBe(true);
    expect(existsSync(resolve(dist, 'pwa-512.png'))).toBe(true);
    const m = JSON.parse(readFileSync(resolve(dist, 'manifest.webmanifest'), 'utf8'));
    expect(m.icons?.length).toBeGreaterThanOrEqual(2);
    expect(m.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true);
  });

  it('index.html exposes the apple-touch-icon iOS needs for its Home Screen icon', () => {
    const dist = resolve('dist');
    if (!existsSync(resolve(dist, 'index.html'))) {
      throw new Error('dist/index.html missing — run npm run build first');
    }
    // iOS Safari does NOT take the manifest icons for the Home Screen; without
    // an explicit apple-touch-icon link it screenshots the page instead.
    const html = readFileSync(resolve(dist, 'index.html'), 'utf8');
    const link = html.match(/<link\s+rel="apple-touch-icon"\s+href="([^"]+)"\s*\/?>/);
    expect(link, 'apple-touch-icon link present in the built head').not.toBeNull();
    expect(link![1]).toBe('/canadian-amateur-radio-course/pwa-192.png');
    expect(existsSync(resolve(dist, 'pwa-192.png'))).toBe(true);
  });
});
