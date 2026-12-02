**CLAUDE OPUS  
IMPLEMENTATION BRIEF**

Canadian Amateur Radio Prep • AiryPotter/ised-ham-prep

*A repository-ready operating specification for Claude Opus / Claude Code*

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Purpose<br />
</strong>Give Claude a compact, execution-oriented contract: preserve official ISED data, build the app in verifiable increments, keep runtime offline-first, and stop rather than invent regulatory or source-data facts.</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

Prepared from the project architecture and implementation plan supplied in the Canadian Amateur Radio Operator Course workspace.

# 1. Executive Recommendation

Use Claude Opus as an implementation agent, not as the authority for Canadian amateur-radio facts. The repository should make source data, validation, tests, and acceptance criteria authoritative. Claude should work phase-by-phase, inspect the existing tree before editing, make small coherent changes, run the relevant checks, and report exactly what changed and what remains unresolved.

- Keep the product offline-first and privacy-first: no runtime analytics, remote fonts, dynamic APIs, or CDN dependencies.

- Treat official ISED source files as immutable inputs. Generated JSON may be rebuilt, but official question text, numbering, choices, and answer keys must not be manually rewritten.

- Encode the eight-module taxonomy and exam quotas as validated data/configuration, with tests protecting the total and distribution.

- Separate regulatory/source facts from app-authored teaching explanations. Explanations should never silently modify official question content.

- Make verification part of every Claude task: typecheck, unit tests, parser/schema tests, production build, and offline checks as applicable.

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Key improvement over one-shot prompts<br />
</strong>Ask Claude to return an implementation plan first, then edit only the requested phase, run verification, and summarize evidence. This reduces unreviewable bulk changes and makes failures easier to isolate.</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

# 2. Non-Negotiable Project Contract

| **Area**       | **Claude rule**                                                                                                     | **Acceptance signal**                                                                |
|----------------|---------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------|
| Authority      | ISED source material and repository validation are authoritative. Do not invent missing fields or regulatory facts. | Unknown or ambiguous source data causes an explicit stop/error, not a guessed value. |
| Runtime        | Application remains offline-capable after assets are cached; no tracking or network-bound runtime dependency.       | Production build contains bundled app assets and offline behavior is tested.         |
| Data integrity | Official questions are ingested, normalized, and validated without editorial changes.                               | Schema/parser tests fail on malformed, incomplete, or out-of-taxonomy records.       |
| Typing         | TypeScript strict mode; avoid any unless a documented exception is unavoidable.                                     | Typecheck and Vitest pass.                                                           |
| Persistence    | Local user progress and exam state stay in localStorage/IndexedDB.                                                  | No server account or telemetry requirement is introduced.                            |
| Scope control  | Implement the requested phase only; do not opportunistically redesign unrelated areas.                              | Diff is reviewable and summary maps changes to requirements.                         |

# 3. Repository and Architecture Baseline

Preserve the planned React/TypeScript/Vite frontend, Tailwind UI layer, Zustand state, local browser persistence, PDF reference viewer, Python ingestion/validation pipeline, and automated tests. The implementation should keep concerns separated so source ingestion, exam generation, scoring, learning content, and presentation can be verified independently.

> src/  
> components/{exam,lessons,reference,examiners,compliance,dashboard}/  
> content/lessons/B-001.md ... B-008.md  
> engine/{examGenerator,scoringEngine,spacedRepetition}.ts  
> store/{useExamStore,useProgressStore}.ts  
> types/{exam,curriculum,examiner,progress}.ts  
> data/{raw,processed}/  
> scripts/{ingest_ised_questions,ingest_examiners,validate_schema}.py  
> .github/workflows/{ci,deploy-pages}.yml  
> CLAUDE.md

# 4. Recommended CLAUDE.md for Claude Opus

Place the following operating contract in the repository root. It is intentionally stricter than a general project description so Claude has clear decision rules while coding.

> \# CLAUDE.md — AiryPotter/ised-ham-prep  
>   
> \## Mission  
> Build an offline-first, privacy-first study and exam-prep PWA for the Canadian Amateur Radio Operator Certificate — Basic Qualification.  
>   
> \## Source-of-truth hierarchy  
> 1. Official ISED source files present in data/raw/ and official reference PDFs.  
> 2. Repository schemas, tests, and typed configuration derived from those sources.  
> 3. This file and repository documentation.  
> 4. Implementation assumptions only when explicitly documented and non-regulatory.  
>   
> If a regulatory fact, answer key, allocation, question field, or source format is uncertain: STOP, identify the uncertainty, and request/source authoritative evidence. Never guess.  
>   
> \## Immutable source-data rules  
> - Never manually rewrite official question text, IDs, choices, or correct answers.  
> - Preserve B-001 through B-008 taxonomy.  
> - Exam quotas are 18, 13, 7, 7, 18, 14, 11, 12, totaling 100.  
> - Keep app-authored explanations separate from canonical source fields.  
> - Ingestion must fail loudly on malformed or unmapped records.  
>   
> \## Architecture guardrails  
> - React + TypeScript + Vite.  
> - Tailwind for UI styling; Zustand for app/session state.  
> - Persist user-local data only with localStorage/IndexedDB unless requirements are explicitly changed.  
> - No runtime analytics, remote fonts, dynamic third-party APIs, or CDN dependencies.  
> - Reference documents and production datasets are bundled/static.  
> - Strict TypeScript. Do not use \`any\` as an escape hatch.  
>   
> \## Working protocol  
> Before editing:  
> 1. Inspect the relevant repository files and tests.  
> 2. State a short implementation plan and files expected to change.  
> 3. Identify assumptions or missing inputs.  
>   
> While editing:  
> 4. Make the smallest coherent change that completes the requested phase.  
> 5. Preserve unrelated working behavior.  
> 6. Add/update tests with behavior changes.  
> 7. Prefer deterministic functions for exam generation, shuffling, scoring, and scheduling so tests are reproducible.  
>   
> Before declaring completion:  
> 8. Run relevant Python parser/schema tests.  
> 9. Run TypeScript typecheck and Vitest.  
> 10. Run production build.  
> 11. For PWA/deployment changes, verify service-worker/static-asset behavior and document the check performed.  
> 12. Report changed files, commands run, results, assumptions, and remaining risks.  
>   
> Do not claim success when checks were skipped or failed.

# 5. Phase-by-Phase Claude Opus Prompt Pack

## Phase 0 — Repository Audit

> Inspect the repository before changing anything. Compare the current tree with CLAUDE.md and the planned architecture. Identify missing files, stale assumptions, source-data gaps, and failing checks. Do not edit yet. Return: (1) current-state summary, (2) prioritized gap list, (3) proposed Phase 1 file changes, (4) commands you intend to use for verification.

## Phase 1 — Foundation

> Implement only the foundation: Vite + React + strict TypeScript, Tailwind, PWA configuration, root CLAUDE.md, base types, and minimal app shell. Do not build exam functionality yet. Ensure no runtime external dependency is required. Add the smallest tests/configuration needed to prove the project builds. Run typecheck, tests, and production build. Report exact results.

## Phase 2 — ISED Data Pipeline

> Implement the Python ingestion and validation pipeline for the official question and examiner source files already present in data/raw/. First inspect the actual delimiters, headers, encoding, and representative rows. Do not assume field positions. Preserve canonical question content. Produce processed JSON only from parsed source data. Add parser fixtures/tests for valid rows, malformed rows, encoding edge cases, invalid module codes, missing answer choices, and invalid answer keys. Fail loudly on ambiguity.

## Phase 3 — Exam and Scoring Engine

> Implement deterministic, testable exam generation and scoring. A generated exam must total 100 questions using module quotas 18/13/7/7/18/14/11/12. Support a seeded/deterministic shuffle for tests. Scoring must classify the configured pass and honours thresholds and return module-level results. Keep business logic outside React. Add boundary and quota tests before wiring the components.

## Phase 4 — Exam UI and Reference Sheets

> Build the exam workspace, navigation, review flags, timer/untimed mode, score report, and labelled/unlabelled reference-sheet viewer. Keep state serializable so an in-progress exam can recover locally. Do not render an answer as correct until submission in exam mode. Add accessibility-friendly labels, keyboard navigation, responsive behavior, and focused component tests.

## Phase 5 — Learning and Adaptive Study

> Create the B-001 through B-008 lesson structure and adaptive question scheduling. Clearly distinguish canonical ISED question data from app-authored explanations. Implement spaced repetition as a pure, unit-tested engine with persisted user history. The dashboard should derive recommendations from stored performance rather than hard-coded claims.

## Phase 6 — Examiner Finder and Compliance Content

> Build local-first examiner search from the ingested examiner dataset and the compliance-guide shell. For regulatory prose, use only verified source material available in the repository or explicitly supplied authoritative sources. If a legal/regulatory statement is not supported, mark it as unresolved rather than generating it from memory.

## Phase 7 — CI/CD and Release Audit

> Create CI that runs schema/data validation, Python tests, TypeScript checks, Vitest, and production build. Configure GitHub Pages deployment for the static PWA. Then perform a release audit: no unexpected runtime network calls, all required assets bundled, offline navigation works after caching, broken source references are detected, and README instructions match the actual scripts. Do not tag a release as successful if any required check fails.

# 6. Definition of Done

- All requested files exist and the implementation is limited to the requested phase.

- Official question/source data is reproducible from raw inputs and passes schema validation.

- Exam generation is deterministic under a supplied seed and always meets configured module quotas.

- Pass/honours boundary behavior and per-module scoring are covered by tests.

- TypeScript typecheck, frontend tests, Python tests, schema validation, and production build are green when relevant.

- Offline/PWA changes include an explicit verification result, not only configuration changes.

- No unverified regulatory statement is presented by Claude as fact.

- Claude reports skipped checks, unresolved inputs, and risks instead of hiding them.

# 7. Recommended First Message to Claude Opus

> Read CLAUDE.md and inspect the repository before editing. Start with Phase 0 only. I want a repository audit, not code changes yet. Compare the actual tree, package scripts, data/raw files, schemas, tests, PWA configuration, and existing implementation against the project contract. Call out any place where the plan assumes a source format or regulatory fact that is not proven by files in the repository. Then give me a prioritized Phase 1 implementation plan with the exact files you would change and the verification commands you would run.

**Source basis:** GitHub Architecture & Implementation Plan — ISED Canadian Amateur Radio Study App (AiryPotter).docx. This brief reorganizes that plan into an execution contract and adds implementation-process recommendations; those recommendations are advisory rather than claims from the source document.
