import { LitElement, html, css, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import {
  BANKS,
  CA_ADVANCED,
  CA_BASIC,
  US_EXTRA,
  US_GENERAL,
  US_TECH,
  type BankDefinition,
  type ExamQuestion,
} from '../data/exam-banks.js';
import type { ProgressStore, ExamSession as StoredSession, ExamAttempt } from '../lib/progress.js';
import { contentIdentityFromQuestion } from '../lib/ident.js';
import { getLang, onLangChange, t, type Lang } from '../lib/i18n.js';
import { inFormControl, onWindowKey } from '../lib/keys.js';
import { moduleBreakdown } from '../data/official-structure.js';
import { topicTitle } from '../lib/learning-paths.js';
import { TIME_LIMIT_MS, codeToSeed, formatClock, isValidCode, normalizeCode, randomCode, remainingMs } from '../lib/exam-options.js';
import { REFERENCE_SHEETS } from '../data/reference-sheets.js';
import './question-card.js';
import './paper-print.js';
import type { PrintKind } from './paper-print.js';

/** Bank questions by id (the shipped v1 banks; parked banks resolve empty). */
const bankQuestions: Partial<Record<BankDefinition['id'], ExamQuestion[]>> = {
  'us-tech': US_TECH,
  'us-general': US_GENERAL,
  'us-extra': US_EXTRA,
  'ca-basic': CA_BASIC as unknown as ExamQuestion[],
  'ca-advanced': CA_ADVANCED as unknown as ExamQuestion[],
};

/** Deterministic mulberry32 RNG for seeded samples. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function identityOf(q: ExamQuestion): string {
  return contentIdentityFromQuestion(q);
}

/**
 * Mock exam: examLength questions drawn section-distributed by a seeded RNG,
 * exam-like presentation (feedback withheld until submission), resumable
 * across reloads (the session persists in the ProgressStore), and the exact
 * jurisdiction verdict: percent vs the bank's passPercent + Honours where
 * the bank defines honoursPercent.
 */
@customElement('exam-session')
export class ExamSession extends LitElement {
  @property({ type: Object }) store: ProgressStore | null = null;
  @property({ type: String }) bankId = '';

  @state() bank: BankDefinition | null = null;
  @state() session: StoredSession | null = null;
  @state() submitted = false;
  @state() started = false;
  @state() attempts: ExamAttempt[] = [];
  @state() private uiLang: Lang = getLang();
  /** Group-exam code typed on the intro screen (optional). */
  @state() codeInput = '';
  /** Instructor print view (paper or answer key) for codeInput, or null. */
  @state() printing: PrintKind | null = null;
  /** Keeps the instructor panel open when returning from the print view. */
  private instructorOpen = false;
  /** Opt-in practice timer (2-hour cap; ISED sets no official limit). */
  @state() timed = false;
  @state() private now = Date.now();
  private ticker: ReturnType<typeof setInterval> | null = null;
  private keyOff: (() => void) | null = null;
  private unsubLang?: () => void;
  private loadRevision = 0;

  static styles = css`
    :host {
      display: block;
      font-family: var(--font-body, system-ui, sans-serif);
      color: var(--tl-text, #173847);
    }

    .intro {
      text-align: center;
      background: var(--tl-surface, #fff);
      border: 1px solid var(--tl-border, #e5e0d5);
      border-radius: 12px;
      padding: 34px 20px;
    }

    .intro h2 { margin: 0 0 10px; font-size: 20px; }
    .intro p { margin: 0 0 22px; color: var(--tl-text-muted, #255665); font-size: 14px; line-height: 1.5; }
    .intro .resume-note { color: var(--tl-coral, #f58a6a); }
    .options { display: grid; gap: 8px; justify-items: center; margin: 0 auto 18px; max-width: 420px; font-size: 14px; }
    .options input[type='text'] {
      margin-left: 8px; width: 7.5em; padding: 6px 8px; font-family: var(--font-mono, monospace);
      font-size: 15px; letter-spacing: 0.12em; text-transform: uppercase;
      border: 1px solid var(--tl-border, #e5e0d5); border-radius: 6px;
    }
    .options .hint { font-size: 12.5px; color: var(--tl-text-muted, #255665); }
    .options input[type='checkbox'] { margin-right: 6px; }
    .refs { margin: 16px 0 0; font-size: 13px; }
    .refs a { color: var(--tl-link, #2f5e5b); }
    .paper-code, .time-left { font-family: var(--font-mono, monospace); }

    button.primary {
      background: var(--tl-teal, #2f5e5b);
      color: var(--tl-cream, #f4efe5);
      border: none;
      border-radius: 8px;
      padding: 12px 30px;
      font-size: 15px;
      cursor: pointer;
      font-family: inherit;
    }
    button.primary:disabled { opacity: 0.45; cursor: not-allowed; }
    button.primary:focus-visible { outline: 3px solid var(--tl-navy, #173847); outline-offset: 2px; }

    .bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
      font-family: var(--font-mono, monospace);
      font-size: 13px;
      color: var(--tl-text-muted, #255665);
    }

    question-card { margin-bottom: 12px; }
    details.instructor { margin-top: 14px; }
    details.instructor summary { cursor: pointer; }
    details.instructor button { margin: 4px 8px 0 0; font: inherit; font-size: 14px; padding: 6px 12px; border-radius: 8px; cursor: pointer; border: 1px solid var(--tl-border, #e5e0d5); background: var(--tl-surface, #fff); color: var(--tl-text, #173847); }
    details.instructor button:focus-visible, details.instructor summary:focus-visible { outline: 3px solid var(--tl-coral, #f58a6a); outline-offset: 2px; }

    .verdict {
      text-align: center;
      background: var(--tl-surface, #fff);
      border: 1px solid var(--tl-border, #e5e0d5);
      border-radius: 12px;
      padding: 30px 20px;
    }

    .verdict .big {
      font-size: 30px;
      font-weight: 800;
      margin-bottom: 4px;
    }
    .verdict .pass { color: #2f8f4e; }
    .verdict .fail { color: #c74e31; }

    .honours {
      margin-top: 10px;
      display: inline-block;
      background: var(--tl-bar-bg);
      color: var(--tl-text, #173847);
      border-radius: 6px;
      padding: 4px 12px;
      font-size: 13px;
      font-weight: 700;
    }

    .unanswered {
      margin-top: 6px;
      color: #c74e31;
      font-size: 13px;
    }

    table.breakdown {
      margin: 18px auto 0;
      border-collapse: collapse;
      font-size: 13px;
    }
    table.breakdown td, table.breakdown th {
      border-bottom: 1px solid var(--tl-border, #e5e0d5);
      padding: 6px 16px;
      text-align: left;
      font-family: var(--font-mono, monospace);
    }
    .plan { text-align: left; margin: 20px auto 0; max-width: 560px; }
    .plan h3 { font-size: 16px; margin: 0 0 4px; }
    .plan-note { font-size: 13px; color: var(--tl-text-muted, #255665); margin: 0 0 8px; }
    .plan ul { list-style: none; padding: 0; margin: 0; max-height: 320px; overflow: auto; }
    button.topic-link { background: none; border: none; border-top: 1px solid var(--tl-border, #e5e0d5); width: 100%; text-align: left; padding: 7px 4px; cursor: pointer; font: inherit; font-size: 14px; color: inherit; }
    button.topic-link:hover { background: var(--tl-choice-bg-hover, #f7f3ea); }
    button.topic-link .code { font-family: var(--font-mono, monospace); font-size: 12px; opacity: 0.75; margin-right: 6px; }
    table.breakdown.modules td:first-child { font-family: var(--font-body, system-ui, sans-serif); }
    table.breakdown .code { font-family: var(--font-mono, monospace); opacity: 0.75; margin-right: 6px; }

    .history {
      margin-top: 16px;
      border: 1px solid var(--tl-border, #e5e0d5);
      border-radius: 12px;
      background: var(--tl-surface, #fff);
      padding: 16px 20px;
    }
    .history h3 {
      margin: 0 0 8px;
      font-size: 14px;
      color: var(--tl-heading, #173847);
    }
    .history ul { list-style: none; margin: 0; padding: 0; }
    .history li {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 0;
      border-bottom: 1px solid var(--tl-border, #e5e0d5);
      font-size: 13px;
    }
    .history li:last-child { border-bottom: none; }
    .when {
      font-family: var(--font-mono, monospace);
      color: var(--tl-text-muted, #255665);
      min-width: 118px;
    }
    .chip {
      font-family: var(--font-mono, monospace);
      font-size: 11px;
      border-radius: 999px;
      padding: 2px 10px;
      background: var(--tl-bar-bg);
      color: var(--tl-text, #173847);
      font-weight: 700;
    }
    .chip.ok { background: var(--tl-feedback-ok, #eaf6ee); color: #1c6b38; }
    .chip.bad { background: var(--tl-feedback-bad, #f9ece8); color: #a33d22; }
    .chip.honours { background: var(--tl-accent, #2f5e5b); color: var(--tl-cream, #f4efe5); }
  `;

  /* ------------------------- static pure logic ------------------------- */

  /**
   * Sample `bank.examLength` questions distributed across `sections`.
   * Banks with `oneQuestionPerSection` (ISED Basic) get exactly one question
   * from every section, as on the real exam; others get proportional quotas.
   * `pool` defaults to the bank's shipped questions (tests may inject one).
   */
  static sampleQuestions(
    bank: BankDefinition,
    seed: number,
    pool: ExamQuestion[] = bankQuestions[bank.id] ?? [],
  ): ExamQuestion[] {
    const questions = pool;
    const bySection = new Map<string, ExamQuestion[]>();
    for (const q of questions) {
      const list = bySection.get(q.section) ?? [];
      list.push(q);
      bySection.set(q.section, list);
    }
    const sections = bank.sections.filter(s => (bySection.get(s) ?? []).length > 0);
    if (sections.length === 0) return [];

    const rand = rng(seed);
    if (bank.oneQuestionPerSection) {
      // the official rule: one question from each section, in syllabus order
      // (same RNG consumption as the quota path, so seeded papers are stable)
      return sections.map(s => {
        const pool = [...(bySection.get(s) ?? [])];
        for (let j = pool.length - 1; j > 0; j--) {
          const k = Math.floor(rand() * (j + 1));
          const tmp = pool[j]!;
          pool[j] = pool[k]!;
          pool[k] = tmp;
        }
        return pool[0]!;
      });
    }
    // proportional quota per section, largest-remainder rounding to hit the total exactly
    const quotas = sections.map(s => {
      const pool = (bySection.get(s) ?? []).length;
      const exact = (bank.examLength * pool) / questions.length;
      return Math.floor(exact);
    });
    let assigned = quotas.reduce((a, b) => a + b, 0);
    const byRemainder = sections
      .map((s, i) => ({ i, rem: (bank.examLength * (bySection.get(s) ?? []).length) / questions.length - (quotas[i] ?? 0) }))
      .sort((a, b) => b.rem - a.rem);
    let r = 0;
    while (assigned < bank.examLength && byRemainder.length) {
      const target = byRemainder[r % byRemainder.length]!.i;
      quotas[target] = (quotas[target] ?? 0) + 1;
      assigned += 1;
      r += 1;
    }

    const pick: ExamQuestion[] = [];
    sections.forEach((s, i) => {
      const pool = [...(bySection.get(s) ?? [])];
      // Fisher-Yates within the section, then take the quota
      for (let j = pool.length - 1; j > 0; j--) {
        const k = Math.floor(rand() * (j + 1));
        const tmp = pool[j]!;
        pool[j] = pool[k]!;
        pool[k] = tmp;
      }
      pick.push(...pool.slice(0, quotas[i]));
    });
    // interleave across sections: round-robin so consecutive questions differ
    const buckets = sections.map(s => pick.filter(q => q.section === s));
    const out: ExamQuestion[] = [];
    while (out.length < bank.examLength) {
      for (const b of buckets) {
        if (b.length) out.push(b.shift()!);
        if (out.length >= bank.examLength) break;
      }
      if (!buckets.some(b => b.length)) break;
    }
    return out.slice(0, bank.examLength);
  }

  /** Exact verdict math: percent (0-100, floor-truncated like real exams count) + bars. */
  static verdict(bank: BankDefinition, correct: number, total: number): {
    passed: boolean; honours: boolean; percent: number;
  } {
    const percent = total > 0 ? Math.floor((correct / total) * 100) : 0;
    return {
      percent,
      passed: percent >= bank.passPercent,
      honours: bank.honoursPercent !== undefined && percent >= bank.honoursPercent,
    };
  }

  static elapsed(from: number): string {
    const s = Math.max(0, Math.floor((Date.now() - from) / 1000));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  /* ------------------------------ component ------------------------------ */

  private identityOf = identityOf;

  private get bankDisplay(): { title: string } {
    const b = this.bank!;
    return this.uiLang === 'fr' ? { title: b.titleFr ?? b.title } : { title: b.title };
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.unsubLang = onLangChange(() => { this.uiLang = getLang(); });
    // while this exam runs, the arrow keys step through the paper
    this.keyOff = onWindowKey((ke) => {
      if (inFormControl(ke) || !this.started || this.submitted || !this.session) return;
      if (ke.key === 'ArrowLeft') { void this.moveTo(this.session.position - 1); }
      else if (ke.key === 'ArrowRight') { void this.moveTo(this.session.position + 1); }
    });
  }

  disconnectedCallback(): void {
    this.stopTicker();
    this.keyOff?.();
    this.keyOff = null;
    super.disconnectedCallback();
  }

  private stopTicker(): void {
    if (this.ticker) clearInterval(this.ticker);
    this.ticker = null;
  }

  /** Run a 1-second clock only while a timed paper is open; submit at zero. */
  private syncTicker(): void {
    const s = this.session;
    const live = this.started && !this.submitted && !!s?.timeLimitMs;
    if (!live) { this.stopTicker(); return; }
    if (this.ticker) return;
    this.ticker = setInterval(() => {
      this.now = Date.now();
      const cur = this.session;
      if (cur && remainingMs(cur.startedAt, cur.timeLimitMs, this.now) === 0 && !this.submitted) {
        this.stopTicker();
        void this.submit(true);
      }
    }, 1000);
  }

  updated(changed: Map<string, unknown>): void {
    super.updated(changed);
    this.syncTicker();
    if (changed.has('bankId') || changed.has('store')) {
      const bank = BANKS.find(b => b.id === this.bankId) ?? null;
      const store = this.store;
      const revision = ++this.loadRevision;
      // The rendered paper belongs to the bank context. Clear the presentation
      // immediately before asynchronously loading that bank's saved paper;
      // the previous bank's session remains safely persisted in its own row.
      this.bank = bank;
      this.session = null;
      this.started = false;
      this.submitted = false;
      this.attempts = [];
      if (bank && store) void this.loadBankContext(bank, store, revision);
    }
  }

  private async loadBankContext(
    bank: BankDefinition,
    store: ProgressStore,
    revision: number,
  ): Promise<void> {
    const [saved, attempts] = await Promise.all([
      store.loadExamSession(bank.id),
      store.bankAttempts(bank.id),
    ]);
    if (
      revision !== this.loadRevision ||
      this.bank !== bank ||
      this.store !== store ||
      this.bankId !== bank.id
    ) return;
    this.attempts = attempts;
    if (saved?.bank === bank.id) {
      this.session = saved;
      this.started = true;
    }
  }

  private async refreshAttempts(): Promise<void> {
    const bank = this.bank;
    if (!bank || !this.store) return;
    const list = await this.store.bankAttempts(bank.id);
    if (this.bank === bank) this.attempts = list;
  }

  private questions(): ExamQuestion[] {
    return (this.bank && bankQuestions[this.bank.id]) ?? [];
  }

  private currentQuestion(): ExamQuestion | null {
    const s = this.session;
    if (!s) return null;
    const identity = s.questionIdentities[s.position];
    if (!identity) return null;
    return this.questions().find(q => identityOf(q) === identity) ?? null;
  }

  private async startExam(): Promise<void> {
    const bank = this.bank;
    if (!bank || !this.store) return;
    // A click can race the initial saved-session lookup. Once the learner has
    // explicitly started a paper, that older lookup must not replace it.
    this.loadRevision += 1;
    const code = isValidCode(this.codeInput) ? this.codeInput : randomCode();
    const sample = ExamSession.sampleQuestions(bank, codeToSeed(code));
    const session: StoredSession = {
      bank: bank.id,
      startedAt: Date.now(),
      savedAt: Date.now(),
      position: 0,
      questionIdentities: sample.map(identityOf),
      answers: new Array(sample.length).fill(null),
      paperCode: code,
      ...(this.timed ? { timeLimitMs: TIME_LIMIT_MS } : {}),
    };
    this.session = session;
    this.started = true;
    this.submitted = false;
    await this.store.saveExamSession(session);
  }

  /** Record the answer for the CURRENT question and advance (resume-safe). */
  private async answer(choiceIndex: number): Promise<void> {
    const s = this.session;
    if (!s || this.submitted) return;
    if (s.answers[s.position] !== null) return; // already answered (prevents overwrites)
    const answers = [...s.answers];
    answers[s.position] = choiceIndex;
    const next: StoredSession = {
      ...s,
      answers,
      position: Math.min(s.position + 1, s.questionIdentities.length - 1),
      savedAt: Date.now(),
    };
    this.session = next;
    await this.store?.saveExamSession(next);
  }

  private async moveTo(nextIndex: number): Promise<void> {
    const s = this.session;
    if (!s) return;
    this.session = { ...s, position: Math.max(0, Math.min(s.questionIdentities.length - 1, nextIndex)), savedAt: Date.now() };
    await this.store?.saveExamSession(this.session);
  }

  /** Submit the paper. `timeUp` skips the unfinished-paper prompt. */
  private async submit(timeUp = false): Promise<void> {
    const s = this.session;
    if (!s || this.submitted) return;
    // Real-exam discipline: an unfinished paper submits with a warning, and
    // anything unanswered grades as incorrect.
    const unanswered = s.answers.filter(a => a === null).length;
    if (unanswered > 0 && !timeUp) {
      const proceed = window.confirm(t('exam.confirmSubmit', { n: unanswered }));
      if (!proceed) return;
    }
    // archive the verdict before the session is cleared
    const tl = this.tally();
    await this.store?.saveExamAttempt({
      id: tl.startedAt,
      bank: s.bank,
      submittedAt: Date.now(),
      correct: tl.right,
      total: tl.total,
      percent: tl.v.percent,
      passed: tl.v.passed,
      honours: tl.v.honours || undefined,
    });
    await this.store?.clearExamSession(s.bank);
    this.submitted = true;
    // test-first path: the host turns per-topic results into a study plan
    this.dispatchEvent(new CustomEvent('exam-submitted', {
      detail: { bank: s.bank, topicResults: this.topicResults() },
      bubbles: true, composed: true,
    }));
    void this.refreshAttempts();
  }

  /** Per topic: answered correctly (true) or not (false, incl. unanswered). */
  topicResults(): Record<string, boolean> {
    const s = this.session;
    if (!s) return {};
    const out: Record<string, boolean> = {};
    s.questionIdentities.forEach((identity, idx) => {
      const q = this.questions().find(bq => identityOf(bq) === identity);
      if (!q) return;
      const ok = s.answers[idx] !== null && s.answers[idx] === q.correctIndex;
      out[q.section] = (out[q.section] ?? true) && ok;
    });
    return out;
  }

  /** Count the paper like a real examiner: unanswered grades incorrect. */
  private tally(): {
    startedAt: number; right: number; total: number; unanswered: number;
    sectionRows: Record<string, { right: number; total: number }>;
    v: ReturnType<typeof ExamSession.verdict>;
  } {
    const s = this.session!;
    const bank = this.bank!;
    const total = s.questionIdentities.length;
    const sectionRows: Record<string, { right: number; total: number }> = {};
    let right = 0;
    let unanswered = 0;
    s.answers.forEach((a, idx) => {
      const identity = s.questionIdentities[idx]!;
      const q = this.questions().find(bq => identityOf(bq) === identity);
      if (a === null) {
        // unanswered = not counted as correct — but it already sits in `total`
        unanswered += 1;
        return;
      }
      if (!q) return; // the question left the bank; it still counts as attempted-incorrect in `total`
      const isRight = a === q.correctIndex;
      if (isRight) right += 1;
      const row = (sectionRows[q.section] ??= { right: 0, total: 0 });
      row.total += 1;
      if (isRight) row.right += 1;
    });
    return { startedAt: s.startedAt, right, total, unanswered, sectionRows, v: ExamSession.verdict(bank, right, total) };
  }

  private async abandon(): Promise<void> {
    await this.store?.clearExamSession(this.bank?.id ?? '');
    this.started = false;
    this.session = null;
    this.submitted = false;
    void this.refreshAttempts();
  }

  protected render() {
    if (!this.bank) return nothing;
    if (this.submitted && this.session) return this.renderVerdict();
    if (!this.started && this.printing) return this.renderPrint(this.printing);
    if (!this.started) {
      const honours = this.bank.honoursPercent ?? null;
      return html`
        <div class="intro">
          <h2>${t('exam.title', { b: this.bankDisplay.title })}</h2>
          <p>
            ${t('exam.introBody', { n: this.bank.examLength })}
            ${t('exam.introVerdict', { p: this.bank.passPercent })}${honours !== null ? t('exam.andHonours', { p: honours }) : ''}.
            ${t('exam.introResume')}
          </p>
          <div class="options">
            <label class="code-field">
              ${t('exam.groupCode')}
              <input
                type="text"
                inputmode="text"
                autocomplete="off"
                maxlength="6"
                placeholder="K7Q2MX"
                .value="${this.codeInput}"
                @input="${(e: Event) => { this.codeInput = normalizeCode((e.target as HTMLInputElement).value); }}"
              />
            </label>
            <div class="hint">${t('exam.groupCodeHint')}</div>
            <label class="timer-field">
              <input type="checkbox" .checked="${this.timed}" @change="${(e: Event) => { this.timed = (e.target as HTMLInputElement).checked; }}" />
              ${t('exam.timerOpt')}
            </label>
          </div>
          <button class="primary" @click="${() => void this.startExam()}">${t('exam.start')}</button>
          <details class="instructor" ?open="${this.instructorOpen}" @toggle="${(e: Event) => { this.instructorOpen = (e.target as HTMLDetailsElement).open; }}">
            <summary>${t('exam.instructor')}</summary>
            <p class="hint">${t('exam.instructorHint')}</p>
            <button class="print-paper" @click="${() => this.openPrint('paper')}">${t('exam.printPaper')}</button>
            <button class="print-key" @click="${() => this.openPrint('key')}">${t('exam.printKey')}</button>
          </details>
          ${this.bank.id === 'ca-basic' ? html`
            <p class="refs">
              ${t('exam.refsLead')}
              <a href="${REFERENCE_SHEETS.exam.href}" target="_blank" rel="noopener">${t('exam.refsExam')}</a> ·
              <a href="${REFERENCE_SHEETS.study.href}" target="_blank" rel="noopener">${t('exam.refsStudy')}</a>
            </p>` : nothing}
        </div>
        ${this.attempts.length ? html`
          <div class="history">
            <h3>${t('exam.prevAttempts')}</h3>
            <ul>
              ${this.attempts.map(a => html`
                <li>
                  <span class="when">${new Date(a.submittedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                  <span class="chip ${a.passed ? 'ok' : 'bad'}">${a.percent}% ${a.passed ? 'PASS' : 'FAIL'}</span>
                  ${a.honours ? html`<span class="chip honours">HONOURS</span>` : nothing}
                </li>
              `)}
            </ul>
          </div>
        ` : nothing}
      `;
    }
    return this.renderRunning();
  }

  /** Questions for a code: exactly what startExam() stores for that code. */
  static paperFor(bank: BankDefinition, code: string): ExamQuestion[] {
    return ExamSession.sampleQuestions(bank, codeToSeed(code));
  }

  private openPrint(kind: PrintKind): void {
    if (!isValidCode(this.codeInput)) this.codeInput = randomCode();
    this.instructorOpen = true;
    this.printing = kind;
  }

  private renderPrint(kind: PrintKind) {
    const bank = this.bank!;
    return html`<paper-print
      .questions="${ExamSession.paperFor(bank, this.codeInput)}"
      .code="${this.codeInput}"
      .kind="${kind}"
      .bankTitle="${this.bankDisplay.title}"
      .passPercent="${bank.passPercent}"
      @close="${() => { this.printing = null; }}"
    ></paper-print>`;
  }

  private renderRunning() {
    const s = this.session!;
    const answeredCount = s.answers.filter(a => a !== null).length;
    const q = this.currentQuestion();
    return html`
      <div class="bar">
        <span>${t('exam.questionN', { i: s.position + 1, n: s.questionIdentities.length })}</span>
        <span>${t('exam.answeredOf', { a: answeredCount, t: ExamSession.elapsed(s.startedAt) })}</span>
        ${s.paperCode ? html`<span class="paper-code">${t('exam.paperCode', { c: s.paperCode })}</span>` : nothing}
        ${s.timeLimitMs ? html`<span class="time-left" role="timer">${t('exam.timeLeft', { t: formatClock(remainingMs(s.startedAt, s.timeLimitMs, this.now) ?? 0) })}</span>` : nothing}
        <button class="primary" @click="${() => void this.submit()}">${t('exam.submit')}</button>
      </div>
      ${q ? html`
        <question-card
          .question="${q}"
          .examMode="${true}"
          .selectedIndex="${s.answers[s.position] ?? null}"
          @answered="${(e: CustomEvent) => void this.answer(e.detail.choiceIndex as number)}"
        ></question-card>
        <div class="bar">
          <button class="primary" ?disabled="${s.position === 0}" @click="${() => void this.moveTo(s.position - 1)}">${t('exam.previous')}</button>
          <button class="primary" @click="${() => void this.abandon()}">${t('exam.abandon')}</button>
        </div>
      ` : html`<div class="bar">${t('exam.goneShort')} <button class="primary" @click="${() => void this.abandon()}">${t('exam.abandon')}</button></div>`}
    `;
  }

  /** Test-first: the topics to study next, each a link into the course. */
  private renderMissedTopics() {
    const results = this.topicResults();
    const missed = this.bank!.sections.filter(sec => results[sec] !== true);
    if (!missed.length) return html`<p class="plan-note">${t('plan.none')}</p>`;
    return html`
      <div class="plan">
        <h3>${t('plan.title', { n: missed.length })}</h3>
        <p class="plan-note">${t('plan.saved')}</p>
        <ul>
          ${missed.map(sec => html`<li><button class="topic-link" data-topic="${sec}" @click="${() => this.dispatchEvent(new CustomEvent('open-topic', { detail: { section: sec }, bubbles: true, composed: true }))}">
            <span class="code">${sec}</span> ${topicTitle(sec)}
          </button></li>`)}
        </ul>
      </div>
    `;
  }

  private renderVerdict() {
    const bank = this.bank!;
    const tl = this.tally();
    const { sectionRows, right, total, unanswered, v } = tl;
    return html`
      <div class="verdict" role="status">
        <div class="big ${v.passed ? 'pass' : 'fail'}">${Math.round(v.percent)}% — ${v.passed ? t('exam.passWord') : t('exam.failWord')}</div>
        ${this.session?.paperCode ? html`<div class="paper-code">${t('exam.paperCode', { c: this.session.paperCode })}</div>` : nothing}
        <div>${t('exam.theBar', { c: right, n: total, p: bank.passPercent, h: bank.honoursPercent ? t('exam.honoursSuffix', { p: bank.honoursPercent }) : '' })}</div>
        ${unanswered > 0 ? html`<div class="unanswered">${t('exam.unansweredLine', { n: unanswered })}</div>` : nothing}
        ${v.honours ? html`<div class="honours">${t('exam.honoursBadge', { p: Math.round(v.percent), h: bank.honoursPercent ?? 0 })}</div>` : nothing}
        ${bank.oneQuestionPerSection ? html`
          <table class="breakdown modules">
            <tr><th>${t('exam.moduleH')}</th><th>${t('exam.correctH')}</th><th>${t('exam.ofH')}</th></tr>
            ${moduleBreakdown(sectionRows).map(m => html`
              <tr><td><span class="code">${m.code}</span> ${m.title}</td><td>${m.right}</td><td>${m.total}</td></tr>
            `)}
          </table>
        ` : html`
          <table class="breakdown">
            <tr><th>${t('exam.sectionH')}</th><th>${t('exam.correctH')}</th><th>${t('exam.ofH')}</th></tr>
            ${Object.entries(sectionRows).map(([section, r]) => html`
              <tr><td>${section}</td><td>${r.right}</td><td>${r.total}</td></tr>
            `)}
          </table>
        `}
        ${bank.oneQuestionPerSection ? this.renderMissedTopics() : nothing}
        <p><button class="primary" @click="${() => void this.abandon()}">${t('exam.done')}</button></p>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'exam-session': ExamSession;
  }
}
