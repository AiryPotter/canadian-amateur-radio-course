import type { ExamAttempt, ExamSession, ExportBundle, ProgressRecord } from './progress.js';

/**
 * Progress backup files: the learner's own study progress as a JSON file
 * they keep, move to another device or share with nobody. Made and read on
 * the device only (no accounts, no servers). A restored file is untrusted
 * input, so parseBackup() checks every field before anything is written.
 */
export const BACKUP_APP = 'canadian-amateur-radio-course';
export const BACKUP_KIND = 'progress-backup';
/** Far above any real backup (984 records ≈ 0.2 MB); refuses runaway files. */
export const BACKUP_MAX_BYTES = 5 * 1024 * 1024;

export interface BackupFile {
  app: typeof BACKUP_APP;
  kind: typeof BACKUP_KIND;
  exportedAt: string;
  bundle: ExportBundle;
}

export type ParseResult = { ok: true; bundle: ExportBundle; exportedAt: string } | { ok: false; error: BackupError };
export type BackupError = 'too-big' | 'not-json' | 'not-a-backup' | 'bad-version' | 'bad-data';

export function makeBackup(bundle: ExportBundle, now: Date): BackupFile {
  return { app: BACKUP_APP, kind: BACKUP_KIND, exportedAt: now.toISOString(), bundle };
}

export function backupFileName(now: Date): string {
  return `ham-course-progress-${now.toISOString().slice(0, 10)}.json`;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const IDENTITY = /^[a-z][a-z0-9-]*:[^\s]{1,200}$/;
const BANK = /^[a-z][a-z0-9-]{0,40}$/;
const SETTING_KEY = /^[A-Za-z][A-Za-z0-9._-]{0,60}$/;

function isRecord(v: unknown): v is ProgressRecord {
  return isObj(v) && typeof v.identity === 'string' && IDENTITY.test(v.identity) &&
    num(v.ease) && num(v.intervalDays) && num(v.dueAt) && num(v.attempts) &&
    num(v.correctCount) && num(v.wrongCount) && num(v.lastStudiedAt);
}

function isSession(v: unknown): v is ExamSession {
  if (!isObj(v) || typeof v.bank !== 'string' || !BANK.test(v.bank)) return false;
  if (!num(v.startedAt) || !num(v.savedAt) || !num(v.position)) return false;
  const ids = v.questionIdentities;
  const answers = v.answers;
  if (!Array.isArray(ids) || !ids.every(i => typeof i === 'string' && IDENTITY.test(i))) return false;
  if (!Array.isArray(answers) || answers.length !== ids.length) return false;
  if (!answers.every(a => a === null || (Number.isInteger(a) && (a as number) >= 0 && (a as number) < 10))) return false;
  if (v.paperCode !== undefined && typeof v.paperCode !== 'string') return false;
  if (v.timeLimitMs !== undefined && !num(v.timeLimitMs)) return false;
  return true;
}

function isAttempt(v: unknown): v is ExamAttempt {
  return isObj(v) && num(v.id) && typeof v.bank === 'string' && BANK.test(v.bank) &&
    num(v.submittedAt) && num(v.correct) && num(v.total) && num(v.percent) &&
    typeof v.passed === 'boolean' && (v.honours === undefined || typeof v.honours === 'boolean');
}

/** Check a backup file's text; returns the bundle only when every part is valid. */
export function parseBackup(text: string): ParseResult {
  if (text.length > BACKUP_MAX_BYTES) return { ok: false, error: 'too-big' };
  let data: unknown;
  try { data = JSON.parse(text); } catch { return { ok: false, error: 'not-json' }; }
  if (!isObj(data) || data.app !== BACKUP_APP || data.kind !== BACKUP_KIND || !isObj(data.bundle)) {
    return { ok: false, error: 'not-a-backup' };
  }
  const b = data.bundle;
  if (b.version !== 1) return { ok: false, error: 'bad-version' };
  if (!isObj(b.records) || !Array.isArray(b.examSessions) || !Array.isArray(b.attempts) || !isObj(b.settings)) {
    return { ok: false, error: 'bad-data' };
  }
  const records: Record<string, ProgressRecord> = {};
  for (const [key, r] of Object.entries(b.records)) {
    if (!isRecord(r) || r.identity !== key) return { ok: false, error: 'bad-data' };
    records[key] = r;
  }
  if (!b.examSessions.every(isSession) || !b.attempts.every(isAttempt)) return { ok: false, error: 'bad-data' };
  const settings: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(b.settings)) {
    if (!SETTING_KEY.test(key)) return { ok: false, error: 'bad-data' };
    settings[key] = value;
  }
  return {
    ok: true,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : '',
    bundle: { version: 1, records, examSessions: b.examSessions, attempts: b.attempts, settings },
  };
}
