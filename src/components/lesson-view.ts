import { LitElement, html, css, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { TopicLesson } from '../data/course-content.js';
import { officialModule } from '../data/official-structure.js';
import { t } from '../lib/i18n.js';

/**
 * One topic's lesson: title, review status, the compiled Markdown (trusted:
 * built from content/ with raw HTML rejected), sources and licence line.
 *
 * Events: 'start-practice' (learner wants the topic's questions), 'back'.
 */
@customElement('lesson-view')
export class LessonView extends LitElement {
  @property({ type: String }) topic = '';
  @property({ attribute: false }) lesson: TopicLesson | null = null;
  @property({ type: Number }) questionCount = 0;

  static styles = css`
    :host {
      display: block;
      font-family: var(--font-body, system-ui, sans-serif);
      color: var(--tl-text, #173847);
    }

    .bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
      font-family: var(--font-mono, monospace);
      font-size: 12px;
      color: var(--tl-text-muted, #255665);
    }

    article {
      background: var(--tl-surface, #fff);
      border: 1px solid var(--tl-border, #e5e0d5);
      border-radius: 12px;
      padding: 22px 24px;
      line-height: 1.6;
      font-size: 15.5px;
    }

    h2 {
      margin: 4px 0 6px;
      font-size: 22px;
      line-height: 1.25;
      color: var(--tl-heading, #173847);
    }

    .module {
      font-family: var(--font-mono, monospace);
      font-size: 12px;
      color: var(--tl-text-muted, #255665);
    }

    .status {
      margin: 12px 0 16px;
      font-size: 13px;
      line-height: 1.45;
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--tl-bar-bg);
    }

    .body table { border-collapse: collapse; margin: 12px 0; font-size: 14px; width: 100%; }
    .body th, .body td { border-bottom: 1px solid var(--tl-border, #e5e0d5); padding: 6px 10px; text-align: left; vertical-align: top; }
    .body blockquote {
      margin: 14px 0;
      padding: 8px 14px;
      border-left: 4px solid var(--tl-teal, #2f5e5b);
      background: var(--tl-feedback-ok, #eaf6ee);
      border-radius: 0 8px 8px 0;
    }
    .body ul { padding-left: 22px; }
    .body a { color: var(--tl-teal, #2f5e5b); }

    .sources { margin-top: 18px; font-size: 13px; }
    .sources h3 { font-size: 13px; margin: 0 0 6px; text-transform: uppercase; letter-spacing: 0.06em; }
    .sources ul { margin: 0; padding-left: 18px; }
    .sources a { color: var(--tl-text-muted, #255665); }

    .licence { margin-top: 12px; font-size: 12px; color: var(--tl-text-muted, #255665); }

    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }

    button {
      border-radius: 8px;
      font-size: 14px;
      cursor: pointer;
      font-family: inherit;
      padding: 10px 18px;
    }
    button.primary { background: var(--tl-teal, #2f5e5b); color: var(--tl-cream, #f4efe5); border: none; }
    button.back { background: none; border: 1px solid var(--tl-border, #e5e0d5); color: var(--tl-text, #173847); padding: 6px 14px; font-size: 13px; }
    button:focus-visible { outline: 3px solid var(--tl-navy, #173847); outline-offset: 2px; }
  `;

  protected render() {
    const l = this.lesson;
    if (!l) return nothing;
    const mod = officialModule(l.module);
    return html`
      <div class="bar">
        <button class="back" @click="${() => this.dispatchEvent(new CustomEvent('back'))}">${t('lesson.back')}</button>
        <span>${this.topic}</span>
      </div>
      <article aria-labelledby="lesson-title">
        <div class="module">${l.module}${mod ? ` · ${mod.title}` : ''} · ${this.topic}</div>
        <h2 id="lesson-title">${l.title}</h2>
        <div class="status" role="note">${l.status === 'draft' ? t('lesson.draftNote') : t('lesson.reviewedNote')}</div>
        <div class="body">${unsafeHTML(l.lessonHtml)}</div>
        <div class="actions">
          <button class="primary start" @click="${() => this.dispatchEvent(new CustomEvent('start-practice'))}">
            ${t('lesson.start', { n: this.questionCount })}
          </button>
        </div>
        <section class="sources" aria-label="${t('lesson.sources')}">
          <h3>${t('lesson.sources')}</h3>
          <ul>${l.sources.map(s => html`<li><a href="${s.url}" target="_blank" rel="noopener">${s.label}</a></li>`)}</ul>
        </section>
        <div class="licence">${t('lesson.licence')}</div>
      </article>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lesson-view': LessonView;
  }
}
