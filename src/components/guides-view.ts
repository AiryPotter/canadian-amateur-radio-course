import { LitElement, html, css, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { guideList, type Guide } from '../data/course-content.js';
import { t } from '../lib/i18n.js';

type GuideEntry = Guide & { id: string };

/**
 * Practical guides (booking the exam, field radios, after you pass): a list
 * of cards, then one guide at a time. The HTML is compiled from docs/guides/
 * by scripts/build-content.ts, with raw HTML rejected, so it is trusted.
 */
@customElement('guides-view')
export class GuidesView extends LitElement {
  @property({ attribute: false }) guides: GuideEntry[] = guideList();
  /** Guide to open on first render (e.g. from Start here's Step 1). */
  @property({ attribute: false }) initialId: string | null = null;
  @state() private openId: string | null = null;

  protected willUpdate(changed: Map<string, unknown>): void {
    if (changed.has('initialId') && this.initialId) this.openId = this.initialId;
  }

  static styles = css`
    :host {
      display: block;
      font-family: var(--font-body, system-ui, sans-serif);
      color: var(--tl-text, #173847);
    }
    .intro { margin: 0 0 14px; font-size: 15px; line-height: 1.5; }
    .list { display: grid; gap: 12px; }
    button.card {
      text-align: left;
      background: var(--tl-surface, #fff);
      border: 1px solid var(--tl-border, #e5e0d5);
      border-radius: 12px;
      padding: 16px 18px;
      cursor: pointer;
      font-family: inherit;
      color: inherit;
    }
    button.card strong { display: block; font-size: 17px; margin-bottom: 4px; color: var(--tl-heading, #173847); }
    button.card span { font-size: 14px; line-height: 1.45; color: var(--tl-text-muted, #255665); }
    article {
      background: var(--tl-surface, #fff);
      border: 1px solid var(--tl-border, #e5e0d5);
      border-radius: 12px;
      padding: 22px 24px;
      line-height: 1.6;
      font-size: 15.5px;
    }
    h2 { margin: 4px 0 6px; font-size: 22px; line-height: 1.25; color: var(--tl-heading, #173847); }
    .checked { font-family: var(--font-mono, monospace); font-size: 12px; color: var(--tl-text-muted, #255665); }
    .body table { border-collapse: collapse; margin: 12px 0; font-size: 14px; width: 100%; }
    .body th, .body td { border-bottom: 1px solid var(--tl-border, #e5e0d5); padding: 6px 10px; text-align: left; vertical-align: top; }
    .body ul, .body ol { padding-left: 22px; }
    .body a { color: var(--tl-link, #2f5e5b); }
    .body h2 { font-size: 18px; margin: 20px 0 6px; }
    .sources { margin-top: 18px; font-size: 13px; }
    .sources h3 { font-size: 13px; margin: 0 0 6px; text-transform: uppercase; letter-spacing: 0.06em; }
    .sources ul { margin: 0; padding-left: 18px; }
    .sources a { color: var(--tl-text-muted, #255665); }
    .licence { margin-top: 12px; font-size: 12px; color: var(--tl-text-muted, #255665); }
    button.back {
      background: none;
      border: 1px solid var(--tl-border, #e5e0d5);
      color: var(--tl-text, #173847);
      border-radius: 8px;
      padding: 6px 14px;
      font-size: 13px;
      cursor: pointer;
      font-family: inherit;
      margin-bottom: 12px;
    }
    button:focus-visible { outline: 3px solid var(--tl-navy, #173847); outline-offset: 2px; }
  `;

  /** Open a guide by id (null returns to the list). */
  open(id: string | null): void {
    this.openId = id;
  }

  protected render() {
    const g = this.guides.find(x => x.id === this.openId);
    if (g) return this.renderGuide(g);
    return html`
      <p class="intro">${t('guides.intro')}</p>
      <div class="list">
        ${this.guides.map(x => html`
          <button class="card" data-guide="${x.id}" @click="${() => this.open(x.id)}">
            <strong>${x.title}</strong>
            <span>${x.summary}</span>
          </button>
        `)}
      </div>
    `;
  }

  private renderGuide(g: GuideEntry) {
    return html`
      <button class="back" @click="${() => this.open(null)}">${t('guides.back')}</button>
      <article aria-labelledby="guide-title">
        <h2 id="guide-title">${g.title}</h2>
        <div class="checked">${t('guides.checked', { date: g.checked })}</div>
        <div class="body">${unsafeHTML(g.html)}</div>
        ${g.sources.length ? html`
          <section class="sources" aria-label="${t('lesson.sources')}">
            <h3>${t('lesson.sources')}</h3>
            <ul>${g.sources.map(s => html`<li><a href="${s.url}" target="_blank" rel="noopener">${s.label}</a></li>`)}</ul>
          </section>` : nothing}
        <div class="licence">${t('lesson.licence')}</div>
      </article>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'guides-view': GuidesView;
  }
}
