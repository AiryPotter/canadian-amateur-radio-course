// Mock-exam options: group paper codes and the optional timer.
//
// Group exams: a short code (e.g. "K7Q2MX") becomes the seed of the paper, so
// everyone in a study group who types the same code sits the same 100
// questions. Codes use letters and digits that are hard to confuse
// (no 0/O, 1/I/L).
//
// Timer: ISED sets no official time limit (RIC-1 s. 7.2: most candidates
// finish within an hour, normally no more than two). The timer is an opt-in
// practice aid with a 2-hour cap; it never changes how a paper is marked.

export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;
export const TIME_LIMIT_MS = 2 * 60 * 60 * 1000;

/** Upper-case, drop anything outside the code alphabet, cap the length. */
export function normalizeCode(input: string): string {
  return input
    .toUpperCase()
    .split('')
    .filter(ch => CODE_ALPHABET.includes(ch))
    .join('')
    .slice(0, CODE_LENGTH);
}

export const isValidCode = (code: string) => normalizeCode(code) === code && code.length === CODE_LENGTH;

/** A fresh random code (rand defaults to Math.random). */
export function randomCode(rand: () => number = Math.random): string {
  let out = '';
  for (let i = 0; i < CODE_LENGTH; i++) out += CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)];
  return out;
}

/** The paper's seed: FNV-1a hash of the code, as a positive 31-bit integer. */
export function codeToSeed(code: string): number {
  let h = 0x811c9dc5;
  for (const ch of code) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) % 2 ** 31;
}

/** Milliseconds left on a timed paper (never below 0), or null if untimed. */
export function remainingMs(startedAt: number, limitMs: number | undefined, now = Date.now()): number | null {
  if (!limitMs) return null;
  return Math.max(0, startedAt + limitMs - now);
}

/** "h:mm:ss" for a duration in milliseconds. */
export function formatClock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${sec}`;
}
