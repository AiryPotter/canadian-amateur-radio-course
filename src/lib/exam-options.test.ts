import { describe, it, expect, vi, afterEach } from 'vitest';
import { fixture, html } from '@open-wc/testing';
import '../components/exam-session.js';
import { ExamSession } from '../components/exam-session.js';
import { BANKS } from '../data/exam-banks.js';
import {
  CODE_ALPHABET, CODE_LENGTH, TIME_LIMIT_MS,
  codeToSeed, formatClock, isValidCode, normalizeCode, randomCode, remainingMs,
} from './exam-options.js';

class StubStore {
  sessions: Record<string, unknown> = {};
  attempts: any[] = [];
  async loadExamSession(bank: string) { return (this.sessions[bank] ?? null) as never; }
  async saveExamSession(s: unknown) { this.sessions[(s as any).bank] = s; }
  async clearExamSession(bank: string) { delete this.sessions[bank]; }
  async recordAnswer() {}
  async saveExamAttempt(a: any) { this.attempts.push({ ...a }); }
  async bankAttempts(bank: string) { return this.attempts.filter(a => a.bank === bank); }
}

async function examFor(bankId: string) {
  const store = new StubStore();
  const el: any = await fixture(html`<exam-session .store="${store}" .bankId="${bankId}"></exam-session>`);
  await el.updateComplete;
  await new Promise(r => setTimeout(r, 20));
  await el.updateComplete;
  return { el, store };
}

async function start(el: any) {
  el.shadowRoot.querySelector('.intro button.primary').click();
  await el.updateComplete;
  await new Promise(r => setTimeout(r, 20));
  await el.updateComplete;
}

describe('group exam codes', () => {
  it('normalizes typed codes and rejects confusable characters', () => {
    expect(normalizeCode(' k7q-2mx ')).toBe('K7Q2MX');
    expect(normalizeCode('O0I1L')).toBe(''); // 0/O, 1/I/L are left out on purpose
    expect(isValidCode('K7Q2MX')).toBe(true);
    expect(isValidCode('K7Q2M')).toBe(false);
    const code = randomCode(() => 0.5);
    expect(code).toHaveLength(CODE_LENGTH);
    expect([...code].every(c => CODE_ALPHABET.includes(c))).toBe(true);
  });

  it('the same code always gives the same Canadian Basic paper; different codes differ', () => {
    const bank = BANKS.find(b => b.id === 'ca-basic')!;
    const a = ExamSession.sampleQuestions(bank, codeToSeed('K7Q2MX')).map(q => q.id);
    const b = ExamSession.sampleQuestions(bank, codeToSeed('K7Q2MX')).map(q => q.id);
    const c = ExamSession.sampleQuestions(bank, codeToSeed('R4T9WZ')).map(q => q.id);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(a).toHaveLength(100);
    expect(new Set(a.map(id => id.slice(0, 9))).size).toBe(100); // still one per topic
  });

  it('two learners typing one code on the intro screen sit identical papers', async () => {
    const one = await examFor('ca-basic');
    const two = await examFor('ca-basic');
    for (const { el } of [one, two]) {
      const input = el.shadowRoot.querySelector('.code-field input') as HTMLInputElement;
      input.value = 'k7q2mx';
      input.dispatchEvent(new Event('input'));
      await el.updateComplete;
      await start(el);
    }
    expect(one.el.session.paperCode).toBe('K7Q2MX');
    expect(one.el.session.questionIdentities).toEqual(two.el.session.questionIdentities);
    expect(one.el.shadowRoot.textContent).toContain('Paper K7Q2MX');
  });

  it('a blank code still records a shareable code for the paper', async () => {
    const { el } = await examFor('ca-basic');
    await start(el);
    expect(isValidCode(el.session.paperCode)).toBe(true);
    const again = ExamSession.sampleQuestions(BANKS.find(b => b.id === 'ca-basic')!, codeToSeed(el.session.paperCode));
    expect(el.session.questionIdentities).toHaveLength(again.length);
  });

  it('offers ISED\'s two reference sheets on the Canadian Basic intro', async () => {
    const { el } = await examFor('ca-basic');
    const links = [...el.shadowRoot.querySelectorAll('.refs a')].map((a: any) => a.getAttribute('href'));
    expect(links.some((h: string) => h.endsWith('reference/ised-basic-reference-exam-2025.pdf'))).toBe(true);
    expect(links.some((h: string) => h.endsWith('reference/ised-basic-reference-training-2025.pdf'))).toBe(true);
  });
});

describe('optional timer', () => {
  afterEach(() => vi.useRealTimers());

  it('formats and counts down, never below zero', () => {
    expect(TIME_LIMIT_MS).toBe(2 * 60 * 60 * 1000);
    expect(formatClock(TIME_LIMIT_MS)).toBe('2:00:00');
    expect(formatClock(61_000)).toBe('0:01:01');
    expect(remainingMs(1000, undefined, 5000)).toBeNull();
    expect(remainingMs(0, 10_000, 4_000)).toBe(6_000);
    expect(remainingMs(0, 10_000, 99_000)).toBe(0);
  });

  it('is off by default: an ordinary paper has no limit', async () => {
    const { el } = await examFor('ca-basic');
    await start(el);
    expect(el.session.timeLimitMs).toBeUndefined();
    expect(el.shadowRoot.querySelector('.time-left')).toBeNull();
  });

  it('when chosen, shows time left and submits the paper at 2 hours without asking', async () => {
    const { el, store } = await examFor('ca-basic');
    const box = el.shadowRoot.querySelector('.timer-field input') as HTMLInputElement;
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    await el.updateComplete;
    await start(el);
    expect(el.session.timeLimitMs).toBe(TIME_LIMIT_MS);
    expect(el.shadowRoot.querySelector('.time-left').textContent).toMatch(/left/);
    const confirm = vi.spyOn(window, 'confirm');
    // jump past the limit: the next tick submits
    el.session = { ...el.session, startedAt: Date.now() - TIME_LIMIT_MS - 1000 };
    await el.updateComplete;
    await new Promise(r => setTimeout(r, 1100));
    await el.updateComplete;
    expect(el.submitted).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
    expect(store.attempts).toHaveLength(1);
  });
});
