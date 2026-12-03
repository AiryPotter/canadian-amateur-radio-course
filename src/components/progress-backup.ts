import { LitElement, html, css, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { ProgressStore } from '../lib/progress.js';
import { backupFileName, makeBackup, parseBackup, type BackupError } from '../lib/backup.js';
import { t } from '../lib/i18n.js';

/**
 * "Back up or move your progress": save the learner's progress to a JSON file
 * and restore it on any device. Everything happens in the browser; nothing is
 * uploaded. Fires `progress-restored` after a successful restore.
 */
@customElement('progress-backup')
export class ProgressBackup extends LitElement {
  @property({ attribute: false }) store: ProgressStore | null = null;
  @state() private message = '';
  @state() private failed = false;

  static styles = css`
    :host { display: block; margin-top: 28px; }
    section { border-top: 1px solid var(--tl-border, #e5e0d5); padding-top: 16px; }
    h2 { font-size: 17px; margin: 0 0 6px; }
    p { margin: 0 0 10px; font-size: 14px; }
    .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    button, label.file {
      font: inherit; font-size: 14px; padding: 7px 14px; border-radius: 8px; cursor: pointer;
      border: 1px solid var(--tl-border, #e5e0d5);
      background: var(--tl-card-bg, #fff); color: var(--tl-text, #173847);
    }
    button:focus-visible, label.file:focus-within { outline: 3px solid var(--tl-coral, #f58a6a); outline-offset: 2px; }
    input[type='file'] { position: absolute; width: 1px; height: 1px; opacity: 0; }
    .status { margin-top: 8px; }
    .status.bad { background: var(--tl-feedback-bad, #f9ece8); border-left: 4px solid #c74e31; padding: 6px 10px; font-weight: 600; }
  `;

  protected render() {
    return html`
      <section aria-labelledby="backup-h">
        <h2 id="backup-h">${t('backup.title')}</h2>
        <p>${t('backup.body')}</p>
        <div class="row">
          <button class="save" @click="${() => void this.save()}">${t('backup.save')}</button>
          <label class="file">
            ${t('backup.restore')}
            <input type="file" accept="application/json,.json" @change="${(e: Event) => void this.restore(e)}" />
          </label>
        </div>
        ${this.message ? html`<p class="status ${this.failed ? 'bad' : ''}" role="status">${this.message}</p>` : nothing}
      </section>
    `;
  }

  /** Build the backup file's text (exposed for tests). */
  async backupText(now = new Date()): Promise<string> {
    if (!this.store) throw new Error('no store');
    return JSON.stringify(makeBackup(await this.store.exportAll(), now), null, 1);
  }

  private async save(): Promise<void> {
    try {
      const now = new Date();
      const blob = new Blob([await this.backupText(now)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName(now);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.say(t('backup.saved'), false);
    } catch {
      this.say(t('backup.err.save'), true);
    }
  }

  private async restore(e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    await this.restoreText(await file.text());
  }

  /** Validate and import a backup's text (exposed for tests). */
  async restoreText(text: string): Promise<boolean> {
    const res = parseBackup(text);
    if (!res.ok) {
      this.say(t(`backup.err.${res.error}` as `backup.err.${BackupError}`), true);
      return false;
    }
    try {
      await this.store!.importAll(res.bundle);
    } catch {
      this.say(t('backup.err.save'), true);
      return false;
    }
    this.say(t('backup.restored', { n: Object.keys(res.bundle.records).length }), false);
    this.dispatchEvent(new CustomEvent('progress-restored', { bubbles: true, composed: true }));
    return true;
  }

  private say(message: string, failed: boolean): void {
    this.message = message;
    this.failed = failed;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'progress-backup': ProgressBackup;
  }
}
