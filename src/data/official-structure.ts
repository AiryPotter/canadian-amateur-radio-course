// The official structure of the ISED Basic Qualification exam.
//
// Source: RIC-3, Information on the Amateur Radio Service, Issue 5 (March
// 2022), §5.1: the exam has 100 questions, one drawn from each of the 100
// topic areas of the syllabus (§5.1.1–5.1.8). 70% passes; 80% or more earns
// Basic with Honours (an overall score: there is no per-module minimum).
// Cross-checked 2026-12-02 against ISED's data file (984 questions in
// 100 topics). See docs/VERIFIED_FACTS.md.
//
// This module is the single place these numbers live. Tests and
// scripts/verify-data.ts check the shipped bank against it.

export interface OfficialModule {
  /** Module code as used in question IDs, e.g. "B-001". */
  code: string;
  /** Title as printed in the RIC-3 Basic syllabus. */
  title: string;
  /** Topics in the module = questions from this module on every exam. */
  topics: number;
}

export const BASIC_MODULES: readonly OfficialModule[] = [
  { code: 'B-001', title: 'Regulations and Policies', topics: 25 },
  { code: 'B-002', title: 'Operating and Procedures', topics: 9 },
  { code: 'B-003', title: 'Station Assembly, Practice and Safety', topics: 21 },
  { code: 'B-004', title: 'Circuit Components', topics: 6 },
  { code: 'B-005', title: 'Basic Electronics and Theory', topics: 13 },
  { code: 'B-006', title: 'Feedlines and Antenna Systems', topics: 13 },
  { code: 'B-007', title: 'Radio Wave Propagation', topics: 8 },
  { code: 'B-008', title: 'Interference and Suppression', topics: 5 },
];

export const BASIC_EXAM = {
  questions: 100,
  topics: 100,
  passPercent: 70,
  honoursPercent: 80,
  /** No official limit (RIC-3 §5.4: most finish within ~1 h, normally ≤ 2 h). */
  timeLimitMinutes: null,
  bankEffectiveDate: '2025-07-15',
  source: 'RIC-3 Issue 5 (March 2022) §5.1, §5.4',
} as const;

/** "B-001-004-002" or "B-001-004" → "B-001". */
export function moduleOf(idOrSection: string): string {
  return idOrSection.slice(0, 5);
}

export function officialModule(code: string): OfficialModule | undefined {
  return BASIC_MODULES.find(m => m.code === code);
}

export interface ModuleResult {
  code: string;
  title: string;
  right: number;
  total: number;
}

/**
 * Roll per-topic exam results up into the 8 official modules, in syllabus
 * order. Modules with no answered question are still listed (total 0) so a
 * result table always shows the whole exam.
 */
export function moduleBreakdown(
  sectionRows: Record<string, { right: number; total: number }>,
): ModuleResult[] {
  return BASIC_MODULES.map(m => {
    let right = 0;
    let total = 0;
    for (const [section, row] of Object.entries(sectionRows)) {
      if (moduleOf(section) !== m.code) continue;
      right += row.right;
      total += row.total;
    }
    return { code: m.code, title: m.title, right, total };
  });
}
