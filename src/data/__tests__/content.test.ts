import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CA_BASIC, type ExamQuestion } from '../exam-banks.js';
import { COURSE, attachCourseContent, lessonFor } from '../course-content.js';
import { buildContent, compileGuide, compileTopic, serialize, OUTPUT_PATH } from '../../../scripts/build-content.js';

const bank = CA_BASIC as unknown as ExamQuestion[];
const FILE = 'content/basic/B-001/B-001-001.md';
const LESSON = 'The idea behind this topic, explained in plain language for a beginner. '.repeat(4);
const WHY = 'This is the reason the official answer is the right one, in our own words.';

function topicFile(opts: {
  topic?: string; status?: string; sources?: string; body?: string; ids?: string[]; extra?: string;
} = {}): string {
  const ids = opts.ids ?? ['B-001-001-001', 'B-001-001-002', 'B-001-001-003', 'B-001-001-004'];
  const sources = opts.sources ?? '  - label: Radiocommunication Act\n    url: https://laws-lois.justice.gc.ca/eng/acts/R-2/';
  return `---\ntopic: ${opts.topic ?? 'B-001-001'}\ntitle: Test topic\nstatus: ${opts.status ?? 'draft'}\nsources:\n${sources}\n---\n\n` +
    (opts.body ?? `## Lesson\n\n${LESSON}\n${opts.extra ?? ''}\n## Questions\n\n${ids.map(id => `### ${id}\n${WHY}\n`).join('\n')}`);
}

describe('content compiler rules', () => {
  it('accepts a complete, original topic file', () => {
    const r = compileTopic(FILE, topicFile(), bank);
    expect(r.errors).toEqual([]);
    expect(r.topic?.title).toBe('Test topic');
    expect(Object.keys(r.explanations)).toHaveLength(4);
    expect(r.explanations['B-001-001-001']!.html).toContain('<p>');
  });

  it('requires every question of the topic, once, and nothing else', () => {
    const missing = compileTopic(FILE, topicFile({ ids: ['B-001-001-001', 'B-001-001-002', 'B-001-001-003'] }), bank);
    expect(missing.errors.join()).toContain('missing explanation for B-001-001-004');
    const foreign = compileTopic(FILE, topicFile({ ids: ['B-001-001-001', 'B-001-001-002', 'B-001-001-003', 'B-001-001-004', 'B-001-002-001'] }), bank);
    expect(foreign.errors.join()).toContain('B-001-002-001 is not a question of topic B-001-001');
    const twice = compileTopic(FILE, topicFile({ ids: ['B-001-001-001', 'B-001-001-001', 'B-001-001-002', 'B-001-001-003', 'B-001-001-004'] }), bank);
    expect(twice.errors.join()).toContain('explained twice');
  });

  it('rejects raw HTML', () => {
    const r = compileTopic(FILE, topicFile({ extra: '<script>alert(1)</script>\n' }), bank);
    expect(r.errors.join()).toContain('raw HTML');
  });

  it('does not flag short generic stems as copying', () => {
    const r = compileTopic(FILE, topicFile({ extra: 'The Amateur Radio Operator Certificate is yours for life.\n' }), bank);
    expect(r.errors).toEqual([]);
  });

  it('rejects copied ISED question wording', () => {
    const stem = bank.find(q => q.id === 'B-001-001-001')!.question;
    const r = compileTopic(FILE, topicFile({ extra: `${stem}\n` }), bank);
    expect(r.errors.join()).toContain('copies the official text of question B-001-001-001');
  });

  it('rejects a run of 10 copied words inside our own sentence', () => {
    const words = bank.find(q => q.id === 'B-001-001-001')!.question.replace(/[?:]/g, '').split(/\s+/);
    expect(words.length).toBeGreaterThanOrEqual(10);
    const ten = words.slice(0, 10).join(' ').toLowerCase();
    expect(compileTopic(FILE, topicFile({ extra: `As we saw, ${ten} matters here.\n` }), bank).errors.join())
      .toContain('copies the official text of question B-001-001-001');
    const nine = words.slice(0, 9).join(' ').toLowerCase();
    expect(compileTopic(FILE, topicFile({ extra: `As we saw, ${nine} matters.\n` }), bank).errors).toEqual([]);
  });

  it('compiles a guide and rejects one without a checked date or sources', () => {
    const good = `---\nid: sample\ntitle: Sample\norder: 1\nsummary: A sample guide.\nchecked: 2026-12-03\nsources:\n  - label: ISED\n    url: https://ised-isde.canada.ca/\n---\n\n${'Plain words about the exam. '.repeat(20)}\n`;
    const ok = compileGuide('docs/guides/sample.md', good);
    expect(ok.errors).toEqual([]);
    expect(ok.guide?.checked).toBe('2026-12-03');
    const bad = compileGuide('docs/guides/sample.md', good.replace('checked: 2026-12-03\n', '').replace(/sources:[\s\S]*?---/, '---'));
    expect(bad.errors.join()).toContain('checked');
    expect(bad.errors.join()).toContain('source');
  });

  it('guide links must be full https URLs and open in a new tab', () => {
    const base = `---\nid: sample\ntitle: Sample\norder: 1\nsummary: A sample guide.\nchecked: 2026-12-03\nsources:\n  - label: ISED\n    url: https://ised-isde.canada.ca/\n---\n\n${'Plain words about the exam. '.repeat(20)}\n`;
    const ok = compileGuide('docs/guides/sample.md', base + 'See [ISED](https://ised-isde.canada.ca/site/x).\n');
    expect(ok.errors).toEqual([]);
    expect(ok.guide!.html).toContain('<a href="https://ised-isde.canada.ca/site/x" target="_blank" rel="noopener noreferrer"');
    expect(compileGuide('docs/guides/sample.md', base + 'See [search](http://apc-cap.ic.gc.ca/x).\n').errors.join()).toContain('https');
    expect(compileGuide('docs/guides/sample.md', base + 'See [here](/local).\n').errors.join()).toContain('https');
  });

  it('checks file name, folder, status and sources', () => {
    expect(compileTopic('content/basic/B-001/B-001-002.md', topicFile(), bank).errors.join()).toContain('does not match topic');
    expect(compileTopic('content/basic/B-002/B-001-001.md', topicFile(), bank).errors.join()).toContain('must live in content/basic/B-001/');
    expect(compileTopic(FILE, topicFile({ status: 'final' }), bank).errors.join()).toContain('status must be');
    expect(compileTopic(FILE, topicFile({ sources: '  - label: Somewhere\n    url: http://insecure.example' }), bank).errors.join()).toContain('https');
    expect(compileTopic(FILE, topicFile({ topic: 'B-009-001' }), bank).errors.join()).toContain('not in the ISED Basic bank');
  });

  it('needs a Lesson section followed by a Questions section', () => {
    const r = compileTopic(FILE, topicFile({ body: '## Questions\n\n### B-001-001-001\nx\n' }), bank);
    expect(r.errors.join()).toContain('"## Lesson" followed by "## Questions"');
  });
});

describe('the repository content', () => {
  it('compiles with no errors and the committed JSON is up to date', () => {
    const { content, errors } = buildContent('.');
    expect(errors).toEqual([]);
    expect(readFileSync(OUTPUT_PATH, 'utf8')).toBe(serialize(content));
  });

  it('Phase 6 is complete: all 100 topics and 984 explanations are reviewed', () => {
    const topics = Object.values(COURSE.topics);
    expect(topics).toHaveLength(100);
    expect(topics.every(t => t.status === 'reviewed')).toBe(true);
    const ex = Object.values(COURSE.explanations);
    expect(ex).toHaveLength(984);
    expect(ex.every(e => e.status === 'reviewed')).toBe(true);
  });

  it('the reference lesson B-001-001 explains all 4 of its questions', () => {
    const lesson = lessonFor('B-001-001');
    expect(lesson?.title).toBe("Who makes Canada's radio rules");
    expect(lesson?.status).toBe('reviewed');
    expect(lesson?.sources.length).toBeGreaterThanOrEqual(3);
    const ids = bank.filter(q => q.section === 'B-001-001').map(q => q.id);
    expect(ids).toHaveLength(4);
    for (const id of ids) expect(COURSE.explanations[id], id).toBeTruthy();
  });

  it('attaching content adds explanations beside the verbatim bank, never into it', () => {
    const copy = bank.map(q => ({ ...q, choices: [...q.choices] }));
    const before = copy.map(q => [q.question, ...q.choices, q.correctIndex].join('|'));
    const n = attachCourseContent(copy);
    expect(n).toBe(Object.keys(COURSE.explanations).length);
    const q = copy.find(x => x.id === 'B-001-001-003')!;
    expect(q.explanationHtml).toContain('Innovation, Science and Economic Development Canada');
    expect(q.explanationStatus).toBe('reviewed');
    expect(copy.map(x => [x.question, ...x.choices, x.correctIndex].join('|'))).toEqual(before);
  });
});
