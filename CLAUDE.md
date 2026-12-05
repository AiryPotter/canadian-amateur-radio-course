# CLAUDE.md — Canadian Amateur Radio Course

**Project:** Open Source Canadian Amateur's Radio Operator Guild
**Repository:** `AiryPotter/canadian-amateur-radio-course`, default branch `main`
**Upstream:** `gregweir/HamExamTrainer` (Tartanleaf Ham Exam Trainer, MIT), remote name `upstream`, branch `master`

## Mission
A free, open, offline course and study app that takes anyone from zero to
passing the **ISED Amateur Radio Operator Certificate — Basic Qualification**.
It covers learning (lessons), retention (spaced review) and rehearsal (mock
exams built exactly like the real one), using ISED's official question bank.
Raising awareness of the certificate is a secondary goal.

## Scope (v1)
- **Canadian Basic Qualification only.** `src/data/app-config.ts` →
  `APP_BANK_IDS = ['ca-basic']`. Upstream's US and Canadian Advanced banks
  stay in the code (their tests and pipeline use them) but the app never
  offers them.
- **English only.** `src/main.ts` locks the interface language
  (`lockLanguage`). Do not add steps, strings or plans for other languages.
- **Three learning paths:** guided, question-first, test-first
  (docs/ROADMAP.md).

## Source-of-truth order
1. Official ISED material: `data/raw/ca/basic/amat_basic_quest_delim.txt`,
   RIC-3, RBR-4, the Radiocommunication Act and Regulations, Safety Code 6.
2. [`docs/VERIFIED_FACTS.md`](docs/VERIFIED_FACTS.md), with its check date.
3. Tests, schemas and the data manifest derived from 1.
4. This file and the other docs.

**If a regulatory fact, answer key, number or file format is uncertain:
STOP.** Name the uncertainty and find an official source. Never guess, and
never fill a gap from memory. The original Gemini/Copilot planning documents
contained wrong "facts" (docs/VERIFIED_FACTS.md lists them). Treat any number
not traced to an official source as unverified.

## Hard rules
1. **ISED text is immutable.** Never edit, paraphrase into, or regenerate a
   question's text, choices or correct answer. `scripts/parse-ca.ts` is
   verbatim-only, and its round-trip test must stay green.
2. **Our words live beside the bank, never inside it.** Lessons and
   explanations go in `content/`, keyed by question ID (Phase 3).
3. **ISED attribution** stays in the app footer, NOTICE, README and
   LEGAL_AND_LICENSING.md (exact wording in `ISED_ATTRIBUTION`).
4. **Offline-first, zero telemetry.** No analytics, remote fonts, CDNs,
   runtime APIs, accounts or servers. Progress stays in IndexedDB and
   localStorage on the device.
5. **No personal data in git.** No examiner names, emails or phone numbers.
   Link to ISED's official search instead.
6. **Exam rules come from data and config, never hard-coded guesses:** 100
   questions, one per topic (25/9/21/6/13/13/8/5), 70% pass, 80% Honours
   overall, no official time limit.
7. **Licences:** code MIT (keep the Tartanleaf copyright line), course content
   CC BY 4.0, ISED bank under ISED's terms. Never relicense ISED material.

## Architecture (inherited from upstream)
- **Lit 3** web components, **TypeScript** (strict), **Vite**, `vite-plugin-pwa`,
  `idb` (IndexedDB). Tests: **Vitest** + happy-dom + `@open-wc/testing`.
- `src/main.ts` is the edition entry point (banks, language).
  `src/components/exam-shell.ts` is the app root (Practice / Review / Exam
  tabs).
- `src/data/exam-banks.ts` is the upstream bank registry and question schema.
  `src/data/app-config.ts` holds the edition config and identity.
- Pipeline: `data/raw/` (verbatim ISED file) → `scripts/parse-ca.ts` →
  `src/data/banks/ca-basic.json` (committed). `data/manifest.json` records
  checksums and counts; `data/watch.json` holds the checksum of ISED's
  Advanced bank, which the weekly watch compares (not offered in the app).
  `src/data/official-structure.ts` holds the official
  exam structure (RIC-3 §5.1). `.github/workflows/ised-watch.yml` checks
  ISED weekly for bank changes.
- Course content: `content/basic/<module>/<topic>.md` (one file per exam
  topic: lesson + a "why" per question) → `scripts/build-content.ts` →
  `src/data/content/ca-basic.json`. `src/data/course-content.ts` exposes
  `lessonFor()` and `attachCourseContent()` (main.ts attaches explanations
  beside the bank). Rules: [`docs/CONTENT_GUIDE.md`](docs/CONTENT_GUIDE.md).
  The same build writes the study pack, `docs/study-pack/<module>.md`
  (`scripts/study-pack.ts`): generated only, never edited by hand.
  When writing content: every claim needs a cited official source, never
  copy question wording, and status stays `draft` until Phase 6 review.
- Practical guides: `docs/guides/*.md` → compiled into the same content JSON
  and shown in the app's **Guides** tab (front matter needs a `checked` date).
- `public/reference/` holds ISED's two reference sheets, unaltered (see its
  README). Group exam codes and the opt-in 2-hour timer live in
  `src/lib/exam-options.ts`; `src/components/paper-print.ts` prints a code's
  paper and answer key. Progress backups (export/import as a JSON file,
  validated in `src/lib/backup.ts`) are on the Start here tab.
- The production build trims upstream's US and Canadian Advanced banks and
  their figures (`edition-trim` in `vite.config.ts`); tests and the dev server
  still load them.
- `docs/upstream/` holds Tartanleaf's original specs and plans (history; not
  our plan).
- Deploy: GitHub Pages at `/canadian-amateur-radio-course/` (`BASE_PATH`
  overrides it).

## Commands
```bash
npm ci                 # install (Node 22+)
npm run dev            # dev server
npm run typecheck      # tsc --noEmit
npm test               # vitest (the PWA tests read dist/, so build first)
npm run build          # production PWA into dist/
npm run verify:data    # raw ISED file vs data/manifest.json + official structure
npm run validate       # typecheck + verify:data + content:check + build + test: green before every push
npm run pools          # re-parse raw banks (only after a deliberate data update)
npm run verify:data -- --write   # re-stamp the manifest after a reviewed data update
npm run content        # compile content/ → src/data/content/ca-basic.json (commit both)
npm run content:check  # fail if content is invalid or the compiled JSON is stale
```

## Working protocol (one session = one push)
1. Read this file, then the next ⏳ row in
   [`docs/PUSH_SCHEDULE.md`](docs/PUSH_SCHEDULE.md). Do **only** that scope.
2. Inspect the files you will touch, and state a short plan and any
   assumptions.
3. Make the smallest coherent change. Keep business logic out of components
   where practical. Add or update tests with every behaviour change.
4. Run `npm run validate` (it includes `npm run verify:data`).
   **Do not claim success if a check was skipped or failed.**
5. Update the push's row in `docs/PUSH_SCHEDULE.md` (✅ + date) and the
   roadmap, if the phase completed.
6. Commit with a conventional message (`feat:`, `fix:`, `docs:`, `data:`,
   `content:`, `test:`, `ci:`) and push straight to `main`.
7. Report: files changed, commands run and their results, assumptions, and
   anything left unresolved.

Note: the upstream test suite is timing-sensitive on slow 2-core machines. If
the integration test times out, re-run it before assuming a regression.
