# Push schedule

One push = one work session = one coherent change on `main`.

**Cadence:** about 2 sessions a week. Target weeks are planning aids, not
deadlines.
**Rule for every push:** run `npm run validate` (it includes
`npm run verify:data` since Push 2) and get it green before pushing. Then update the status column
here in the same push.

| # | Target week | Phase | Scope | Done when | Status |
|---|---|---|---|---|---|
| 1 | 2026-11-30 | 1 Foundation | Fork import, Canadian-only English edition, branding, licences, CLAUDE.md, docs, CI and Pages workflows | validate green; app shows Canadian Basic only | ✅ 2026-12-02 |
| 2 | 2026-11-30 | 2 Exam fidelity | One question per topic rule, module breakdown, data manifest and verification, fresh ISED download compared | structure and manifest tests green in CI | ✅ 2026-12-02 |
| 3 | 2026-11-30 | 3 Content system | `content/` format, build and validation, lesson view and explanations in the app, guide, B-001-001 reference lesson | B-001-001 visible in the app; content checks in CI | ✅ 2026-12-02 |
| 4 | 2026-12-07 | 4 Paths | "Start here" with three paths; guided path (module map → lesson → topic quiz → complete) | guided path works end to end with tests | ✅ 2026-12-02 |
| 5 | 2026-12-07 | 4 Paths | Test-first: placement exam → weak-topic study plan; "missed questions" drill | plan generated from a stored attempt; tests | ✅ 2026-12-02 |
| 6 | 2026-12-14 | 5 Content | B-001-002 … B-001-009 (8 topics, 64 q) | content validates; status `draft` | ✅ 2026-12-02 |
| 7 | 2026-12-14 | 5 Content | B-001-010 … B-001-017 (8 topics, 78 q) | 〃 | ✅ 2026-12-02 |
| 8 | 2026-12-21 | 5 Content | B-001-018 … B-001-025 (8 topics, 53 q) | 〃 | ✅ 2026-12-02 |
| 9 | 2026-12-21 | 5 Content | B-002 all (9 topics, 99 q) | 〃 | ✅ 2026-12-02 |
| 10 | 2026-12-28 | 5 Content | B-003-001 … B-003-008 (8 topics, 63 q) | 〃 | ✅ 2026-12-02 |
| 11 | 2026-12-28 | 5 Content | B-003-009 … B-003-015 (7 topics, 70 q) | 〃 | ✅ 2026-12-02 |
| 12 | 2027-01-04 | 5 Content | B-003-016 … B-003-021 (6 topics, 66 q) | 〃 | ✅ 2026-12-02 |
| 13 | 2027-01-04 | 5 Content | B-004 all (6 topics, 63 q) | 〃 | ✅ 2026-12-02 |
| 14 | 2027-01-11 | 5 Content | B-005-001 … B-005-007 (7 topics, 77 q) | 〃 | ✅ 2026-12-02 |
| 15 | 2027-01-11 | 5 Content | B-005-008 … B-005-013 (6 topics, 65 q) | 〃 | ✅ 2026-12-02 |
| 16 | 2027-01-18 | 5 Content | B-006-001 … B-006-007 (7 topics, 76 q) | 〃 | ✅ 2026-12-02 |
| 17 | 2027-01-18 | 5 Content | B-006-008 … B-006-013 (6 topics, 64 q) | 〃 | ✅ 2026-12-02 |
| 18 | 2027-01-25 | 5 Content | B-007 all (8 topics, 87 q) | 〃 | ✅ 2026-12-02 |
| 19 | 2027-01-25 | 5 Content | B-008 all (5 topics, 55 q) | all 100 topics and 984 explanations present | ✅ 2026-12-02 |
| 20 | 2027-02-01 | 6 Fact-check | Independent review of B-001 … B-004 | findings fixed; reviewed items marked `reviewed` | ✅ 2026-12-02 |
| 21 | 2027-02-01 | 6 Fact-check | Independent review of B-005 … B-008 | 〃 | ✅ 2026-12-02 |
| 22 | 2027-02-08 | 7 Guides | Booking your exam (incl. virtual), field radios (FRS/GMRS vs amateur), after you pass | guides in `docs/guides/` and in the app | ✅ 2026-12-03 |
| 23 | 2027-02-08 | 7 Polish | ISED reference sheets, optional 2-h timer, seeded group exams, trim unused banks from offline download | tests; precache contains Canadian Basic only | ✅ 2026-12-03 |
| 24 | 2027-02-15 | 8 Release | Accessibility and offline audits; `v1.0.0-rc.1` | audit findings fixed; release published | ✅ 2026-12-03 |
| 25 | 2027-02-15 | 8 Release | Final compliance review; **`v1.0.0`** | checklist in LEGAL_AND_LICENSING.md satisfied; release published | ✅ 2026-12-03 |
| 26 | 2026-12-03 | v1.1 Plan | Post-v1 roadmap and push rows | roadmap and schedule updated | ✅ 2026-12-03 |
| 27 | 2026-12 | 9 Accessibility | Arrow-key/Home/End tab pattern with roving tabindex; SVG theme icon | keyboard tests; axe clean | ✅ 2026-12-03 |
| 28 | 2026-12 | 10 Instructor | Printable paper + separate answer key for a group code | same code → same paper as the exam; print CSS | ✅ 2026-12-03 |
| 29 | 2026-12 | 11 Study groups | Export/import progress as a JSON file | round-trip tests; bad files rejected | ✅ 2026-12-03 |
| 30 | 2026-12 | 12 Watch & verify | ISED watch covers the Advanced bank; verify US voice-ID rule from an official FCC source | workflow; lesson + VERIFIED_FACTS updated | ✅ 2026-12-03 |
| 31 | 2026-12-03 | Hand-off | Status page and audit checklist before the owner's review | docs/STATUS.md | ✅ 2026-12-03 |
| 32 | 2026-12-05 | Exam-first | "How to take the exam" first (Start here Step 1, README); official ISED links; README reference list; print-from-home update | guide, Start here and link tests | ✅ 2026-12-05 |
| 33 | 2026-12-05 | Fix | Dark-mode contrast of the backup and instructor buttons (undefined colour token since Pushes 28–29) | token guard test; axe incl. instructor panel and key | ✅ 2026-12-05 |
| 34 | 2026-12-05 | Content fix | B-001-008 lists all seven RIC-3 s. 4.5.1 points, the Honours line, and notes Morse is out of scope | content:check | ✅ 2026-12-05 |
| 35 | 2026-12-05 | Study pack | `docs/study-pack/`: one page per module with each question (verbatim), choices, answer, Why note and lesson; generated by the content build | verbatim, completeness, anchors and staleness checks | ✅ 2026-12-05 |
| — | 2026-12-05 | Release | **v1.1.0** published on GitHub (commit bfcc010), via the Releases page | release and tag verified | ✅ 2026-12-05 |
| 37 | 2026-12-07 | Forms | ISED forms ISED-ISDE2381 and ISED-ISDE3841 beside the exam guide (`docs/guides/forms/`), with a list of ISED's amateur publications; RBR-3 and both forms added to README references | checksum, link and guide tests | ✅ 2026-12-07 |
| 38 | 2026-12-07 | Forms fix | Explain why the ISED forms show "Please wait…" (XFA) and which viewers work; describe ISED-ISDE2381 from its contents | forms tests | ✅ 2026-12-07 |

**Release tags.** Pushing tags from the build session is refused (HTTP 403),
so both releases were published on GitHub's Releases page on 2026-12-03:
`v1.0.0-rc.1` (pre-release, commit `909559d`) and `v1.0.0` (latest, commit
`d03792e`).

## Session checklist (for whoever runs a push)

1. Read `CLAUDE.md`, then the row for the next ⏳ push.
2. Do **only** that push's scope.
3. `npm run validate` green (it runs typecheck, data verification, build and tests).
4. Mark the row ✅ with the date and commit, then push to `main`.
