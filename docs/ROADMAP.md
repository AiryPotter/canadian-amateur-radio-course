# Roadmap to v1.0.0

**Goal:** anyone in Canada can go from zero to passing the ISED Basic
Qualification exam: **learn** it (plain-language lessons), **keep** it (spaced
review), and **rehearse** it (mock exams built exactly like the real one from
ISED's official bank). Everything is free, open and works offline. A second
goal is to raise awareness of the certificate.

**Scope for v1:** the Canadian Basic Qualification, in English. Built on the
MIT-licensed Tartanleaf Ham Exam Trainer.

The work runs in 8 phases and **25 pushes**. Each push is sized to fit in one
work session and goes straight to `main` after `npm run validate` passes. The
dated, push-by-push plan is in [PUSH_SCHEDULE.md](PUSH_SCHEDULE.md).

## Three ways to learn (all offered, the learner chooses)

1. **Guided path:** for each of the 100 exam topics, a short lesson, then a
   quiz on that topic, then spaced review, then full mock exams.
2. **Question-first:** drill the 984 official questions directly, each with a
   plain-language "why" underneath.
3. **Test-first:** take a mock exam to see where you stand, then get a study
   plan aimed at your weak topics.

## Phases

### Phase 1: Foundation and identity (Push 1) ✅
- Import the Tartanleaf trainer (MIT) with its full history.
- App shows the Canadian Basic bank only, in English. Upstream's other banks
  stay in the code for its tests and pipeline.
- Guild branding: original logo and icons, name, footer with the ISED
  attribution and upstream credit, GitHub Pages base path.
- Licences: MIT (code), CC BY 4.0 (course content), ISED terms (question
  bank), `LEGAL_AND_LICENSING.md`.
- Project contract (`CLAUDE.md`), README, verified facts, this roadmap and
  the push schedule.
- CI on every push. A GitHub Pages deploy workflow that switches itself on
  once Pages is enabled.

**Done when:** typecheck, tests and build pass, and the app shows only
Canadian Basic with the new identity.

### Phase 2: Exam fidelity and data provenance (Push 2) ✅
- "One question from each of the 100 topics" becomes an explicit exam rule,
  locked by tests (module split 25/9/21/6/13/13/8/5).
- Mock-exam results grouped by the 8 official modules, with their RIC-3 titles.
- Data manifest (`data/manifest.json`): SHA-256 of ISED's file, source URL,
  fetch date, bank date, counts per module and topic.
- `npm run verify:data` plus tests that fail if the data drifts from the
  manifest or the official structure. CI runs it (inside `npm run validate`).
- Re-download ISED's file and compare it with the shipped copy: identical.
- A weekly workflow re-checks ISED's download and fails if the bank changes.

**Done when:** the structure tests pass, the manifest matches the fresh
download, and CI runs data verification.

### Phase 3: Course content system (Push 3) ✅
- `content/` format: one Markdown file per exam topic (100 files), holding the
  lesson plus a short "why" for each of the topic's questions.
- `npm run content` compiles and validates it: IDs must exist in the bank,
  every question of a topic explained, no copying of question text, no raw
  HTML, review status on everything. `npm run content:check` runs in CI.
  Build-time tools: `marked` (MIT) and `yaml` (ISC); nothing extra ships at
  runtime.
- In the app: lessons can be read from each topic, and explanations appear
  after you answer in Practice and Review.
- Authoring guide (`docs/CONTENT_GUIDE.md`) and a template.
- One complete reference lesson: **B-001-001**.

**Done when:** content builds and validates in CI, and the reference lesson
and its explanations appear in the app.

### Phase 4: Three learning paths (Pushes 4–5) ✅
- **Push 4: Guided path.** A "Start here" screen offering the three paths;
  a module map → topic lesson → topic quiz → mark complete; progress per
  module.
- **Push 5: Test-first path and question-first polish.** Placement exam →
  results → a study plan of weak topics; a "my missed questions" drill.

### Phase 5: Lessons and explanations (Pushes 6–19) ✅
Write all 100 topic lessons and all 984 explanations, module by module, at
`draft` status. Each push covers about 60–100 questions.

| Module | Topics | Questions | Pushes |
|---|---|---|---|
| B-001 Regulations and Policies | 25 | 199 | 6, 7, 8 |
| B-002 Operating and Procedures | 9 | 99 | 9 |
| B-003 Station Assembly, Practice and Safety | 21 | 199 | 10, 11, 12 |
| B-004 Circuit Components | 6 | 63 | 13 |
| B-005 Basic Electronics and Theory | 13 | 142 | 14, 15 |
| B-006 Feedlines and Antenna Systems | 13 | 140 | 16, 17 |
| B-007 Radio Wave Propagation | 8 | 87 | 18 |
| B-008 Interference and Suppression | 5 | 55 | 19 |

### Phase 6: Independent fact-check (Pushes 20–21) ✅
A reviewer that did not write the content checks every lesson and explanation
against the official answer key and cited sources (RIC-3, RBR-4, the
Radiocommunication Act and Regulations, Safety Code 6). Fixes land, and
reviewed items move to `reviewed`.

### Phase 7: Practical guides and exam polish (Pushes 22–23) ✅
- **Push 22: Guides** (`docs/guides/`, also shown in the app). How to book
  your exam (in person or virtual; links to ISED's examiner search, no
  personal data stored). Field radios: FRS/GMRS versus amateur handhelds
  such as the RT85 or UV-5R. After you pass: call sign, first contact,
  finding a club.
- **Push 23: Exam polish.** ISED's labelled (study) and unlabelled (exam)
  reference sheets in the app; optional timer with a 2-hour cap; seeded
  "group exams" so a study group can sit the same paper; leave the unused
  upstream banks out of the offline download.

### Phase 8: Release (Pushes 24–25) ✅
- **Push 24:** accessibility audit (WCAG 2.1 AA: keyboard, screen reader,
  contrast) and offline audit; tag `v1.0.0-rc.1`.
- **Push 25:** final compliance review (attribution, verbatim data, no
  personal data, verified facts re-checked); tag **`v1.0.0`**.

## v1.1 — community and accessibility (scheduled, Pushes 26–30)
Reading taken for "continue after v1.0.0": build what doesn't depend on the
Advanced rewrite. ISED still serves the current Advanced bank, and RAC says
the rewritten bank is expected in 2026, so Advanced content waits for it.

| Phase | Goal | Pushes | Status |
|---|---|---|---|
| 9 Accessibility | Keyboard tab pattern (arrow keys, Home/End) and a font-independent theme icon | 27 | ✅ |
| 10 Instructor | Print the paper and the answer key for a group exam code, offline | 28 | ✅ |
| 11 Study groups | Back up and restore progress as a file (no accounts, no servers) | 29 | ✅ |
| 12 Watch & verify | ISED watch also flags a new Advanced bank; verify the US voice-ID rule | 30 | ✅ |

v1.1 complete on 2026-12-03. ISED's live Advanced file still matched our
copy that day (SHA-256 a8e7760f…), so the rewritten bank isn't out yet.

## After v1.1 (not scheduled)
- Advanced Qualification, once ISED publishes its rewritten bank (the weekly
  watch will flag it).
