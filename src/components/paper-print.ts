import { LitElement, html, css, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { ExamQuestion } from '../data/exam-banks.js';
import { ISED_ATTRIBUTION } from '../data/app-config.js';
import { t } from '../lib/i18n.js';

export type PrintKind = 'paper' | 'key';

/** Letter shown for a choice index (A, B, C, D …), as printed on the paper. */
export const choiceLetter = (i: number): string => String.fromCharCode(65 + i);

/**
 * Instructor print view for a group exam code: the question paper or its
 * answer key, built entirely on the device. The questions and choices are
 * ISED's verbatim text in the app's presented order, so the key's letters
 * match what learners see when they type the same code in the Exam tab.
 * It is a practice paper, never an official ISED examination.
 */
@customElement('paper-print')
export class PaperPrint extends LitElement {
  @property({ type: Array }) questions: ExamQuestion[] = [];
  @property({ type: String }) code = '';
  @property({ type: String }) kind: PrintKind = 'paper';
  @property({ type: String }) bankTitle = '';
  @property({ type: Number }) passPercent = 70;

  static styles = css`
    :host { display: block; color: var(--tl-text, #173847); }
    .toolbar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    button {
      font: inherit; padding: 8px 16px; border-radius: 8px; cursor: pointer;
      border: 1px solid var(--tl-border, #e5e0d5);
      background: var(--tl-card-bg, #fff); color: var(--tl-text, #173847);
    }
    button.primary { background: var(--tl-teal, #2f5e5b); color: #fff; border-color: transparent; font-weight: 600; }
    button:focus-visible { outline: 3px solid var(--tl-coral, #f58a6a); outline-offset: 2px; }
    h2 { margin: 0 0 4px; font-size: 20px; }
    .meta, .notice, .attrib { font-size: 13px; }
    .notice { border-left: 4px solid var(--tl-sage, #97a28a); padding: 6px 10px; margin: 10px 0 16px; }
    ol.paper { padding-left: 2em; }
    ol.paper > li { margin: 0 0 14px; break-inside: avoid; page-break-inside: avoid; }
    ol.choices { list-style: upper-alpha; margin: 6px 0 0; padding-left: 1.6em; }
    .qid { font-size: 11px; color: var(--tl-text-muted, #5d6b66); }
    .name-line { margin: 12px 0; font-size: 14px; }
    table { border-collapse: collapse; font-size: 13px; }
    th, td { border: 1px solid var(--tl-border, #e5e0d5); padding: 3px 8px; text-align: left; }
    .key-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 0 18px; }
    .attrib { margin-top: 18px; color: var(--tl-text-muted, #5d6b66); }
    @media print {
      :host { color: #000; }
      .toolbar { display: none; }
      .qid, .attrib { color: #333; }
    }
  `;

  protected render() {
    const isKey = this.kind === 'key';
    return html`
      <div class="toolbar">
        <button class="primary" @click="${() => window.print()}">${t('print.print')}</button>
        <button @click="${() => this.dispatchEvent(new CustomEvent('close', { bubbles: true, composed: true }))}">${t('print.back')}</button>
      </div>
      <h2>${isKey ? t('print.keyTitle', { c: this.code }) : t('print.paperTitle', { c: this.code })}</h2>
      <div class="meta">${this.bankTitle} · ${t('print.meta', { n: this.questions.length, p: this.passPercent })}</div>
      <p class="notice">${t('print.notOfficial')}</p>
      ${isKey ? this.renderKey() : this.renderPaper()}
      <p class="attrib">
        ${ISED_ATTRIBUTION.workTitle}, ${ISED_ATTRIBUTION.author}. ${ISED_ATTRIBUTION.notAffiliated}
      </p>
    `;
  }

  private renderPaper() {
    return html`
      <div class="name-line">${t('print.nameLine')}</div>
      <ol class="paper">
        ${this.questions.map(q => html`
          <li data-id="${q.id}">
            ${q.question} <span class="qid">(${q.id})</span>
            <ol class="choices">${q.choices.map(c => html`<li>${c}</li>`)}</ol>
          </li>
        `)}
      </ol>
    `;
  }

  private renderKey() {
    const per = 25;
    const cols: ExamQuestion[][] = [];
    for (let i = 0; i < this.questions.length; i += per) cols.push(this.questions.slice(i, i + per));
    return html`
      <div class="key-grid">
        ${cols.map((col, c) => html`
          <table>
            <thead><tr><th scope="col">#</th><th scope="col">${t('print.answer')}</th><th scope="col">${t('print.question')}</th></tr></thead>
            <tbody>
              ${col.map((q, i) => html`
                <tr data-id="${q.id}"><td>${c * per + i + 1}</td><td><strong>${choiceLetter(q.correctIndex)}</strong></td><td>${q.id}</td></tr>
              `)}
            </tbody>
          </table>
        `)}
      </div>
      ${this.questions.length ? nothing : html`<p>—</p>`}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-print': PaperPrint;
  }
}
