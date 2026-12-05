import { LitElement, html, css, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { t } from '../lib/i18n.js';
import type { PathId, StudyPlan } from '../lib/learning-paths.js';

/**
 * "Start here": the three ways to study, plus where the learner left off.
 * Events: 'choose-path' detail { path: PathId }.
 */
@customElement('start-here')
export class StartHere extends LitElement {
  /** Topics completed on the guided path, and the total. */
  @property({ type: Number }) completed = 0;
  @property({ type: Number }) totalTopics = 100;
  @property({ type: Number }) lessons = 0;
  @property({ attribute: false }) plan: StudyPlan | null = null;

  static styles = css`
    :host { display: block; font-family: var(--font-body, system-ui, sans-serif); color: var(--tl-text, #173847); }
    h2 { font-size: 22px; margin: 0 0 6px; color: var(--tl-heading, #173847); }
    p.lede { margin: 0 0 18px; color: var(--tl-text-muted, #255665); line-height: 1.5; font-size: 15px; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
    button.card {
      text-align: left; font: inherit; color: inherit; cursor: pointer;
      background: var(--tl-surface, #fff); border: 1px solid var(--tl-border, #e5e0d5);
      border-radius: 12px; padding: 16px 18px; display: flex; flex-direction: column; gap: 6px;
    }
    button.card:hover { border-color: var(--tl-teal, #2f5e5b); }
    button.card:focus-visible { outline: 3px solid var(--tl-teal, #2f5e5b); outline-offset: 2px; }
    .icon { font-size: 24px; }
    .name { font-size: 17px; font-weight: 700; }
    .desc { font-size: 14px; line-height: 1.45; color: var(--tl-text-muted, #255665); }
    .meta { font-family: var(--font-mono, monospace); font-size: 11.5px; color: var(--tl-link, #2f5e5b); margin-top: auto; }
    .exam-first { margin: 0 0 20px; padding: 14px 18px; border-radius: 12px;
      background: var(--tl-surface, #fff); border: 1px solid var(--tl-border, #e5e0d5);
      border-left: 4px solid var(--tl-teal, #2f5e5b); font-size: 14.5px; line-height: 1.5; }
    .exam-first h3, h3.step2 { margin: 0 0 6px; font-size: 16px; }
    .exam-first p { margin: 0 0 8px; }
    button.exam-guide { font: inherit; font-weight: 600; padding: 8px 14px; border-radius: 8px; cursor: pointer;
      border: none; background: var(--tl-teal, #2f5e5b); color: #fff; }
    button.exam-guide:focus-visible { outline: 3px solid var(--tl-coral, #f58a6a); outline-offset: 2px; }
    .facts { margin-top: 18px; font-size: 13.5px; line-height: 1.55; color: var(--tl-text-muted, #255665);
      border-left: 3px solid var(--tl-sage, #97a28a); padding: 4px 0 4px 12px; }
  `;

  private choose(path: PathId) {
    this.dispatchEvent(new CustomEvent('choose-path', { detail: { path } }));
  }

  protected render() {
    const plan = this.plan;
    return html`
      <h2>${t('start.title')}</h2>
      <p class="lede">${t('start.lede')}</p>
      <section class="exam-first" aria-labelledby="step1-h">
        <h3 id="step1-h">${t('start.step1')}</h3>
        <p>${t('start.facts')}</p>
        <p>${t('start.step1Body')}</p>
        <button class="exam-guide" @click="${() => this.dispatchEvent(new CustomEvent('open-guide', { detail: { id: 'book-your-exam' } }))}">${t('start.step1Btn')} →</button>
      </section>
      <h3 class="step2">${t('start.step2')}</h3>
      <div class="cards" role="list">
        <button class="card guided" role="listitem" @click="${() => this.choose('guided')}">
          <span class="icon" aria-hidden="true">🧭</span>
          <span class="name">${t('start.guided')}</span>
          <span class="desc">${t('start.guidedDesc')}</span>
          <span class="meta">${t('start.guidedMeta', { d: this.completed, n: this.totalTopics, l: this.lessons })}</span>
        </button>
        <button class="card question" role="listitem" @click="${() => this.choose('question')}">
          <span class="icon" aria-hidden="true">❓</span>
          <span class="name">${t('start.question')}</span>
          <span class="desc">${t('start.questionDesc')}</span>
          <span class="meta">${t('start.questionMeta')}</span>
        </button>
        <button class="card test" role="listitem" @click="${() => this.choose('test')}">
          <span class="icon" aria-hidden="true">🎯</span>
          <span class="name">${t('start.test')}</span>
          <span class="desc">${t('start.testDesc')}</span>
          <span class="meta">${plan ? t('start.testPlan', { n: plan.topics.length }) : t('start.testMeta')}</span>
        </button>
      </div>
      ${nothing}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap { 'start-here': StartHere }
}
