// Course content compiler: content/basic/**/B-00X-0YY.md → src/data/content/ca-basic.json
//
//   npm run content          compile and write
//   npm run content:check    fail if the committed JSON is stale or any file is invalid (CI)
//
// One Markdown file per exam topic (see docs/CONTENT_GUIDE.md):
//
//   ---
//   topic: B-001-001
//   title: Who makes Canada's radio rules
//   status: draft            # draft | reviewed
//   sources:
//     - label: Radiocommunication Act, s. 6(1)
//       url: https://laws-lois.justice.gc.ca/...
//   ---
//   ## Lesson
//   ...Markdown...
//   ## Questions
//   ### B-001-001-001
//   ...why the official answer is right...
//
// Rules enforced here (errors fail the build):
//  - file name, folder, `topic` and the bank's topic list agree;
//  - every question of the topic has exactly one explanation, and no other IDs;
//  - no raw HTML (the app renders compiled Markdown only);
//  - no ISED question text copied into our words (the bank is reproduced
//    verbatim elsewhere; our content must stay separate and original);
//  - title, status and at least one https source are present.
//
// Practical guides (docs/guides/*.md) compile into the same JSON: front matter
// id/title/order/summary/checked/sources, Markdown body, no raw HTML.

import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { Marked } from 'marked';
import { parse as parseYaml } from 'yaml';
import { buildStudyPack, STUDY_DIR } from './study-pack.js';

export const CONTENT_DIR = 'content/basic';
export const OUTPUT_PATH = 'src/data/content/ca-basic.json';
const BANK_PATH = 'src/data/banks/ca-basic.json';

export type ContentStatus = 'draft' | 'reviewed';

export interface Source { label: string; url: string }

export interface TopicContent {
  title: string;
  module: string;
  status: ContentStatus;
  lessonHtml: string;
  sources: Source[];
  file: string;
}

export interface GuideContent {
  title: string;
  order: number;
  summary: string;
  checked: string;
  html: string;
  sources: Source[];
  file: string;
}

export interface CourseContent {
  licence: string;
  topics: Record<string, TopicContent>;
  guides: Record<string, GuideContent>;
  explanations: Record<string, { html: string; status: ContentStatus }>;
}

interface BankQuestion { id: string; section: string; question: string }

const marked = new Marked({ gfm: true, async: false });
const md = (text: string) => (marked.parse(text.trim()) as string).trim();

const TOPIC_ID = /^B-\d{3}-\d{3}$/;
const QUESTION_HEADING = /^### (B-\d{3}-\d{3}-\d{3})\s*$/gm;
const RAW_HTML = /<\/?[a-zA-Z][^>]*>|<!--/;
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Copying threshold: this many consecutive words from a question stem. */
export const COPY_RUN = 10;

/** Every run of COPY_RUN consecutive words in a normalized text. */
function wordRuns(text: string): string[] {
  const words = text.split(' ').filter(Boolean);
  const runs: string[] = [];
  for (let i = 0; i + COPY_RUN <= words.length; i++) runs.push(words.slice(i, i + COPY_RUN).join(' '));
  return runs;
}

export interface CompileResult {
  topicId: string | null;
  topic: TopicContent | null;
  explanations: Record<string, { html: string; status: ContentStatus }>;
  errors: string[];
}

/** Compile one topic file. `file` is the repo-relative path (used for checks and messages). */
export function compileTopic(file: string, text: string, bank: BankQuestion[]): CompileResult {
  const errors: string[] = [];
  const fail = (msg: string) => errors.push(`${file}: ${msg}`);
  const result: CompileResult = { topicId: null, topic: null, explanations: {}, errors };

  const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!fm) { fail('missing front matter (--- … ---) at the top'); return result; }
  let meta: Record<string, unknown>;
  try { meta = (parseYaml(fm[1]!) ?? {}) as Record<string, unknown>; } catch (e) {
    fail(`front matter is not valid YAML: ${(e as Error).message}`); return result;
  }
  const body = fm[2]!;

  const topicId = String(meta.topic ?? '');
  result.topicId = topicId;
  if (!TOPIC_ID.test(topicId)) fail(`topic "${topicId}" is not a Basic topic ID like B-001-001`);
  const stem = file.split('/').pop()!.replace(/\.md$/, '');
  if (stem !== topicId) fail(`file name ${stem}.md does not match topic ${topicId}`);
  const module = topicId.slice(0, 5);
  if (!file.startsWith(`${CONTENT_DIR}/${module}/`)) fail(`file must live in ${CONTENT_DIR}/${module}/`);

  const topicQuestions = bank.filter(q => q.section === topicId);
  if (topicQuestions.length === 0) fail(`topic ${topicId} is not in the ISED Basic bank`);

  const title = typeof meta.title === 'string' ? meta.title.trim() : '';
  if (!title) fail('front matter needs a title');
  const status = meta.status;
  if (status !== 'draft' && status !== 'reviewed') fail('status must be "draft" or "reviewed"');
  const sources: Source[] = [];
  if (!Array.isArray(meta.sources) || meta.sources.length === 0) {
    fail('front matter needs at least one source (label + https url)');
  } else {
    for (const s of meta.sources as Array<Record<string, unknown>>) {
      const label = typeof s?.label === 'string' ? s.label.trim() : '';
      const url = typeof s?.url === 'string' ? s.url.trim() : '';
      if (!label || !/^https:\/\/\S+$/.test(url)) fail(`source needs a label and an https url: ${JSON.stringify(s)}`);
      else sources.push({ label, url });
    }
  }

  if (RAW_HTML.test(body)) fail('raw HTML is not allowed; use Markdown only');

  const lessonStart = body.search(/^## Lesson\s*$/m);
  const questionsStart = body.search(/^## Questions\s*$/m);
  if (lessonStart < 0 || questionsStart < 0 || questionsStart < lessonStart) {
    fail('body needs "## Lesson" followed by "## Questions"');
    return result;
  }
  const lessonMd = body.slice(lessonStart, questionsStart).replace(/^## Lesson\s*$/m, '').trim();
  const questionsMd = body.slice(questionsStart).replace(/^## Questions\s*$/m, '');
  if (lessonMd.length < 200) fail('the lesson is too short (under 200 characters)');

  // split the questions part on "### <question id>"
  const found = new Map<string, string>();
  const heads = [...questionsMd.matchAll(QUESTION_HEADING)];
  heads.forEach((h, i) => {
    const id = h[1]!;
    const start = h.index! + h[0].length;
    const end = i + 1 < heads.length ? heads[i + 1]!.index! : questionsMd.length;
    if (found.has(id)) fail(`${id} is explained twice`);
    found.set(id, questionsMd.slice(start, end).trim());
  });
  const expected = new Set(topicQuestions.map(q => q.id));
  for (const id of found.keys()) if (!expected.has(id)) fail(`${id} is not a question of topic ${topicId}`);
  for (const id of expected) {
    const text = found.get(id);
    if (text === undefined) fail(`missing explanation for ${id}`);
    else if (text.length < 60) fail(`explanation for ${id} is too short (under 60 characters)`);
  }

  // originality: no run of COPY_RUN or more consecutive words from any
  // official question stem may appear in our words. Shorter overlaps are
  // ordinary phrases ("The Amateur Radio Operator Certificate").
  const ourRuns = new Set(wordRuns(normalize(body)));
  for (const q of bank) {
    const hit = wordRuns(normalize(q.question)).find(run => ourRuns.has(run));
    if (hit) fail(`copies the official text of question ${q.id} ("${hit}"); explain it in your own words instead`);
  }

  if (errors.length) return result;
  const st = status as ContentStatus;
  result.topic = { title, module, status: st, lessonHtml: md(lessonMd), sources, file };
  for (const q of topicQuestions) result.explanations[q.id] = { html: md(found.get(q.id)!), status: st };
  return result;
}

function topicFiles(root: string): string[] {
  const dir = join(root, CONTENT_DIR);
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const mod of readdirSync(dir, { withFileTypes: true })) {
    if (!mod.isDirectory()) continue;
    for (const f of readdirSync(join(dir, mod.name))) {
      if (f.endsWith('.md') && !f.startsWith('_')) out.push(join(CONTENT_DIR, mod.name, f));
    }
  }
  return out.sort();
}

/** Compile every topic file. Errors are collected, never thrown. */
export function buildContent(root = '.'): { content: CourseContent; errors: string[] } {
  const bank = JSON.parse(readFileSync(join(root, BANK_PATH), 'utf8')) as BankQuestion[];
  const content: CourseContent = {
    licence: "CC BY 4.0 — Open Source Canadian Amateur's Radio Operator Guild contributors (see LICENSE-CONTENT.md)",
    topics: {},
    guides: {},
    explanations: {},
  };
  const errors: string[] = [];
  for (const file of topicFiles(root)) {
    const r = compileTopic(relative(root, join(root, file)), readFileSync(join(root, file), 'utf8'), bank);
    errors.push(...r.errors);
    if (r.topic && r.topicId) {
      content.topics[r.topicId] = r.topic;
      Object.assign(content.explanations, r.explanations);
    }
  }
  for (const file of guideFiles(root)) {
    const r = compileGuide(relative(root, join(root, file)), readFileSync(join(root, file), 'utf8'));
    errors.push(...r.errors);
    if (r.guide && r.id) content.guides[r.id] = r.guide;
  }
  return { content, errors };
}

export const GUIDES_DIR = 'docs/guides';

function guideFiles(root: string): string[] {
  const dir = join(root, GUIDES_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(f => f.endsWith('.md') && f !== 'README.md').map(f => join(GUIDES_DIR, f)).sort();
}

/** Compile one practical guide. Errors are collected, never thrown. */
/** Official links in guides open in a new tab, so the app stays open. */
export const externalLinks = (html: string): string =>
  html.replace(/<a href="(https:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"');

export function compileGuide(file: string, text: string): { id: string | null; guide: GuideContent | null; errors: string[] } {
  const errors: string[] = [];
  const fail = (msg: string) => errors.push(`${file}: ${msg}`);
  const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!fm) { fail('missing front matter (--- … ---) at the top'); return { id: null, guide: null, errors }; }
  let meta: Record<string, unknown>;
  try { meta = (parseYaml(fm[1]!) ?? {}) as Record<string, unknown>; } catch (e) {
    fail(`front matter is not valid YAML: ${(e as Error).message}`); return { id: null, guide: null, errors };
  }
  const body = fm[2]!;
  const id = String(meta.id ?? '');
  const stem = file.split('/').pop()!.replace(/\.md$/, '');
  if (!/^[a-z0-9-]+$/.test(id)) fail('id must be lower-case words joined by hyphens');
  if (id !== stem) fail(`file name ${stem}.md does not match id ${id}`);
  const title = typeof meta.title === 'string' ? meta.title.trim() : '';
  const summary = typeof meta.summary === 'string' ? meta.summary.trim() : '';
  const order = typeof meta.order === 'number' ? meta.order : NaN;
  const checked = meta.checked instanceof Date ? meta.checked.toISOString().slice(0, 10) : String(meta.checked ?? '');
  if (!title) fail('front matter needs a title');
  if (!summary) fail('front matter needs a one-line summary');
  if (!Number.isInteger(order)) fail('front matter needs an integer order');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checked)) fail('front matter needs checked: YYYY-MM-DD (the date the facts were last verified)');
  const sources: Source[] = [];
  if (!Array.isArray(meta.sources) || meta.sources.length === 0) fail('front matter needs at least one source (label + https url)');
  else for (const s of meta.sources as Array<Record<string, unknown>>) {
    const label = typeof s?.label === 'string' ? s.label.trim() : '';
    const url = typeof s?.url === 'string' ? s.url.trim() : '';
    if (!label || !/^https:\/\/\S+$/.test(url)) fail(`source needs a label and an https url: ${JSON.stringify(s)}`);
    else sources.push({ label, url });
  }
  if (RAW_HTML.test(body)) fail('raw HTML is not allowed; use Markdown only');
  if (body.trim().length < 400) fail('guide body is too short');
  for (const m of body.matchAll(/\]\((\S+?)\)/g)) {
    if (!/^https:\/\//.test(m[1]!)) fail(`links must be full https URLs: ${m[1]}`);
  }
  if (errors.length) return { id, guide: null, errors };
  return { id, guide: { title, order, summary, checked, html: externalLinks(md(body)), sources, file }, errors };
}

export const serialize = (c: CourseContent) => JSON.stringify(c, null, 2) + '\n';

function main(): void {
  const check = process.argv.includes('--check');
  const { content, errors } = buildContent('.');
  if (errors.length) {
    console.error(`content: ${errors.length} problem(s):\n - ${errors.join('\n - ')}`);
    process.exit(1);
  }
  const text = serialize(content);
  const topics = Object.keys(content.topics).length;
  const expl = Object.keys(content.explanations).length;
  const pack = buildStudyPack('.');
  if (check) {
    const current = existsSync(OUTPUT_PATH) ? readFileSync(OUTPUT_PATH, 'utf8') : '';
    if (current !== text) {
      console.error(`content: ${OUTPUT_PATH} is stale. Run \`npm run content\` and commit the result.`);
      process.exit(1);
    }
    const stale = [...pack].filter(([path, page]) => !existsSync(path) || readFileSync(path, 'utf8') !== page).map(([path]) => path);
    const extra = existsSync(STUDY_DIR) ? readdirSync(STUDY_DIR).map(f => `${STUDY_DIR}/${f}`).filter(f => !pack.has(f)) : [];
    if (stale.length || extra.length) {
      console.error(`content: study pack is stale (${[...stale, ...extra].join(', ')}). Run \`npm run content\` and commit the result.`);
      process.exit(1);
    }
    console.log(`content: OK. ${topics}/100 topics, ${expl}/984 explanations, ${Object.keys(content.guides).length} guides.`);
    return;
  }
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, text);
  mkdirSync(STUDY_DIR, { recursive: true });
  for (const [path, page] of pack) writeFileSync(path, page);
  console.log(`content: wrote ${OUTPUT_PATH} and ${pack.size} study-pack pages. ${topics}/100 topics, ${expl}/984 explanations, ${Object.keys(content.guides).length} guides.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
