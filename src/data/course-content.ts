// The Guild's course content (lessons + explanations), compiled from content/
// by scripts/build-content.ts into ./content/ca-basic.json. CC BY 4.0.
//
// The ISED bank stays verbatim: explanations are attached as separate fields
// (explanationHtml, explanationStatus) next to the official question, never
// written into its text, choices or answer.

import compiled from './content/ca-basic.json';
import type { ExamQuestion } from './exam-banks.js';

export type ContentStatus = 'draft' | 'reviewed';

export interface TopicLesson {
  title: string;
  module: string;
  status: ContentStatus;
  lessonHtml: string;
  sources: { label: string; url: string }[];
  file: string;
}

export interface CourseContent {
  licence: string;
  topics: Record<string, TopicLesson>;
  explanations: Record<string, { html: string; status: ContentStatus }>;
}

export const COURSE: CourseContent = compiled as CourseContent;

/** The lesson for an exam topic (e.g. "B-001-001"), or null if not written yet. */
export function lessonFor(topic: string, course: CourseContent = COURSE): TopicLesson | null {
  return course.topics[topic] ?? null;
}

/**
 * Attach explanations to the bank's question objects, in place, so every view
 * (practice, review) that renders a question-card shows them after an answer.
 * Exam mode never shows them. Returns how many questions received one.
 */
export function attachCourseContent(questions: ExamQuestion[], course: CourseContent = COURSE): number {
  let attached = 0;
  for (const q of questions) {
    const e = course.explanations[q.id];
    if (!e) continue;
    q.explanationHtml = e.html;
    q.explanationStatus = e.status;
    attached += 1;
  }
  return attached;
}
