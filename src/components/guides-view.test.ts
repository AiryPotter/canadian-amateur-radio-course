import { describe, it, expect } from 'vitest';
import { fixture, html } from '@open-wc/testing';
import './guides-view.js';
import './exam-shell.js';
import type { GuidesView } from './guides-view.js';
import type { ExamShell } from './exam-shell.js';
import { APP_BANKS } from '../data/app-config.js';
import { guideList } from '../data/course-content.js';

describe('practical guides', () => {
  it('ships the three Phase 7 guides in reading order, each checked and sourced', () => {
    const list = guideList();
    expect(list.map(g => g.id)).toEqual(['book-your-exam', 'field-radios', 'after-you-pass']);
    for (const g of list) {
      expect(g.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(g.sources.length).toBeGreaterThan(0);
      expect(g.html).not.toMatch(/<script/i);
    }
  });

  it('never stores examiner personal data, only a link to ISED\'s live search', () => {
    const book = guideList().find(g => g.id === 'book-your-exam')!;
    expect(book.html).not.toMatch(/@|\(\d{3}\)\s?\d{3}-\d{4}|\d{3}-\d{3}-\d{4}/);
    expect(book.sources.some(s => s.url.includes('amateur-radio-operator-certificate-services'))).toBe(true);
  });

  it('lists the guides as cards, opens one and returns to the list', async () => {
    const el = await fixture<GuidesView>(html`<guides-view></guides-view>`);
    const cards = el.shadowRoot!.querySelectorAll('button.card');
    expect(cards).toHaveLength(3);
    (cards[1] as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('h2')!.textContent).toContain('Field radios');
    expect(el.shadowRoot!.textContent).toMatch(/Facts last checked \d{4}-\d{2}-\d{2}/);
    expect(el.shadowRoot!.querySelectorAll('.sources a').length).toBeGreaterThan(0);
    (el.shadowRoot!.querySelector('button.back') as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelectorAll('button.card')).toHaveLength(3);
  });

  it('is reachable from the Guides tab of the edition', async () => {
    const el = await fixture<ExamShell>(html`<exam-shell .banks="${APP_BANKS}" .edition="${true}"></exam-shell>`);
    (el.shadowRoot!.querySelector('button.tab[data-tab="guides"]') as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('guides-view')).not.toBeNull();
  });
});
