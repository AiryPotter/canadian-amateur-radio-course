import { LitElement, html, css, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { t } from '../lib/i18n.js';
import { lessonFor } from '../data/course-content.js';
import { courseProgress, nextTopic, topicTitle, type StudyPlan } from '../lib/learning-paths.js';

/**
 * Guided path: the 8 official modules and their topics in syllabus order,
 * what is complete, and a "continue" button for the next topic. A study plan
 * from the test-first path is listed on top when one exists.
 *
 * Events: 'open-topic' detail { section }.
 */
@customElement('course-map')
export class CourseMap extends LitElement {
  @property({ attribute: false }) sections: string[] = [];
  @property({ attribute: false }) completed: string[] = [];
  @property({ attribute: false }) plan: StudyPlan | null = null;

  static styles = css`
    :host { display: block; font-family: var(--font-body, system-ui, sans-serif); color: var(--tl-text, #173847); }
    .continue {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      background: var(--tl-surface, #fff); border: 1px solid var(--tl-border, #e5e0d5);
      border-radius: 12px; padding: 14px 18px; margin-bottom: 14px;
    }
    .continue .label { font-size: 13px; color: var(--tl-text-muted, #255665); }
    .continue .what { font-size: 16px; font-weight: 700; }
    button.go, button.topic { font: inherit; cursor: pointer; }
    button.go { background: var(--tl-teal, #2f5e5b); color: var(--tl-cream, #f4efe5); border: none; border-radius: 8px; padding: 10px 18px; font-size: 14px; }
    button:focus-visible { outline: 3px solid var(--tl-navy, #173847); outline-offset: 2px; }
    details { background: var(--tl-surface, #fff); border: 1px solid var(--tl-border, #e5e0d5); border-radius: 12px; margin-bottom: 8px; }
    summary { cursor: pointer; padding: 12px 16px; display: flex; gap: 10px; align-items: baseline; }
    summary .code { font-family: var(--font-mono, monospace); font-size: 12px; color: var(--tl-text-muted, #255665); }
    summary .title { font-weight: 700; flex: 1; }
    summary .count { font-family: var(--font-mono, monospace); font-size: 12px; color: var(--tl-teal, #2f5e5b); }
    ol { list-style: none; margin: 0; padding: 0 10px 10px; }
    button.topic {
      width: 100%; display: flex; gap: 10px; align-items: baseline; text-align: left;
      background: none; border: none; border-top: 1px solid var(--tl-border, #e5e0d5); padding: 9px 6px; color: inherit; font-size: 14px;
    }
    button.topic:hover { background: var(--tl-choice-bg-hover, #f7f3ea); }
    .tid { font-family: var(--font-mono, monospace); font-size: 11.5px; color: var(--tl-text-muted, #255665); flex: 0 0 auto; }
    .ttitle { flex: 1; }
    .mark { flex: 0 0 auto; font-size: 12px; }
    .plan { background: var(--tl-feedback-bad, #f9ece8); border-color: #e2b4a5; }
    .plan h3 { margin: 0; font-size: 15px; }
    .plan p { margin: 4px 0 8px; font-size: 13px; color: var(--tl-text-muted, #255665); }
    .plan-box { border-radius: 12px; padding: 14px 18px; margin-bottom: 14px; border: 1px solid; }
  `;

  private open(section: string) {
    this.dispatchEvent(new CustomEvent('open-topic', { detail: { section } }));
  }

  private topicRow(s: string, done: Set<string>) {
    const hasLesson = lessonFor(s) !== null;
    return html`<li><button class="topic" data-topic="${s}" @click="${() => this.open(s)}">
      <span class="tid">${s}</span>
      <span class="ttitle">${topicTitle(s)}</span>
      ${hasLesson ? html`<span class="mark" title="${t('list.lesson')}">📖</span>` : nothing}
      <span class="mark" aria-label="${done.has(s) ? t('course.doneAria') : t('course.todoAria')}">${done.has(s) ? '✅' : '○'}</span>
    </button></li>`;
  }

  protected render() {
    const done = new Set(this.completed);
    const next = nextTopic(this.sections, done);
    const modules = courseProgress(this.sections, done);
    const total = this.sections.length;
    const planTopics = this.plan?.topics.filter(s => !done.has(s)) ?? [];
    return html`
      <div class="continue" role="status">
        <div>
          <div class="label">${t('course.progress', { d: done.size, n: total })}</div>
          <div class="what">${next ? html`${next} · ${topicTitle(next)}` : t('course.allDone')}</div>
        </div>
        ${next ? html`<button class="go" @click="${() => this.open(next)}">${done.size ? t('course.continue') : t('course.begin')}</button>` : nothing}
      </div>
      ${this.plan ? html`
        <div class="plan plan-box">
          <h3>${t('course.planTitle', { n: planTopics.length })}</h3>
          <p>${t('course.planFrom', { c: this.plan.correct, n: this.plan.total })}</p>
          <ol>${planTopics.map(s => this.topicRow(s, done))}</ol>
        </div>
      ` : nothing}
      ${modules.map((m, i) => html`
        <details ?open="${next ? next.startsWith(m.code) : i === 0}">
          <summary>
            <span class="code">${m.code}</span>
            <span class="title">${m.title}</span>
            <span class="count">${m.done}/${m.topics.length}</span>
          </summary>
          <ol>${m.topics.map(s => this.topicRow(s, done))}</ol>
        </details>
      `)}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap { 'course-map': CourseMap }
}
