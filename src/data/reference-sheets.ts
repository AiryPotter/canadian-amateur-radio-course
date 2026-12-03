// ISED's approved Basic reference sheets (formulas and block diagrams),
// copied unaltered into public/reference/ (see public/reference/README.md).
// Served from the app's base path, so they are cached for offline use.

const base = import.meta.env.BASE_URL ?? '/';

export const REFERENCE_SHEETS = {
  /** Unlabelled: the only reference material allowed during the exam (RIC-1 s. 7.2). */
  exam: { href: `${base}reference/ised-basic-reference-exam-2025.pdf`, sha256: 'e4e6a0ec35d9ccec2732b6c2a950b3ea721f826d44160b54b4e6298e86b93ae9' },
  /** Labelled: a study aid, not permitted in the exam. */
  study: { href: `${base}reference/ised-basic-reference-training-2025.pdf`, sha256: '2e0bf5e30a621852db0bf3c1e3954bbd60f906b19c531d97eab9b35c8f1a831e' },
} as const;
