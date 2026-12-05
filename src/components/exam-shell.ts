import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import logoUrl from '../assets/guild-logo.svg';
import { APP_IDENTITY } from '../data/app-config.js';
import { lessonFor } from '../data/course-content.js';
import {
  BANKS,
  bankBlock,
  bankDisplay,
  CA_ADVANCED,
  CA_BASIC,
  sectionTitle,
  subelementTitle,
  US_EXTRA,
  US_GENERAL,
  US_TECH,
  subsectionTitle,
  type BankDefinition,
  type ExamQuestion,
} from '../data/exam-banks.js';
import { initialThemeMode, cycleThemeMode } from '../lib/theme.js';
import { nextTabIndex } from '../lib/tablist.js';
import { ProgressStore } from '../lib/progress.js';
import { nextSchedule } from '../lib/sm2.js';
import { contentIdentityFromQuestion } from '../lib/ident.js';
import { getLang, isLanguageLocked, onLangChange, setLang, t, type Lang } from '../lib/i18n.js';
import './question-card.js';
import './chapter-list.js';
import './site-footer.js';
import './lesson-view.js';
import './start-here.js';
import './course-map.js';
import './guides-view.js';
import './progress-backup.js';
import { COURSE } from '../data/course-content.js';
import { COURSE_COMPLETED_KEY, STUDY_PLAN_KEY, markCompleted, missedIdentities, nextTopic, studyPlanFromExam, type PathId, type StudyPlan } from '../lib/learning-paths.js';
import './review-session.js';
import './exam-session.js';
import './install-dialog.js';
import './update-toast.js';
import type { SubjectBlock, SubsectionStat } from './chapter-list.js';

type Tab = 'start' | 'course' | 'practice' | 'review' | 'exam' | 'guides';
type Origin = 'practice' | 'course';
type View =
  | { kind: 'practice-pick' }
  | { kind: 'lesson'; section: string; origin?: Origin }
  | { kind: 'practice'; questions: ExamQuestion[]; index: number; section: string; origin?: Origin };

/** EN study view per bank (CA banks carry the FR data separately; EN is keyed). */
const bankData: Partial<Record<BankDefinition['id'], ExamQuestion[]>> = {
  'us-tech': US_TECH,
  'us-general': US_GENERAL,
  'us-extra': US_EXTRA,
  'ca-basic': CA_BASIC as unknown as ExamQuestion[],
  'ca-advanced': CA_ADVANCED as unknown as ExamQuestion[],
};

/**
 * The PWA root: brand bar + bank chooser + Practice / Review / Exam.
 * Review and Exam views arrive in later tasks; Practice runs chapter practice:
 * question card, instant feedback, progress recorded by content identity.
 */
@customElement('exam-shell')
export class ExamShell extends LitElement {
  progress = new ProgressStore();
  /**
   * The banks this shell offers. Defaults to the full upstream registry; the
   * edition entry point (src/main.ts) passes APP_BANKS (Canadian Basic only).
   * With a single bank the chooser is not rendered.
   */
  @property({ attribute: false }) banks: BankDefinition[] = BANKS;
  @state() bank: BankDefinition = BANKS[0]!;
  @state() tab: Tab = 'practice';
  /**
   * Guild edition UI: adds the "Start here" and "Course" tabs (the three
   * learning paths) and opens on "Start here". src/main.ts turns it on;
   * off by default so the upstream behaviour and tests are unchanged.
   */
  @property({ type: Boolean }) edition = false;
  /** Guided-path topics the learner completed (syllabus order). */
  @state() courseCompleted: string[] = [];
  /** Latest test-first study plan. */
  @state() plan: StudyPlan | null = null;
  /** Question-first: identities of questions the learner keeps missing. */
  @state() missed: string[] = [];
  private tabTouched = false;
  private pathsLoadedFrom: ProgressStore | null = null;
  @state() view: View = { kind: 'practice-pick' };
  /** Per-section progress for the chapter list (loaded from the store, async). */
  @state() sectionStats: SubsectionStat[] = [];
  @state() blocks: SubjectBlock[] = [];
  @state() uiLang: Lang = getLang();

  private unsubLang?: () => void;
  /** Set the moment the user picks a bank; a pending restore then no-ops. */
  private bankTouched = false;
  /** The store the last restore attempt used (a replaced store re-triggers it). */
  private restoredFrom: ProgressStore | null = null;

  connectedCallback(): void {
    super.connectedCallback();
    this.unsubLang = onLangChange(() => {
      this.uiLang = getLang();
      // the tile titles localize in refreshSectionStats' block map
      void this.refreshSectionStats();
    });
    // restore the last selection (a sync-free, storage-safe "remember me")
    void this.restoreBank();
  }

  /**
   * The chosen exam outlives the page: stored in the progress store's
   * settings (IndexedDB, same place progress lives). Restores asynchronously
   * after mount; anything missing/stale/inaccessible stays on the default
   * bank without breaking anything, and a manual pick always wins over a
   * restore that resolves late.
   */
  disconnectedCallback(): void {
    this.unsubLang?.();
    this.unsubLang = undefined;
    super.disconnectedCallback();
  }

  /** This bank's display metadata in the current language. */
  private get display(): ReturnType<typeof bankDisplay> {
    return bankDisplay(this.bank, this.uiLang);
  }

  /**
   * The chosen exam outlives the page: stored in the progress store's
   * settings (IndexedDB, same place progress lives). Restores asynchronously
   * after mount; anything missing/stale/inaccessible stays on the default
   * bank without breaking anything, and a manual pick always wins over a
   * restore that resolves late.
   */
  private async restoreBank(): Promise<void> {
    this.restoredFrom = this.progress;
    let stored = '';
    try {
      stored = await this.progress.getSetting<string>('bank', '');
    } catch {
      return; // settings store inaccessible: default bank, untouched
    }
    const pick = this.banks.find(b => b.id === stored);
    if (pick && !this.bankTouched) {
      this.bank = pick;
    }
  }

  protected willUpdate(changed: Map<string, unknown>): void {
    super.willUpdate(changed);
    // the offered banks changed (the edition entry point narrows them): keep
    // the current bank only if it is still offered
    if (changed.has('banks') && this.banks.length && !this.banks.includes(this.bank)) {
      this.bank = this.banks[0]!;
    }
    if (changed.has('edition') && this.edition && !this.tabTouched) {
      this.tab = 'start';
    }
  }

  updated(changed: Map<string, unknown>): void {
    super.updated(changed);
    // a store swapped in after mount (tests, or the shell wiring) re-runs
    // the restore exactly once per store instance
    if (this.progress !== this.restoredFrom) void this.restoreBank();
    if (this.edition && this.progress !== this.pathsLoadedFrom) void this.loadPaths();
    // Real per-section progress: the chapter list must never show fake zeros
    // once the user has studied. Load on every change that can move a record
    // (bank switch, view back to the pick screen) — recordAnswer fires after
    // leaving the pick view, so re-entering it is the refresh point.
    if (
      changed.has('bank') ||
      (changed.has('view') && this.view.kind === 'practice-pick')
    ) {
      void this.refreshSectionStats();
    }
  }

  private async refreshSectionStats(): Promise<void> {
    const bank = this.bank;
    if (!bank) return;
    const questions = bankData[bank.id] ?? [];
    const questionsByIdentity = new Map<string, ExamQuestion[]>();
    for (const question of questions) {
      const identity = contentIdentityFromQuestion(question);
      const matches = questionsByIdentity.get(identity) ?? [];
      matches.push(question);
      questionsByIdentity.set(identity, matches);
    }
    const totals = new Map<string, SubsectionStat>(
      bank.sections.map(id => [id, { id, total: questions.filter(q => q.section === id).length, studied: 0, correct: 0 }]),
    );
    const records = await this.progress.bankRecords(bank.id);
    if (this.bank === bank) this.missed = missedIdentities(records).filter(id => questionsByIdentity.has(id));
    for (const r of records) {
      const matchingQuestions = questionsByIdentity.get(r.identity) ?? [];
      const stat = totals.get(matchingQuestions[0]?.section ?? '');
      if (!stat) continue;
      // Progress is intentionally keyed by content identity. If two official
      // rows contain identical content, their attempts share one record. Count
      // the attempts (capped by the number of matching official rows) so full
      // coverage is still possible without inventing row-specific records.
      // Records written before this logic already have `attempts`; the fallback
      // keeps still-older compatible records visible as one studied question.
      const attempts = Number.isFinite(r.attempts) ? Math.max(0, r.attempts) : 1;
      const studied = Math.min(matchingQuestions.length, attempts);
      stat.studied += studied;
      stat.correct += Math.min(studied, Math.max(0, r.correctCount ?? 0));
    }
    // ignore a stale load (the bank changed while awaiting)
    if (this.bank === bank) {
      this.sectionStats = bank.sections.map(id => totals.get(id)!);
      // two-level view: CA banks group subsections under their subject
      // block; US banks group their syllabus groups under the NCVEC
      // subelement (T1A → T1 "COMMISSION'S RULES").
      const isCa = bank.id.startsWith('ca');
      const blockIdOf = (id: string) => (isCa ? id.slice(0, 5) : id.slice(0, 2));
      const blockTitleOf = (id: string) =>
        isCa
          ? bankBlock(bank.id, blockIdOf(id), this.uiLang) ?? null
          : subelementTitle(bank.id, blockIdOf(id));
      const subTitleOf = (id: string) =>
        isCa ? subsectionTitle(bank.id, id, this.uiLang) ?? undefined : sectionTitle(bank.id, id);
      this.blocks = bank.sections.reduce<SubjectBlock[]>((acc, id) => {
        const blockId = blockIdOf(id);
        const title = blockTitleOf(id) ?? sectionTitle(bank.id, blockId);
        const lesson = lessonFor(id);
        const stat = { ...totals.get(id)!, title: lesson?.title ?? subTitleOf(id), hasLesson: lesson !== null };
        const last = acc[acc.length - 1];
        if (last && last.id === blockId) last.subsections.push(stat);
        else acc.push({ id: blockId, title, subsections: [stat] });
        return acc;
      }, []);
    }
  }

  static styles = css`
    :host {
      display: block;
      min-height: 100vh;
      background: var(--tl-bg, #f4efe5);
      color: var(--tl-text, #173847);
      font-family: var(--font-body, system-ui, sans-serif);
    }

    .brandbar {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 22px;
      background: var(--tl-navy, #173847);
      color: var(--tl-cream, #f4efe5);
      flex-wrap: wrap;
    }

    img.brand-logo {
      width: 44px;
      height: 44px;
      border-radius: 8px;
    }

    .brand-text { margin-right: auto; }

    .brand-name {
      font-size: 18px;
      font-weight: 700;
      line-height: 1.2;
    }

    .brand-sub {
      font-family: var(--font-mono, monospace);
      font-size: 11px;
      opacity: 0.75;
    }

    .mode-btn {
      background: transparent;
      color: var(--tl-cream, #f4efe5);
      border: 1px solid rgba(244, 239, 229, 0.3);
      border-radius: 8px;
      font-size: 15px;
      padding: 6px 10px;
      cursor: pointer;
    }

    .mode-btn:hover { border-color: var(--tl-coral, #f58a6a); color: var(--tl-coral, #f58a6a); }
    .mode-icon { display: block; }
    .mode-btn:focus-visible { outline: 3px solid var(--tl-coral, #f58a6a); outline-offset: 2px; }

    .bank-chooser {
      background: var(--tl-chrome-bg, #255665);
      color: var(--tl-cream, #f4efe5);
      border: 1px solid rgba(244, 239, 229, 0.3);
      border-radius: 8px;
      font-size: 13px;
      padding: 6px 10px;
    }

    .tabs {
      display: flex;
      flex-wrap: wrap; /* WCAG 1.4.10: no sideways scrolling on a 320 px screen */
      gap: 6px;
      padding: 10px 22px;
      background: var(--tl-chrome-bg, #255665);
    }

    @media (max-width: 560px) {
      .tabs { padding: 8px 10px; gap: 4px; }
      button.tab { padding: 8px 11px; border-radius: 8px; }
    }

    button.tab {
      background: rgba(244, 239, 229, 0.08);
      border: 1px solid transparent;
      color: var(--tl-cream, #f4efe5);
      font-size: 14px;
      padding: 8px 18px;
      border-radius: 8px 8px 0 0;
      cursor: pointer;
      white-space: nowrap;
    }

    button.tab:hover { background: rgba(244, 239, 229, 0.16); }
    button.tab:focus-visible { outline: 3px solid var(--tl-coral, #f58a6a); outline-offset: 2px; }
    button.tab[aria-selected='true'] {
      background: var(--tl-choice-bg, #1d4258);
      color: var(--tl-tab-active-fg, #173847);
      font-weight: 600;
      box-shadow: inset 0 -3px 0 var(--tl-tab-active-line, #2f5e5b);
    }

    @media print {
      .brandbar, .tabs { display: none !important; }
      .content { max-width: none; padding: 0; }
    }

    .content {
      max-width: 780px;
      margin: 0 auto;
      padding: 20px 22px 60px;
    }

    button.missed-drill { margin: 0 0 6px; font-weight: 600; }

    .home-head {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 14px;
    }

    .ready {
      display: flex;
      align-items: baseline;
      gap: 10px;
      background: var(--tl-surface, #fff);
      border: 1px solid var(--tl-border, #e5e0d5);
      border-radius: 10px;
      padding: 10px 18px;
      font-family: var(--font-mono, monospace);
    }

    .ready-num {
      font-size: 22px;
      font-weight: 700;
      color: var(--tl-link, #2f5e5b);
    }

    .ready-label {
      font-size: 11px;
      color: var(--tl-text-muted, #6b7280);
    }

    .placeholder {
      color: var(--tl-text-muted, #255665);
      font-size: 14px;
    }

    .session-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      font-family: var(--font-mono, monospace);
      font-size: 12px;
      color: var(--tl-text-muted, #255665);
    }

    button.back {
      background: none;
      border: 1px solid var(--tl-border, #e5e0d5);
      border-radius: 8px;
      padding: 6px 14px;
      font-size: 13px;
      cursor: pointer;
      color: var(--tl-text, #173847);
    }
    button.back:focus-visible { outline: 3px solid var(--tl-teal, #2f5e5b); outline-offset: 2px; }

    .done-note {
      text-align: center;
      padding: 30px 10px;
      font-size: 15px;
      color: var(--tl-text-muted, #255665);
      background: var(--tl-surface, #fff);
      border-radius: 12px;
      border: 1px solid var(--tl-border, #e5e0d5);
    }


    .lang-note {
      font-size: 12.5px;
      line-height: 1.45;
      color: var(--tl-text-muted, #255665);
      border-left: 3px solid var(--tl-sage, #97a28a);
      padding: 4px 0 4px 12px;
      margin: 10px 0 0;
    }
  `;

  /* ------------------------------- render ------------------------------- */

  protected render(): unknown {
    const mode = this.display;
    return html`
      <div class="brandbar">
        <img class="brand-logo" src="${logoUrl}" alt="${APP_IDENTITY.guild}">
        <div class="brand-text">
          <div class="brand-name">${APP_IDENTITY.name}</div>
          <div class="brand-sub">${mode.subtitle}</div>
        </div>
        <button
          class="mode-btn"
          aria-label="${t('a11y.mode')}"
          @click="${function () { document.documentElement.dataset.mode = cycleThemeMode(); }}"
        ><svg class="mode-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg></button>
        <button
          class="mode-btn install-btn"
          aria-label="Install this app — instructions per device"
          @click="${() => this.renderRoot.querySelector('install-dialog')?.show()}"
        >${t('install.button')}</button>
        ${this.banks.length > 1 ? html`<select
          class="bank-chooser"
          aria-label="${t('a11y.bank')}"
          .value="${this.bank.id}"
          @change="${(e: Event) => {
            const pick = this.banks.find(b => b.id === (e.target as HTMLSelectElement).value) ?? this.banks[0]!;
            this.bankTouched = true;
            this.bank = pick;
            this.view = { kind: 'practice-pick' };
            void this.progress.setSetting('bank', pick.id).catch(() => {
              /* a full store can't record the choice: the session still works */
            });
          }}"
        >
          ${this.banks.map(b => html`<option value="${b.id}">${b.titleFr && this.uiLang === 'fr' ? b.titleFr : b.title}</option>`)}
        </select>` : ''}
        ${isLanguageLocked() ? '' : html`<button
          class="mode-btn lang-btn"
          aria-label="Switch between English and French"
          @click="${() => setLang(this.uiLang === 'fr' ? 'en' : 'fr')}"
        >${this.uiLang === 'fr' ? 'EN' : 'FR'}</button>`}
      </div>
      <div class="tabs" role="tablist" aria-label="${t('a11y.modes')}">
        ${this.tabList().map(tab => html`
          <button
            class="tab"
            role="tab"
            id="tab-${tab}"
            data-tab="${tab}"
            aria-selected="${this.tab === tab}"
            aria-controls="panel"
            tabindex="${this.tab === tab ? 0 : -1}"
            @click="${() => this.goTab(tab)}"
            @keydown="${(e: KeyboardEvent) => this.onTabKey(e)}"
          >${t(`tab.${tab}`)}</button>
        `)}
      </div>
      <div class="content" id="panel" role="tabpanel" aria-labelledby="tab-${this.tab}">
        ${this.tab === 'start' ? html`
          <start-here
            .completed="${this.courseCompleted.length}"
            .totalTopics="${this.bank.sections.length}"
            .lessons="${Object.keys(COURSE.topics).length}"
            .plan="${this.plan}"
            @open-guide="${(e: CustomEvent) => this.openGuide(e.detail.id as string)}"
            @choose-path="${(e: CustomEvent) => this.choosePath(e.detail.path as PathId)}"
          ></start-here>
          <progress-backup
            .store="${this.progress}"
            @progress-restored="${() => { void this.loadPaths(); void this.refreshSectionStats(); }}"
          ></progress-backup>
        ` : this.tab === 'guides' ? html`<guides-view .initialId="${this.guideToOpen}"></guides-view>` : this.tab === 'course' ? this.renderStudy('course') : this.tab === 'practice' ? this.renderStudy('practice') : this.tab === 'review' ? html`
          <review-session
            .store="${this.progress}"
            .bank="${this.bank.id}"
            .resolveQuestion="${(identity: string) => this.resolveQuestion(identity)}"
          ></review-session>
        ` : html`
          <exam-session
            .store="${this.progress}"
            .bankId="${this.bank.id}"
            @exam-submitted="${(e: CustomEvent) => void this.savePlan(e.detail.bank as string, e.detail.topicResults as Record<string, boolean>)}"
            @open-topic="${(e: CustomEvent) => this.openTopic(e.detail.section as string, 'course')}"
          ></exam-session>
        `}
      </div>
      <site-footer></site-footer>
      <install-dialog></install-dialog>
      <update-toast></update-toast>
    `;
  }

  private renderStudy(origin: Origin): unknown {
    const v = this.view;
    if (v.kind === 'practice-pick' && origin === 'course') {
      return html`<course-map
        .sections="${this.bank.sections}"
        .completed="${this.courseCompleted}"
        .plan="${this.plan}"
        @open-topic="${(e: CustomEvent) => this.openTopic(e.detail.section as string, 'course')}"
      ></course-map>`;
    }
    if (v.kind === 'practice-pick') {
      // block/section stats load asynchronously from the store — while empty
      // (no data yet) the chapter list renders nothing: never fake zeros.
      const total = this.bank.questionCount;
      const seen = [...this.sectionStats.values()].reduce((a, b) => a + b.studied, 0);
      const readiness = Math.round((seen / total) * 100);
      return html`
        <div class="home-head">
          <div class="ready" role="status">
            <span class="ready-num">${readiness}%</span>
            <span class="ready-label">${t('ready', { s: seen, n: total })}</span>
          </div>
        </div>
        ${this.uiLang === 'fr' && this.bank.id.startsWith('us') ? html`
          <p class="lang-note">${t('us.englishNote')}</p>
        ` : ''}
        ${this.edition && this.missed.length ? html`
          <button class="back missed-drill" @click="${() => this.startMissedDrill()}">${t('missed.drill', { n: this.missed.length })}</button>
        ` : ''}
        <chapter-list
        .blocks="${this.blocks}"
        @section-start="${(e: CustomEvent) => this.openTopic(e.detail.section as string, 'practice')}"
      ></chapter-list>`;
    }
    if (v.kind === 'lesson') {
      return html`
        <lesson-view
          .topic="${v.section}"
          .lesson="${lessonFor(v.section)}"
          .questionCount="${this.sectionQuestions(v.section).length}"
          @back="${() => { this.view = { kind: 'practice-pick' }; }}"
          @start-practice="${() => { this.view = { kind: 'practice', questions: this.sectionQuestions(v.section), index: 0, section: v.section, origin }; }}"
        ></lesson-view>`;
    }
    if (v.index >= v.questions.length) {
      if (origin === 'course') {
        const next = nextTopic(this.bank.sections, new Set(this.courseCompleted));
        return html`<div class="done-note course-done">
          <p>${t('course.topicDone', { s: v.section })}</p>
          ${next ? html`<button class="back next-topic" @click="${() => this.openTopic(next, 'course')}">${t('course.nextTopic', { s: next })}</button>` : html`<p>${t('course.allDone')}</p>`}
          <button class="back" @click="${() => { this.view = { kind: 'practice-pick' }; }}">${t('course.map')}</button>
        </div>`;
      }
      return html`<div class="done-note">${t('section.complete', { s: v.section })}</div>`;
    }
    const q = v.questions[v.index]!;
    return html`
      <div class="session-bar">
        <button class="back" @click="${() => { this.view = { kind: 'practice-pick' }; }}">${t('back.topics')}</button>
        ${lessonFor(v.section) ? html`<button class="back lesson-btn" @click="${() => { this.view = { kind: 'lesson', section: v.section }; }}">${t('lesson.open')}</button>` : ''}
        <span>${v.section} · ${t('exam.questionN', { i: v.index + 1, n: v.questions.length })}</span>
      </div>
      <question-card
        .question="${q}"
        @answered="${(e: CustomEvent) => void this.handleAnswered(q, e.detail.correct)}"
        @next="${() => this.advance(v, origin)}"
      ></question-card>
    `;
  }

  /* --------------------------- learning paths --------------------------- */

  private tabList(): readonly Tab[] {
    return this.edition
      ? (['start', 'course', 'practice', 'review', 'exam', 'guides'] as const)
      : (['practice', 'review', 'exam'] as const);
  }

  /** Arrow keys, Home and End move between tabs (roving tabindex). */
  private onTabKey(e: KeyboardEvent): void {
    const tabs = this.tabList();
    const next = nextTabIndex(e.key, Math.max(0, tabs.indexOf(this.tab)), tabs.length);
    if (next === null) return;
    e.preventDefault();
    const tab = tabs[next]!;
    this.goTab(tab);
    void this.updateComplete.then(() => {
      (this.renderRoot.querySelector(`#tab-${tab}`) as HTMLElement | null)?.focus();
    });
  }

  /** Guide that the Guides tab opens straight away (set from Start here). */
  @state() private guideToOpen: string | null = null;

  private openGuide(id: string): void {
    this.goTab('guides');
    this.guideToOpen = id;
  }

  private goTab(tab: Tab): void {
    this.guideToOpen = null;
    this.tabTouched = true;
    this.tab = tab;
    this.view = { kind: 'practice-pick' };
  }

  private choosePath(path: PathId): void {
    this.goTab(path === 'guided' ? 'course' : path === 'question' ? 'practice' : 'exam');
  }

  /** Open a topic: its lesson first when one exists, else its questions. */
  private openTopic(section: string, origin: Origin): void {
    this.tabTouched = true;
    if (origin === 'course') this.tab = 'course';
    this.view = lessonFor(section)
      ? { kind: 'lesson', section, origin }
      : { kind: 'practice', questions: this.sectionQuestions(section), index: 0, section, origin };
  }

  private advance(v: Extract<View, { kind: 'practice' }>, origin: Origin): void {
    const index = v.index + 1;
    if (origin === 'course' && index >= v.questions.length) void this.completeTopic(v.section);
    this.view = { ...v, index };
  }

  private async completeTopic(section: string): Promise<void> {
    this.courseCompleted = markCompleted(this.bank.sections, this.courseCompleted, section);
    try { await this.progress.setSetting(COURSE_COMPLETED_KEY, this.courseCompleted); } catch { /* full store: session still works */ }
  }

  private async savePlan(bankId: string, topicResults: Record<string, boolean>): Promise<void> {
    if (!this.edition || bankId !== this.bank.id || !this.bank.oneQuestionPerSection) return;
    this.plan = studyPlanFromExam(this.bank.sections, topicResults, Date.now());
    try { await this.progress.setSetting(STUDY_PLAN_KEY, this.plan); } catch { /* full store: plan stays for this session */ }
  }

  private startMissedDrill(): void {
    const byIdentity = new Map((bankData[this.bank.id] ?? []).map(q => [contentIdentityFromQuestion(q), q]));
    const questions = this.missed.map(id => byIdentity.get(id)).filter((q): q is ExamQuestion => !!q);
    if (questions.length) this.view = { kind: 'practice', questions, index: 0, section: t('missed.label'), origin: 'practice' };
  }

  private async loadPaths(): Promise<void> {
    const store = this.progress;
    this.pathsLoadedFrom = store;
    try {
      const [completed, plan] = await Promise.all([
        store.getSetting<string[]>(COURSE_COMPLETED_KEY, []),
        store.getSetting<StudyPlan | null>(STUDY_PLAN_KEY, null),
      ]);
      if (store !== this.progress) return;
      this.courseCompleted = Array.isArray(completed) ? completed.filter(s => this.bank.sections.includes(s)) : [];
      this.plan = plan && Array.isArray(plan.topics) ? plan : null;
    } catch { /* settings inaccessible: start fresh */ }
  }

  /* ------------------------------ practice ------------------------------ */

  private sectionQuestions(section: string): ExamQuestion[] {
    return (bankData[this.bank.id] ?? []).filter(q => q.section === section);
  }

  private async resolveQuestion(identity: string): Promise<ExamQuestion | null> {
    return bankData[this.bank.id]?.find(q => contentIdentityFromQuestion(q) === identity) ?? null;
  }

  private async handleAnswered(q: ExamQuestion, correct: boolean): Promise<void> {
    const now = Date.now();
    const identity = contentIdentityFromQuestion(q);
    const existing = await this.progress.getRecord(identity);
    const sched = nextSchedule(
      existing ?? { ease: 2.5, intervalDays: 0, dueAt: 0, lastStudiedAt: 0 },
      correct ? 4 : 1,
      now,
    );
    await this.progress.recordAnswer(identity, correct, now, sched);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'exam-shell': ExamShell;
  }
}
