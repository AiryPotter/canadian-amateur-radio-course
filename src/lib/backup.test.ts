import { describe, it, expect } from 'vitest';
import { BACKUP_MAX_BYTES, backupFileName, makeBackup, parseBackup } from './backup.js';
import type { ExportBundle } from './progress.js';

const bundle: ExportBundle = {
  version: 1,
  records: {
    'ca-basic:abc123': { identity: 'ca-basic:abc123', ease: 2.5, intervalDays: 1, dueAt: 10, attempts: 2, correctCount: 1, wrongCount: 1, lastStudiedAt: 5 },
  },
  examSessions: [{ bank: 'ca-basic', startedAt: 1, savedAt: 2, position: 0, questionIdentities: ['ca-basic:abc123'], answers: [null], paperCode: 'K7Q2MX' }],
  attempts: [{ id: 1, bank: 'ca-basic', submittedAt: 3, correct: 80, total: 100, percent: 80, passed: true, honours: true }],
  settings: { 'course.completed': ['B-001-001'], bank: 'ca-basic' },
};
const text = (o: unknown) => JSON.stringify(o);
const now = new Date('2026-12-03T12:00:00Z');

describe('progress backup files', () => {
  it('round-trips a backup unchanged', () => {
    const res = parseBackup(text(makeBackup(bundle, now)));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.bundle).toEqual(bundle);
      expect(res.exportedAt).toBe('2026-12-03T12:00:00.000Z');
    }
  });

  it('names the file by date', () => {
    expect(backupFileName(now)).toBe('ham-course-progress-2026-12-03.json');
  });

  it('rejects files that are not ours or not JSON', () => {
    expect(parseBackup('not json')).toEqual({ ok: false, error: 'not-json' });
    expect(parseBackup(text({ hello: 1 }))).toEqual({ ok: false, error: 'not-a-backup' });
    expect(parseBackup(text({ ...makeBackup(bundle, now), app: 'other' }))).toEqual({ ok: false, error: 'not-a-backup' });
    expect(parseBackup(' '.repeat(BACKUP_MAX_BYTES + 1))).toEqual({ ok: false, error: 'too-big' });
  });

  it('rejects unknown versions and malformed parts', () => {
    const bad = (patch: Partial<ExportBundle> | Record<string, unknown>) =>
      parseBackup(text(makeBackup({ ...bundle, ...patch } as ExportBundle, now)));
    expect(bad({ version: 2 } as never)).toEqual({ ok: false, error: 'bad-version' });
    expect(bad({ records: [] } as never).ok).toBe(false);
    expect(bad({ records: { 'ca-basic:x': { ...bundle.records['ca-basic:abc123']!, identity: 'ca-basic:x', ease: 'high' } } } as never).ok).toBe(false);
    expect(bad({ records: { 'ca-basic:y': { ...bundle.records['ca-basic:abc123']! } } }).ok).toBe(false); // key ≠ identity
    expect(bad({ examSessions: [{ ...bundle.examSessions[0]!, answers: [] }] }).ok).toBe(false);
    expect(bad({ examSessions: [{ ...bundle.examSessions[0]!, answers: [99] }] }).ok).toBe(false);
    expect(bad({ attempts: [{ ...bundle.attempts[0]!, passed: 'yes' }] } as never).ok).toBe(false);
    expect(bad({ settings: { 'bad key!': 1 } }).ok).toBe(false);
  });
});
