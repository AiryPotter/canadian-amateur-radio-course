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
  it('opens on "Start here" with the three paths and six tabs', async () => {
    const el = await shell();
    expect(el.tab).toBe('start');
    const tabs = [...el.shadowRoot!.querySelectorAll('button.tab')].map(b => b.getAttribute('data-tab'));
    expect(tabs).toEqual(['start', 'course', 'practice', 'review', 'exam', 'guides']);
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
    (q(el, 'button.next-topic') as HTMLButtonElement).click(); // lesson first if written, else questions
    await el.updateComplete;
    expect(el.view.kind === 'lesson' || el.view.kind === 'practice').toBe(true);
    expect((el.view as any).section).toBe('B-001-002');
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

import { STUDY_PLAN_KEY } from '../lib/learning-paths.js';
import { CA_BASIC, BANKS, type ExamQuestion } from '../data/exam-banks.js';
import { ExamSession } from './exam-session.js';
import { contentIdentityFromQuestion } from '../lib/ident.js';

describe('edition: test-first study plan', () => {
  it('a submitted mock exam becomes a saved plan shown on the course map', async () => {
    const el = await shell();
    (q(el, 'button.tab[data-tab="exam"]') as HTMLButtonElement).click();
    await settle(el);
    const exam = q(el, 'exam-session') as any;
    await exam.updateComplete;
    const bank = BANKS.find(b => b.id === 'ca-basic')!;
    const paper = ExamSession.sampleQuestions(bank, 42);
    // right everywhere except the first 3 topics (wrong) and the last one (blank)
    const answers = paper.map((pq, i) => (i < 3 ? (pq.correctIndex + 1) % 4 : i === paper.length - 1 ? null : pq.correctIndex));
    exam.session = { bank: 'ca-basic', startedAt: Date.now(), savedAt: Date.now(), position: 0,
      questionIdentities: paper.map(contentIdentityFromQuestion), answers };
    exam.started = true;
    (window as any).confirm = () => true;
    await exam.updateComplete;
    await exam.submit();
    await settle(el); await exam.updateComplete;
    const missed = [paper[0]!.section, paper[1]!.section, paper[2]!.section, paper[99]!.section];
    expect(el.plan?.topics).toEqual(missed);
    expect((await el.progress.getSetting<any>(STUDY_PLAN_KEY, null))?.topics).toEqual(missed);
    const links = [...exam.shadowRoot.querySelectorAll('button.topic-link')].map((b: Element) => b.getAttribute('data-topic'));
    expect(links).toEqual(missed);
    // clicking a plan topic opens it in the course (B-001-001 has a lesson)
    (exam.shadowRoot.querySelector('button.topic-link') as HTMLButtonElement).click();
    await settle(el);
    expect(el.tab).toBe('course');
    expect(q(el, 'lesson-view')).not.toBeNull();
    // and the map lists the plan
    el.view = { kind: 'practice-pick' }; await settle(el);
    const map = q(el, 'course-map')!; await (map as any).updateComplete;
    expect(map.shadowRoot!.textContent).toContain('Your study plan: 4 topics');
  });
});

describe('edition: question-first missed drill', () => {
  it('offers a drill of the questions you keep missing', async () => {
    const el = await shell();
    const wrong = (CA_BASIC as unknown as ExamQuestion[]).slice(10, 13);
    for (const w of wrong) await el.progress.recordAnswer(contentIdentityFromQuestion(w), false, Date.now());
    (q(el, 'button.tab[data-tab="practice"]') as HTMLButtonElement).click();
    await settle(el); await settle(el);
    const btn = q(el, 'button.missed-drill') as HTMLButtonElement;
    expect(btn?.textContent).toContain('(3)');
    btn.click(); await el.updateComplete;
    expect(q(el, '.session-bar')!.textContent).toContain('Missed questions');
    expect(q(el, '.session-bar')!.textContent).toContain('1 / 3');
  });
});

describe('edition: keyboard tab pattern (WAI-ARIA tabs)', () => {
  it('uses a roving tabindex and links the panel to the selected tab', async () => {
    const el = await shell();
    const tabs = [...el.shadowRoot!.querySelectorAll('button.tab')] as HTMLElement[];
    expect(tabs.filter(b => b.tabIndex === 0).map(b => b.dataset.tab)).toEqual(['start']);
    const panel = q(el, '[role="tabpanel"]')!;
    expect(panel.getAttribute('aria-labelledby')).toBe('tab-start');
    expect(tabs.every(b => b.getAttribute('aria-controls') === 'panel')).toBe(true);
  });

  it('ArrowRight, ArrowLeft, Home and End select and focus tabs', async () => {
    const el = await shell();
    const press = async (key: string) => {
      const cur = q(el, 'button.tab[aria-selected="true"]')!;
      cur.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await settle(el);
    };
    await press('ArrowRight');
    expect(el.tab).toBe('course');
    expect(el.shadowRoot!.activeElement?.id).toBe('tab-course');
    await press('ArrowLeft');
    await press('ArrowLeft');
    expect(el.tab).toBe('guides'); // wraps
    await press('Home');
    expect(el.tab).toBe('start');
    await press('End');
    expect(el.tab).toBe('guides');
    expect(q(el, '[role="tabpanel"]')!.getAttribute('aria-labelledby')).toBe('tab-guides');
  });

  it('draws the theme icon as an SVG that does not depend on fonts', async () => {
    const el = await shell();
    const btn = q(el, 'button.mode-btn')!;
    expect(btn.querySelector('svg.mode-icon')).not.toBeNull();
    expect(btn.textContent!.trim()).toBe('');
    expect(btn.getAttribute('aria-label')).toBeTruthy();
  });
});

describe('edition: restoring a backup refreshes the course', () => {
  it('a restored course.completed list shows on Start here', async () => {
    const el = await shell();
    const backup = q(el, 'progress-backup') as any;
    expect(backup).not.toBeNull();
    const text = JSON.stringify({
      app: 'canadian-amateur-radio-course', kind: 'progress-backup', exportedAt: '2026-12-03T00:00:00.000Z',
      bundle: { version: 1, records: {}, examSessions: [], attempts: [], settings: { 'course.completed': ['B-001-001', 'B-001-002'] } },
    });
    expect(await backup.restoreText(text)).toBe(true);
    await settle(el);
    await settle(el);
    expect((q(el, 'start-here') as any).completed).toBe(2);
  });
});

describe('edition: Start here puts the exam guide first', () => {
  it('Step 1 comes before the learning paths and opens the exam guide', async () => {
    const el = await shell();
    const sh = q(el, 'start-here') as any;
    await sh.updateComplete;
    const root = sh.shadowRoot as ShadowRoot;
    const step1 = root.querySelector('section.exam-first')!;
    const cards = root.querySelector('.cards')!;
    expect(step1).not.toBeNull();
    expect(step1.compareDocumentPosition(cards) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(step1.textContent).toContain('100 multiple-choice questions');
    (root.querySelector('button.exam-guide') as HTMLButtonElement).click();
    await settle(el);
    expect(el.tab).toBe('guides');
    const gv = q(el, 'guides-view') as any;
    await gv.updateComplete;
    expect(gv.shadowRoot.querySelector('h2').textContent).toContain('How to take the exam');
    // leaving and coming back shows the guide list, not a stale open guide
    (q(el, 'button.tab[data-tab="start"]') as HTMLButtonElement).click();
    await settle(el);
    (q(el, 'button.tab[data-tab="guides"]') as HTMLButtonElement).click();
    await settle(el);
    const gv2 = q(el, 'guides-view') as any;
    await gv2.updateComplete;
    expect(gv2.shadowRoot.querySelectorAll('button.card').length).toBe(3);
  });
});
