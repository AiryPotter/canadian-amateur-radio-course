import { describe, it, expect } from 'vitest';
import { fixture, html } from '@open-wc/testing';
import './exam-session.js';
import { ExamSession } from './exam-session.js';
import { choiceLetter } from './paper-print.js';
import { BANKS, CA_BASIC, type ExamQuestion } from '../data/exam-banks.js';
import { contentIdentityFromQuestion } from '../lib/ident.js';

class StubStore {
  sessions: Record<string, any> = {};
  async loadExamSession(bank: string) { return (this.sessions[bank] ?? null) as never; }
  async saveExamSession(s: any) { this.sessions[s.bank] = s; }
  async clearExamSession(bank: string) { delete this.sessions[bank]; }
  async recordAnswer() {}
  async saveExamAttempt() {}
  async bankAttempts() { return []; }
}

async function mount(): Promise<{ el: any; store: StubStore }> {
  const store = new StubStore();
  const el: any = await fixture(html`<exam-session .store="${store}" .bankId="${'ca-basic'}"></exam-session>`);
  await el.updateComplete;
  await new Promise(r => setTimeout(r, 20));
  await el.updateComplete;
  return { el, store };
}
const settle = async (el: any) => { await el.updateComplete; await new Promise(r => setTimeout(r, 10)); await el.updateComplete; };

describe('instructor print view (paper + answer key)', () => {
  const bank = BANKS.find(b => b.id === 'ca-basic')!;

  it('the printed paper is exactly the paper a learner gets for the same code', async () => {
    const { el, store } = await mount();
    el.codeInput = 'K7Q2MX';
    await settle(el);
    el.shadowRoot.querySelector('button.print-paper').click();
    await settle(el);
    const pp = el.shadowRoot.querySelector('paper-print');
    await pp.updateComplete;
    const printed = [...pp.shadowRoot.querySelectorAll('ol.paper > li')].map((li: any) => li.dataset.id);
    expect(printed).toHaveLength(100);

    // back, then start the exam with the same code: same questions, same order
    pp.shadowRoot.querySelector('.toolbar button:not(.primary)').click();
    await settle(el);
    expect(el.shadowRoot.querySelector('paper-print')).toBeNull();
    el.shadowRoot.querySelector('button.primary').click();
    await settle(el);
    const byIdentity = new Map((CA_BASIC as unknown as ExamQuestion[]).map(q => [contentIdentityFromQuestion(q), q.id]));
    const taken = store.sessions['ca-basic'].questionIdentities.map((i: string) => byIdentity.get(i));
    expect(taken).toEqual(printed);
    expect(store.sessions['ca-basic'].paperCode).toBe('K7Q2MX');
  });

  it('the answer key gives the correct letter for every question, in paper order', async () => {
    const { el } = await mount();
    el.codeInput = 'ABCD23';
    await settle(el);
    el.shadowRoot.querySelector('button.print-key').click();
    await settle(el);
    const pp = el.shadowRoot.querySelector('paper-print');
    await pp.updateComplete;
    const rows = [...pp.shadowRoot.querySelectorAll('tr[data-id]')] as HTMLElement[];
    const expected = ExamSession.paperFor(bank, 'ABCD23');
    expect(rows.map(r => r.dataset.id)).toEqual(expected.map(q => q.id));
    rows.forEach((r, i) => {
      expect(r.querySelector('strong')!.textContent).toBe(choiceLetter(expected[i]!.correctIndex));
    });
    expect(pp.shadowRoot.textContent).toContain('not an official ISED examination');
    expect(pp.shadowRoot.textContent).toContain('Innovation, Science and Economic Development Canada');
  });

  it('prints ISED text verbatim (question and choices unchanged)', async () => {
    const { el } = await mount();
    el.codeInput = 'ZZZZ22';
    el.printing = 'paper';
    await settle(el);
    const pp = el.shadowRoot.querySelector('paper-print');
    await pp.updateComplete;
    const first = pp.shadowRoot.querySelector('ol.paper > li') as HTMLElement;
    const q = ExamSession.paperFor(bank, 'ZZZZ22')[0]!;
    expect(first.textContent).toContain(q.question);
    const choices = [...first.querySelectorAll('ol.choices > li')].map(li => li.textContent);
    expect(choices).toEqual(q.choices);
  });

  it('makes a fresh valid code when none was typed, so it can be shared', async () => {
    const { el } = await mount();
    el.shadowRoot.querySelector('button.print-paper').click();
    await settle(el);
    expect(el.codeInput).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
    const pp = el.shadowRoot.querySelector('paper-print');
    await pp.updateComplete;
    expect(pp.shadowRoot.querySelector('h2').textContent).toContain(el.codeInput);
  });

  it('choiceLetter maps indices to A–D', () => {
    expect([0, 1, 2, 3].map(choiceLetter).join('')).toBe('ABCD');
  });
});
