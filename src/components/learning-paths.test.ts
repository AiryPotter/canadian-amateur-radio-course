import { describe, it, expect } from 'vitest';
import { fixture, html } from '@open-wc/testing';
import './exam-shell.js';
import type { ExamShell } from './exam-shell.js';
import { APP_BANKS } from '../data/app-config.js';
import { ProgressStore } from '../lib/progress.js';
import { COURSE_COMPLETED_KEY } from '../lib/learning-paths.js';

let n = 0;
async function shell(): Promise<ExamShell> {
  const el = await fixture<ExamShell>(html`<exam-shell .banks="${APP_BANKS}" .edition="${true}"></exam-shell>`);
  el.progress = new ProgressStore(`paths-test-${Date.now()}-${n++}`);
  await el.updateComplete;
  await new Promise(r => setTimeout(r, 20));
  await el.updateComplete;
  return el;
}
const q = (el: Element, sel: string) => el.shadowRoot!.querySelector(sel) as HTMLElement | null;
async function settle(el: ExamShell) { await new Promise(r => setTimeout(r, 15)); await el.updateComplete; }

describe('edition: Start here and the guided course', () => {
  it('opens on "Start here" with the three paths and five tabs', async () => {
    const el = await shell();
    expect(el.tab).toBe('start');
    const tabs = [...el.shadowRoot!.querySelectorAll('button.tab')].map(b => b.getAttribute('data-tab'));
    expect(tabs).toEqual(['start', 'course', 'practice', 'review', 'exam']);
    const start = q(el, 'start-here')!;
    await (start as any).updateComplete;
    expect(start.shadowRoot!.querySelectorAll('button.card')).toHaveLength(3);
    expect(start.shadowRoot!.textContent).toContain('70% passes');
  });

  it('each path card goes to its tab', async () => {
    const el = await shell();
    for (const [card, tab] of [['guided', 'course'], ['question', 'practice'], ['test', 'exam']] as const) {
      el.tab = 'start'; await el.updateComplete;
      const start = q(el, 'start-here')!; await (start as any).updateComplete;
      (start.shadowRoot!.querySelector(`button.card.${card}`) as HTMLButtonElement).click();
      await el.updateComplete;
      expect(el.tab).toBe(tab);
    }
  });

  it('guided: map → lesson → questions → topic complete → next topic', async () => {
    const el = await shell();
    (q(el, 'button.tab[data-tab="course"]') as HTMLButtonElement).click();
    await el.updateComplete;
    const map = q(el, 'course-map')!; await (map as any).updateComplete;
    expect(map.shadowRoot!.textContent).toContain('0 of 100 topics done');
    (map.shadowRoot!.querySelector('button.go') as HTMLButtonElement).click(); // Begin → B-001-001
    await el.updateComplete;
    const lesson = q(el, 'lesson-view')!; await (lesson as any).updateComplete;
    (lesson.shadowRoot!.querySelector('button.start') as HTMLButtonElement).click();
    await el.updateComplete;
    for (let i = 0; i < 4; i++) {
      const card = q(el, 'question-card')!; await (card as any).updateComplete;
      (card.shadowRoot!.querySelectorAll('button.choice')[0] as HTMLButtonElement).click();
      await (card as any).updateComplete;
      (card.shadowRoot!.querySelector('button.next') as HTMLButtonElement).click();
      await settle(el);
    }
    expect(q(el, '.course-done')!.textContent).toContain('B-001-001');
    expect(el.courseCompleted).toEqual(['B-001-001']);
    expect(await el.progress.getSetting(COURSE_COMPLETED_KEY, [])).toEqual(['B-001-001']);
    (q(el, 'button.next-topic') as HTMLButtonElement).click(); // no lesson yet → questions
    await el.updateComplete;
    expect(q(el, 'question-card')).not.toBeNull();
    expect(q(el, '.session-bar')!.textContent).toContain('B-001-002');
  });

  it('completed topics survive a reload', async () => {
    const el = await shell();
    await el.progress.setSetting(COURSE_COMPLETED_KEY, ['B-001-001', 'B-001-002']);
    const el2 = await fixture<ExamShell>(html`<exam-shell .banks="${APP_BANKS}" .edition="${true}"></exam-shell>`);
    el2.progress = el.progress;
    await settle(el2); await settle(el2);
    expect(el2.courseCompleted).toEqual(['B-001-001', 'B-001-002']);
  });

  it('without the edition flag the upstream tabs are unchanged', async () => {
    const el = await fixture<ExamShell>(html`<exam-shell></exam-shell>`);
    await el.updateComplete;
    expect(el.tab).toBe('practice');
    expect([...el.shadowRoot!.querySelectorAll('button.tab')].map(b => b.getAttribute('data-tab'))).toEqual(['practice', 'review', 'exam']);
  });
});
