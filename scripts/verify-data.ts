// Data provenance check for the ISED Basic bank.
//
//   npm run verify:data                  verify (CI and every push)
//   npm run verify:data -- --write       re-stamp data/manifest.json after a
//                                        DELIBERATE, reviewed data update
//
// Verifies that:
//  1. the raw ISED file still has the SHA-256 recorded in data/manifest.json
//     (silent edits to the verbatim file are caught);
//  2. it parses cleanly with the verbatim parser (header, 11 fields per row);
//  3. its structure matches the official exam (RIC-3 §5.1): 100 topics,
//     25/9/21/6/13/13/8/5 per module, every topic non-empty;
//  4. the committed src/data/banks/ca-basic.json is exactly what the parser
//     produces from the raw file (no hand edits, no stale regeneration);
//  5. the manifest's counts agree with the data.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CAAuthoritativeSources, parseCaBank } from './parse-ca';
import { BASIC_EXAM, BASIC_MODULES, moduleOf } from '../src/data/official-structure';

export const MANIFEST_PATH = 'data/manifest.json';
const GENERATED_PATH = 'src/data/banks/ca-basic.json';

export interface ModuleCounts { topics: number; questions: number }

export interface BankManifest {
  title: string;
  author: string;
  sourceUrl: string;
  rawFile: string;
  sha256: string;
  bytes: number;
  bankEffectiveDate: string;
  firstFetched: string;
  lastVerifiedAgainstSource: string;
  questions: number;
  topics: number;
  modules: Record<string, ModuleCounts>;
  generatedFile: string;
  generatedSha256: string;
}

export interface Manifest {
  schemaVersion: 1;
  note: string;
  banks: { 'ca-basic': BankManifest };
}

const sha256 = (buf: Buffer | string) => createHash('sha256').update(buf).digest('hex');

/** Measure the data as it is on disk right now. */
export function measure(root = '.') {
  const source = CAAuthoritativeSources.basic;
  const rawBuf = readFileSync(join(root, source.path));
  const rows = parseCaBank(rawBuf.toString('utf8'), 'ca-basic');
  const modules: Record<string, ModuleCounts> = {};
  const topicsByModule = new Map<string, Set<string>>();
  for (const q of rows) {
    const m = moduleOf(q.section);
    (modules[m] ??= { topics: 0, questions: 0 }).questions += 1;
    if (!topicsByModule.has(m)) topicsByModule.set(m, new Set());
    topicsByModule.get(m)!.add(q.section);
  }
  for (const [m, set] of topicsByModule) modules[m]!.topics = set.size;
  const generatedText = readFileSync(join(root, GENERATED_PATH), 'utf8');
  return {
    source,
    rows,
    rawSha256: sha256(rawBuf),
    rawBytes: rawBuf.length,
    modules,
    topics: new Set(rows.map(q => q.section)).size,
    generatedText,
    expectedGeneratedText: JSON.stringify(rows, null, 2) + '\n',
  };
}

/** All problems found; an empty list means the data is verified. */
export function verifyData(root = '.'): string[] {
  const errors: string[] = [];
  let m: ReturnType<typeof measure>;
  try {
    m = measure(root);
  } catch (e) {
    return [`raw bank failed to parse: ${(e as Error).message}`];
  }
  const manifest = JSON.parse(readFileSync(join(root, MANIFEST_PATH), 'utf8')) as Manifest;
  const entry = manifest.banks['ca-basic'];

  if (entry.sha256 !== m.rawSha256) {
    errors.push(
      `raw file checksum changed: manifest ${entry.sha256.slice(0, 12)}…, file ${m.rawSha256.slice(0, 12)}…. ` +
        'If this is a deliberate ISED update, review it, run `npm run pools`, then `npm run verify:data -- --write`.',
    );
  }
  if (entry.bytes !== m.rawBytes) errors.push(`raw file size ${m.rawBytes} ≠ manifest ${entry.bytes}`);

  // official structure (RIC-3 §5.1)
  if (m.topics !== BASIC_EXAM.topics) errors.push(`topics: ${m.topics}, official ${BASIC_EXAM.topics}`);
  const official = new Set(BASIC_MODULES.map(x => x.code));
  for (const code of Object.keys(m.modules)) {
    if (!official.has(code)) errors.push(`unexpected module ${code} in the bank`);
  }
  for (const mod of BASIC_MODULES) {
    const got = m.modules[mod.code];
    if (!got) { errors.push(`module ${mod.code} missing from the bank`); continue; }
    if (got.topics !== mod.topics) errors.push(`${mod.code}: ${got.topics} topics, official ${mod.topics}`);
    if (got.questions < got.topics) errors.push(`${mod.code}: fewer questions than topics`);
  }

  // generated JSON must be exactly the parser's output
  if (m.generatedText !== m.expectedGeneratedText) {
    errors.push(`${GENERATED_PATH} differs from a fresh parse of the raw file; run \`npm run pools\` and review the diff.`);
  }

  // manifest counts
  if (entry.questions !== m.rows.length) errors.push(`manifest questions ${entry.questions} ≠ ${m.rows.length}`);
  if (entry.topics !== m.topics) errors.push(`manifest topics ${entry.topics} ≠ ${m.topics}`);
  for (const [code, c] of Object.entries(m.modules)) {
    const mc = entry.modules[code];
    if (!mc || mc.topics !== c.topics || mc.questions !== c.questions) {
      errors.push(`manifest module ${code} ${JSON.stringify(mc)} ≠ ${JSON.stringify(c)}`);
    }
  }
  if (entry.generatedSha256 !== sha256(m.generatedText)) errors.push('manifest generatedSha256 is stale');
  return errors;
}

export const WATCH_PATH = 'data/watch.json';

interface WatchEntry { sourceUrl: string; rawFile: string; sha256: string; bytes: number }

/**
 * Watched banks (data/watch.json): the app doesn't offer them, but the
 * weekly ISED watch compares ISED's live file with these checksums. The
 * local raw copy must match, so the watch compares against what we hold.
 */
export function verifyWatch(root = '.'): string[] {
  const errors: string[] = [];
  let watch: { banks: Record<string, WatchEntry> };
  try {
    watch = JSON.parse(readFileSync(join(root, WATCH_PATH), 'utf8')) as { banks: Record<string, WatchEntry> };
  } catch (e) {
    return [`${WATCH_PATH} missing or unreadable: ${(e as Error).message}`];
  }
  const entries = Object.entries(watch.banks ?? {});
  if (!entries.length) errors.push(`${WATCH_PATH} lists no banks`);
  for (const [id, w] of entries) {
    if (!/^https:\/\/apc-cap\.ic\.gc\.ca\//.test(w.sourceUrl)) errors.push(`${id}: sourceUrl must be ISED's apc-cap.ic.gc.ca`);
    let buf: Buffer;
    try { buf = readFileSync(join(root, w.rawFile)); } catch { errors.push(`${id}: raw file ${w.rawFile} missing`); continue; }
    if (sha256(buf) !== w.sha256) errors.push(`${id}: ${w.rawFile} checksum ≠ ${WATCH_PATH}`);
    if (buf.length !== w.bytes) errors.push(`${id}: ${w.rawFile} size ${buf.length} ≠ ${WATCH_PATH} ${w.bytes}`);
  }
  return errors;
}

/** Re-stamp the manifest from the data on disk (deliberate updates only). */
export function writeManifest(root = '.', verifiedOn = new Date().toISOString().slice(0, 10)): Manifest {
  const m = measure(root);
  let previous: Manifest | null = null;
  try { previous = JSON.parse(readFileSync(join(root, MANIFEST_PATH), 'utf8')) as Manifest; } catch { /* first run */ }
  const prev = previous?.banks['ca-basic'];
  const manifest: Manifest = {
    schemaVersion: 1,
    note: 'Provenance of the verbatim ISED data. Written by `npm run verify:data -- --write`; do not edit by hand.',
    banks: {
      'ca-basic': {
        title: 'Basic Qualification Question Bank for Amateur Radio Operator Certificate Examinations',
        author: 'Innovation, Science and Economic Development Canada (ISED)',
        sourceUrl: m.source.url,
        rawFile: m.source.path,
        sha256: m.rawSha256,
        bytes: m.rawBytes,
        bankEffectiveDate: prev?.bankEffectiveDate ?? BASIC_EXAM.bankEffectiveDate,
        firstFetched: prev?.firstFetched ?? verifiedOn,
        lastVerifiedAgainstSource: verifiedOn,
        questions: m.rows.length,
        topics: m.topics,
        modules: Object.fromEntries(Object.entries(m.modules).sort()),
        generatedFile: GENERATED_PATH,
        generatedSha256: sha256(m.generatedText),
      },
    },
  };
  writeFileSync(join(root, MANIFEST_PATH), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

function main(): void {
  if (process.argv.includes('--write')) {
    const out = writeManifest();
    console.log(`verify-data: wrote ${MANIFEST_PATH} (sha256 ${out.banks['ca-basic'].sha256.slice(0, 12)}…)`);
  }
  const errors = [...verifyData(), ...verifyWatch()];
  if (errors.length) {
    console.error(`verify-data: ${errors.length} problem(s):\n - ${errors.join('\n - ')}`);
    process.exit(1);
  }
  const m = measure();
  const split = BASIC_MODULES.map(x => m.modules[x.code]!.topics).join('/');
  console.log(`verify-data: OK. ${m.rows.length} questions, ${m.topics} topics (${split}), sha256 ${m.rawSha256.slice(0, 12)}…`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
