import { describe, it, expect } from 'vitest';
import { fixture, html } from '@open-wc/testing';
import './lesson-view.js';
import './question-card.js';
import './exam-shell.js';
import type { ExamShell } from './exam-shell.js';
import { lessonFor } from '../data/course-content.js';
import { APP_BANKS } from '../data/app-config.js';
import { BANKS, CA_BASIC, type ExamQuestion } from '../data/exam-banks.js';

/** A bank the Guild writes no lessons for (upstream's US Technician bank). */
const lessonFreeBank = () => BANKS.find(b => b.id === 'us-tech')!;

describe('lesson-view', () => {
  it('shows the title, draft notice, lesson body, sources and licence', async () => {
    const el = await fixture(html`<lesson-view .topic="${'B-001-001'}" .lesson="${lessonFor('B-001-001')}" .questionCount="${4}"></lesson-view>`);
    const text = el.shadowRoot!.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain("Who makes Canada's radio rules");
    expect(text).toContain('Regulations and Policies');
    expect(text).toContain('Independently fact-checked');
    expect(text).toContain('Radiocommunication Act');
    expect(text).toContain('CC BY 4.0');
    expect(text).toContain('Practise this topic (4 questions)');
    expect(el.shadowRoot!.querySelectorAll('.sources a').length).toBeGreaterThanOrEqual(3);
    expect(el.shadowRoot!.querySelector('.body table')).not.toBeNull();
  });

  it('shows the draft notice for a lesson still at draft status', async () => {
    const draft = { ...lessonFor('B-001-001')!, status: 'draft' as const };
    const el = await fixture(html`<lesson-view .topic="${'B-001-001'}" .lesson="${draft}" .questionCount="${4}"></lesson-view>`);
    expect(el.shadowRoot!.textContent!.replace(/\s+/g, ' ')).toContain('not yet independently fact-checked');
  });

  it('asks to start practice and to go back', async () => {
    const el = await fixture(html`<lesson-view .topic="${'B-001-001'}" .lesson="${lessonFor('B-001-001')}" .questionCount="${4}"></lesson-view>`);
    const events: string[] = [];
    el.addEventListener('start-practice', () => events.push('start'));
    el.addEventListener('back', () => events.push('back'));
    (el.shadowRoot!.querySelector('button.start') as HTMLButtonElement).click();
    (el.shadowRoot!.querySelector('button.back') as HTMLButtonElement).click();
    expect(events).toEqual(['start', 'back']);
  });
});

describe('question-card with a Guild explanation', () => {
  const withWhy = (): ExamQuestion => ({
    ...(CA_BASIC.find(q => q.id === 'B-001-001-003')! as unknown as ExamQuestion),
    explanationHtml: '<p>ISED administers the Act.</p>',
    explanationStatus: 'draft',
  });

  it('shows the explanation after an answer in practice', async () => {
    const q = withWhy();
    const el = await fixture(html`<question-card .question="${q}"></question-card>`);
    expect(el.shadowRoot!.querySelector('.explanation.rich')).toBeNull();
    (el.shadowRoot!.querySelectorAll('button.choice')[q.correctIndex] as HTMLButtonElement).click();
    await (el as any).updateComplete;
    const why = el.shadowRoot!.querySelector('.explanation.rich');
    expect(why?.textContent).toContain('ISED administers the Act.');
    expect(why?.textContent?.toLowerCase()).toContain('draft');
  });

  it('never shows it in exam mode', async () => {
    const q = withWhy();
    const el = await fixture(html`<question-card .question="${q}" .examMode="${true}"></question-card>`);
    (el.shadowRoot!.querySelectorAll('button.choice')[0] as HTMLButtonElement).click();
    await (el as any).updateComplete;
    expect(el.shadowRoot!.querySelector('.explanation')).toBeNull();
  });
});

describe('exam-shell lesson flow (edition banks)', () => {
  async function chapterList(el: ExamShell): Promise<any> {
    for (let i = 0; i < 80; i++) {
      const cl = el.shadowRoot!.querySelector('chapter-list') as any;
      if (cl?.blocks?.length) return cl;
      await new Promise(r => setTimeout(r, 10));
      await el.updateComplete;
    }
    throw new Error('chapter-list never rendered');
  }

  it('marks topics with a lesson, opens the lesson first, then practice', async () => {
    const el = await fixture<ExamShell>(html`<exam-shell .banks="${APP_BANKS}"></exam-shell>`);
    const cl = await chapterList(el);
    const tile = cl.blocks[0].subsections.find((s: any) => s.id === 'B-001-001');
    expect(tile.hasLesson).toBe(true);
    expect(tile.title).toBe("Who makes Canada's radio rules");
    // Phase 5 is complete: every Canadian Basic topic has a lesson.
    const tiles = cl.blocks.flatMap((b: any) => b.subsections);
    expect(tiles.length).toBe(100);
    expect(tiles.every((s: any) => s.hasLesson)).toBe(true);

    cl.dispatchEvent(new CustomEvent('section-start', { detail: { section: 'B-001-001' } }));
    await el.updateComplete;
    const lesson = el.shadowRoot!.querySelector('lesson-view')!;
    expect(lesson).not.toBeNull();
    await (lesson as any).updateComplete;
    (lesson.shadowRoot!.querySelector('button.start') as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('question-card')).not.toBeNull();
    expect(el.shadowRoot!.querySelector('button.lesson-btn')).not.toBeNull();
  });

  it('a topic without a lesson goes straight to practice', async () => {
    const bank = lessonFreeBank();
    const topic = bank.sections.find(s => lessonFor(s) === null)!;
    expect(topic, 'the US bank has no Guild lessons').toBeDefined();
    const el = await fixture<ExamShell>(html`<exam-shell .banks="${[bank]}"></exam-shell>`);
    const cl = await chapterList(el);
    cl.dispatchEvent(new CustomEvent('section-start', { detail: { section: topic } }));
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('lesson-view')).toBeNull();
    expect(el.shadowRoot!.querySelector('question-card')).not.toBeNull();
  });
});
