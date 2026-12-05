import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// WCAG 2.1 AA contrast guard for the colour pairs the Push 24 audit fixed.
// Reads src/styles/tokens.css, so a palette change that breaks contrast
// fails here before it ships.

const css = readFileSync(resolve(__dirname, 'tokens.css'), 'utf8');
const palette: Record<string, string> = Object.fromEntries(
  [...css.matchAll(/--(tl-[a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map(m => [m[1]!, m[2]!.toLowerCase()]),
);

function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--(tl-[a-z-]+):\s*([^;]+);/g)) {
    const v = m[2]!.trim();
    const ref = /^var\(--(tl-[a-z-]+)\)$/.exec(v);
    out[m[1]!] = ((ref ? palette[ref[1]!] : v) ?? v).toLowerCase();
  }
  return out;
}

function luminance(hex: string): number {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};

describe('colour contrast (WCAG 2.1 AA, 4.5:1 for text)', () => {
  const light = block(':root {');
  const dark = block(":root[data-mode='dark'] {");

  it('light theme: selected tab, links and muted text', () => {
    expect(contrast(light['tl-tab-active-fg']!, light['tl-choice-bg']!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(light['tl-link']!, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(light['tl-text-muted']!, palette['tl-stone']!)).toBeGreaterThanOrEqual(4.5);
  });

  it('dark theme: selected tab, links and muted text on every dark surface', () => {
    expect(contrast(dark['tl-tab-active-fg']!, dark['tl-choice-bg']!)).toBeGreaterThanOrEqual(4.5);
    for (const surface of [palette['tl-slate']!, palette['tl-navy']!, dark['tl-choice-bg']!]) {
      expect(contrast(dark['tl-link']!, surface), `link on ${surface}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(dark['tl-text-muted']!, surface), `muted on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('selected-tab underline is a visible 3:1 state indicator in both themes', () => {
    expect(contrast(light['tl-tab-active-line']!, light['tl-choice-bg']!)).toBeGreaterThanOrEqual(3);
    expect(contrast(dark['tl-tab-active-line']!, dark['tl-choice-bg']!)).toBeGreaterThanOrEqual(3);
  });
});

describe('components only use colour tokens that exist', () => {
  it('every var(--tl-…) in src/components is defined in tokens.css', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const tokens = readFileSync('src/styles/tokens.css', 'utf8');
    const defined = new Set([...tokens.matchAll(/(--tl-[a-z0-9-]+)\s*:/g)].map(m => m[1]));
    const missing: string[] = [];
    for (const f of readdirSync('src/components').filter(n => n.endsWith('.ts') && !n.endsWith('.test.ts'))) {
      const src = readFileSync(`src/components/${f}`, 'utf8');
      for (const m of src.matchAll(/var\((--tl-[a-z0-9-]+)/g)) {
        if (!defined.has(m[1]!)) missing.push(`${f}: ${m[1]}`);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});
