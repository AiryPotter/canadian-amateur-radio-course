import { describe, it, expect } from 'vitest';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BANKS, CA_BASIC, type BankDefinition, type ExamQuestion } from '../exam-banks.js';
import { BASIC_EXAM, BASIC_MODULES, moduleBreakdown, moduleOf } from '../official-structure.js';
import { ExamSession } from '../../components/exam-session.js';
import { verifyData, verifyWatch } from '../../../scripts/verify-data.js';

const basic = BANKS.find(b => b.id === 'ca-basic')!;
const questions = CA_BASIC as unknown as ExamQuestion[];

describe('official Basic exam structure (RIC-3 §5.1)', () => {
  it('the 8 modules hold 100 topics: 25/9/21/6/13/13/8/5', () => {
    expect(BASIC_MODULES.map(m => m.topics)).toEqual([25, 9, 21, 6, 13, 13, 8, 5]);
    expect(BASIC_MODULES.reduce((a, m) => a + m.topics, 0)).toBe(BASIC_EXAM.topics);
    expect(BASIC_EXAM.questions).toBe(100);
    expect(BASIC_EXAM.passPercent).toBe(70);
    expect(BASIC_EXAM.honoursPercent).toBe(80);
    expect(BASIC_EXAM.timeLimitMinutes).toBeNull();
  });

  it('the shipped bank matches it topic for topic', () => {
    expect(questions).toHaveLength(984);
    expect(basic.sections).toHaveLength(100);
    for (const m of BASIC_MODULES) {
      const topics = basic.sections.filter(s => moduleOf(s) === m.code);
      expect(topics, m.code).toHaveLength(m.topics);
    }
    // every topic has at least one question
    for (const s of basic.sections) expect(questions.some(q => q.section === s), s).toBe(true);
  });

  it('the registry carries the official rules for ca-basic', () => {
    expect(basic.oneQuestionPerSection).toBe(true);
    expect(basic.examLength).toBe(BASIC_EXAM.questions);
    expect(basic.passPercent).toBe(BASIC_EXAM.passPercent);
    expect(basic.honoursPercent).toBe(BASIC_EXAM.honoursPercent);
  });
});

describe('mock exam draw: one question from each topic', () => {
  it('every seeded paper has 100 questions, one per topic, in syllabus order', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const paper = ExamSession.sampleQuestions(basic, seed);
      expect(paper).toHaveLength(100);
      expect(paper.map(q => q.section)).toEqual(basic.sections);
      const perModule = BASIC_MODULES.map(m => paper.filter(q => moduleOf(q.section) === m.code).length);
      expect(perModule).toEqual([25, 9, 21, 6, 13, 13, 8, 5]);
    }
  });

  it('papers vary with the seed and repeat with the same seed', () => {
    const ids = (seed: number) => ExamSession.sampleQuestions(basic, seed).map(q => q.id).join();
    expect(ids(7)).toBe(ids(7));
    expect(ids(7)).not.toBe(ids(8));
  });

  it('the rule holds even when topic sizes are very uneven (a future bank revision)', () => {
    const mk = (section: string, n: number): ExamQuestion[] =>
      Array.from({ length: n }, (_, i) => ({
        id: `${section}-${String(i + 1).padStart(3, '0')}`, bank: 'ca-basic', section,
        question: `q${i}`, choices: ['a', 'b', 'c', 'd'], correctIndex: 0, references: [], explanationStatus: 'none',
      }));
    const pool = [...mk('B-001-001', 1), ...mk('B-001-002', 2), ...mk('B-001-003', 30)];
    const def: BankDefinition = { ...basic, examLength: 3, sections: ['B-001-001', 'B-001-002', 'B-001-003'] };
    const paper = ExamSession.sampleQuestions(def, 99, pool);
    expect(paper.map(q => q.section)).toEqual(['B-001-001', 'B-001-002', 'B-001-003']);
    // the proportional rule would have skipped the small topics
    const proportional = ExamSession.sampleQuestions({ ...def, oneQuestionPerSection: false }, 99, pool);
    expect(new Set(proportional.map(q => q.section)).size).toBeLessThan(3);
  });
});

describe('module breakdown of a result', () => {
  it('rolls topics up into the 8 modules in syllabus order', () => {
    const rows = {
      'B-001-001': { right: 1, total: 1 },
      'B-001-002': { right: 0, total: 1 },
      'B-005-004': { right: 1, total: 1 },
    };
    const out = moduleBreakdown(rows);
    expect(out.map(m => m.code)).toEqual(BASIC_MODULES.map(m => m.code));
    expect(out[0]).toMatchObject({ code: 'B-001', title: 'Regulations and Policies', right: 1, total: 2 });
    expect(out[4]).toMatchObject({ code: 'B-005', right: 1, total: 1 });
    expect(out[7]).toMatchObject({ code: 'B-008', right: 0, total: 0 });
  });
});

describe('data provenance (data/manifest.json)', () => {
  it('the shipped data verifies cleanly', () => {
    expect(verifyData('.')).toEqual([]);
  });

  it('a silent edit to the verbatim ISED file is caught', () => {
    const root = mkdtempSync(join(tmpdir(), 'verify-'));
    for (const rel of ['data/manifest.json', 'src/data/banks/ca-basic.json', 'data/raw/ca/basic/amat_basic_quest_delim.txt']) {
      mkdirSync(join(root, rel, '..'), { recursive: true });
      cpSync(rel, join(root, rel));
    }
    const raw = join(root, 'data/raw/ca/basic/amat_basic_quest_delim.txt');
    writeFileSync(raw, readFileSync(raw, 'utf8').replace('Radiocommunication Act', 'Radiocommunications Act'));
    const errors = verifyData(root);
    expect(errors.some(e => e.includes('checksum changed'))).toBe(true);
    expect(errors.some(e => e.includes('differs from a fresh parse'))).toBe(true);
  });
});

describe('watched banks (data/watch.json)', () => {
  it('the local Advanced copy matches the watched checksum', () => {
    expect(verifyWatch('.')).toEqual([]);
  });

  it('an edit to the watched raw file is caught, and a missing watch file fails', () => {
    const root = mkdtempSync(join(tmpdir(), 'watch-'));
    expect(verifyWatch(root)[0]).toContain('missing or unreadable');
    for (const rel of ['data/watch.json', 'data/raw/ca/advanced/amat_adv_quest_delim.txt']) {
      mkdirSync(join(root, rel, '..'), { recursive: true });
      cpSync(rel, join(root, rel));
    }
    expect(verifyWatch(root)).toEqual([]);
    const raw = join(root, 'data/raw/ca/advanced/amat_adv_quest_delim.txt');
    writeFileSync(raw, readFileSync(raw, 'utf8') + 'x');
    expect(verifyWatch(root).some(e => e.includes('checksum'))).toBe(true);
  });
});
