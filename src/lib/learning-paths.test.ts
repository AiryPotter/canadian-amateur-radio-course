import { describe, it, expect } from 'vitest';
import { BANKS } from '../data/exam-banks.js';
import { courseProgress, markCompleted, missedIdentities, nextTopic, studyPlanFromExam, topicTitle } from './learning-paths.js';
import type { ProgressRecord } from './progress.js';

const sections = BANKS.find(b => b.id === 'ca-basic')!.sections;

describe('guided path logic', () => {
  it('groups the 100 topics into the 8 modules', () => {
    const p = courseProgress(sections, new Set(['B-001-001', 'B-008-005']));
    expect(p.map(m => m.topics.length)).toEqual([25, 9, 21, 6, 13, 13, 8, 5]);
    expect(p[0]!.done).toBe(1);
    expect(p[7]!.done).toBe(1);
  });

  it('next topic is the first not completed, in syllabus order', () => {
    expect(nextTopic(sections, new Set())).toBe('B-001-001');
    expect(nextTopic(sections, new Set(['B-001-001', 'B-001-002']))).toBe('B-001-003');
    expect(nextTopic(sections, new Set(sections))).toBeNull();
  });

  it('marking complete keeps syllabus order and no duplicates', () => {
    expect(markCompleted(sections, ['B-002-001'], 'B-001-005')).toEqual(['B-001-005', 'B-002-001']);
    expect(markCompleted(sections, ['B-001-005'], 'B-001-005')).toEqual(['B-001-005']);
  });

  it('topic titles prefer our lesson title', () => {
    expect(topicTitle('B-001-001')).toBe("Who makes Canada's radio rules");
    expect(topicTitle('B-008-005').length).toBeGreaterThan(3);
  });
});

describe('test-first study plan', () => {
  it('lists every topic not answered right, and modules under 70%', () => {
    const results: Record<string, boolean> = Object.fromEntries(sections.map(s => [s, true]));
    for (const s of sections.filter(x => x.startsWith('B-004'))) results[s] = false; // 0/6
    results['B-001-003'] = false;
    delete results['B-007-002']; // left blank
    const plan = studyPlanFromExam(sections, results, 123);
    expect(plan.topics).toEqual(['B-001-003', ...sections.filter(x => x.startsWith('B-004')), 'B-007-002']);
    expect(plan.correct).toBe(100 - 8);
    expect(plan.weakModules.map(m => m.code)).toEqual(['B-004']);
  });
});

describe('question-first: missed questions', () => {
  const rec = (identity: string, correctCount: number, wrongCount: number) =>
    ({ identity, correctCount, wrongCount, attempts: correctCount + wrongCount } as ProgressRecord);
  it('keeps questions missed at least as often as answered right', () => {
    expect(missedIdentities([rec('a', 0, 1), rec('b', 2, 1), rec('c', 1, 1), rec('d', 3, 0)])).toEqual(['a', 'c']);
  });
});
