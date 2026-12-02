// Pure logic for the three learning paths (guided, question-first, test-first).
// Components render; this module decides. See docs/ROADMAP.md, Phase 4.

import { BASIC_MODULES, moduleOf } from '../data/official-structure.js';
import { lessonFor } from '../data/course-content.js';
import { subsectionTitle } from '../data/exam-banks.js';
import type { ProgressRecord } from './progress.js';

export type PathId = 'guided' | 'question' | 'test';

/** Settings keys (ProgressStore settings, IndexedDB). */
export const COURSE_COMPLETED_KEY = 'course.completed';
export const STUDY_PLAN_KEY = 'plan.latest';

/** Best available title for an exam topic: our lesson title, else upstream's short title. */
export function topicTitle(topic: string): string {
  return lessonFor(topic)?.title ?? subsectionTitle('ca-basic', topic) ?? topic;
}

export interface ModuleProgress {
  code: string;
  title: string;
  topics: string[];
  done: number;
}

/** Topics grouped by official module, with how many the learner has completed. */
export function courseProgress(sections: string[], completed: ReadonlySet<string>): ModuleProgress[] {
  return BASIC_MODULES.map(m => {
    const topics = sections.filter(s => moduleOf(s) === m.code);
    return { code: m.code, title: m.title, topics, done: topics.filter(t => completed.has(t)).length };
  });
}

/** The first topic, in syllabus order, the learner has not completed (null when all are done). */
export function nextTopic(sections: string[], completed: ReadonlySet<string>): string | null {
  return sections.find(s => !completed.has(s)) ?? null;
}

/** Add a topic to the completed list (returns a new, syllabus-ordered array). */
export function markCompleted(sections: string[], completed: readonly string[], topic: string): string[] {
  const set = new Set([...completed, topic]);
  return sections.filter(s => set.has(s));
}

export interface StudyPlan {
  createdAt: number;
  /** Score of the exam the plan came from. */
  correct: number;
  total: number;
  /** Topics answered wrong or left blank, syllabus order. */
  topics: string[];
  /** Modules under the 70% pass mark on that exam. */
  weakModules: { code: string; title: string; right: number; total: number }[];
}

/**
 * Test-first path: turn one mock exam (one question per topic) into a study
 * plan. Every topic not answered correctly goes on the plan.
 */
export function studyPlanFromExam(
  sections: string[],
  topicResults: Record<string, boolean>,
  createdAt: number,
): StudyPlan {
  const topics = sections.filter(s => topicResults[s] !== true);
  const weakModules = BASIC_MODULES.map(m => {
    const mine = sections.filter(s => moduleOf(s) === m.code);
    const right = mine.filter(s => topicResults[s] === true).length;
    return { code: m.code, title: m.title, right, total: mine.length };
  }).filter(m => m.total > 0 && m.right / m.total < 0.7);
  const correct = sections.filter(s => topicResults[s] === true).length;
  return { createdAt, correct, total: sections.length, topics, weakModules };
}

/**
 * Question-first path: questions the learner has missed at least once and
 * has not yet answered right more often than wrong.
 */
export function missedIdentities(records: ProgressRecord[]): string[] {
  return records
    .filter(r => (r.wrongCount ?? 0) > 0 && (r.wrongCount ?? 0) >= (r.correctCount ?? 0))
    .map(r => r.identity);
}
