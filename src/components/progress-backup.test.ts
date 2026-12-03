import { describe, it, expect } from 'vitest';
import { fixture, html } from '@open-wc/testing';
import './progress-backup.js';
import type { ProgressBackup } from './progress-backup.js';
import { ProgressStore } from '../lib/progress.js';

let n = 0;
const fresh = () => new ProgressStore(`backup-test-${Date.now()}-${n++}`);
const mount = async (store: ProgressStore) => {
  const el = await fixture<ProgressBackup>(html`<progress-backup .store="${store}"></progress-backup>`);
  await el.updateComplete;
  return el;
};

describe('progress-backup', () => {
  it('moves progress from one device to another through a backup file', async () => {
    const a = fresh();
    await a.recordAnswer('ca-basic:q1', true, 1000);
    await a.recordAnswer('ca-basic:q2', false, 2000);
    await a.setSetting('course.completed', ['B-001-001']);
    await a.saveExamAttempt({ id: 7, bank: 'ca-basic', submittedAt: 3000, correct: 82, total: 100, percent: 82, passed: true, honours: true });
    const text = await (await mount(a)).backupText(new Date('2026-12-03T00:00:00Z'));

    const b = fresh();
    const el = await mount(b);
    let restored = 0;
    el.addEventListener('progress-restored', () => { restored += 1; });
    expect(await el.restoreText(text)).toBe(true);
    expect(restored).toBe(1);
    expect(await b.exportAll()).toEqual(await a.exportAll());
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('[role="status"]')!.textContent).toContain('2 questions');
  });

  it('refuses a bad file and changes nothing', async () => {
    const b = fresh();
    await b.recordAnswer('ca-basic:keep', true, 1);
    const before = await b.exportAll();
    const el = await mount(b);
    let restored = 0;
    el.addEventListener('progress-restored', () => { restored += 1; });
    expect(await el.restoreText('{"app":"something-else"}')).toBe(false);
    expect(restored).toBe(0);
    expect(await b.exportAll()).toEqual(before);
    await el.updateComplete;
    const status = el.shadowRoot!.querySelector('[role="status"]')!;
    expect(status.classList.contains('bad')).toBe(true);
    expect(status.textContent).toContain('Nothing was changed');
  });

  it('labels the restore control and offers JSON files only', async () => {
    const el = await mount(fresh());
    const input = el.shadowRoot!.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input.closest('label')!.textContent).toContain('Restore from a file');
    expect(input.accept).toContain('.json');
  });
});
