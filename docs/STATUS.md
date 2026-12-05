# Project status and audit handoff

_Last updated: 2026-12-05. Version on `main`: **1.1.0**._

## Where we are

| Item | State |
|---|---|
| v1.0.0 (Phases 1–8, Pushes 1–25) | ✅ Released on GitHub (v1.0.0, v1.0.0-rc.1) |
| v1.1 (Pushes 26–35) | ✅ Released on GitHub as **v1.1.0** (2026-12-05, commit `bfcc010`) |
| Content | 100 lessons, 984 explanations (all `reviewed`), 3 guides, ISED reference sheets, and a generated study pack (`docs/study-pack/`) |
| Checks at hand-off | `npm run validate` green (215 tests); axe: 0 violations on 20 screens, light and dark, plus the instructor panel and answer key (re-run 2026-12-05 after fixing a dark-mode contrast bug from Pushes 28–29); GitHub Validate, Deploy and ISED-watch runs all green |
| Live site | https://airypotter.github.io/canadian-amateur-radio-course/ (public repos only on GitHub Free; see below) |

What v1.1 added: "How to take the exam" first (Start here Step 1 and the
README) with official ISED links; a README reference list; the study pack;
keyboard tabs (WAI-ARIA pattern) and an SVG theme icon; an instructor print
view (a group code's paper and answer key); progress backup and restore; an
ISED watch for the Advanced bank; the full RIC-3 s. 4.5.1 list in B-001-008;
and a verified US identification rule in B-001-021.

## Known open items

1. **No manual screen-reader test.** Automated audits only so far.
2. **No human subject-matter review.** Lessons were checked against cited
   official sources by Claude and an independent AI reviewer, not yet by a
   licensed amateur or instructor.
3. **v1.1 code has had no independent review.** Pushes 27–35 passed tests and
   audits, but nobody else has read the code.
4. **Radiocommunication Act amendment of 2026-11-01** not reviewed section by
   section. Penalties (s. 9–10) re-checked and unchanged.
5. **Advanced Qualification** waits for ISED's rewritten bank
   (`data/watch.json`; the weekly watch fails when it changes).
6. **Pages deploys triggered by a push** failed five times on 2026-12-05
   ("Deployment failed, try again later"); running the workflow by hand
   (Actions → Deploy to GitHub Pages → Run workflow) succeeded each time.
   If the live site looks out of date, do that.

## Suggested audit checklist

**Code (v1.1)**
- [ ] `src/lib/backup.ts` and `src/components/progress-backup.ts`: is every field of a
      restored file checked? Does a bad file really change nothing?
- [ ] `src/components/paper-print.ts` and the instructor panel in
      `src/components/exam-session.ts`: does the printed paper match the exam for
      the same code, with the "not an official ISED examination" note and the
      ISED attribution?
- [ ] `src/lib/tablist.ts` and the `src/components/exam-shell.ts` tab bar: arrow keys,
      Home and End, focus, and `aria-*` attributes.
- [ ] `.github/workflows/ised-watch.yml` (`advanced` job) and `verifyWatch()` in
      `scripts/verify-data.ts`.

**Content**
- [ ] Spot-check about 50 explanations against their cited sources
      (`content/basic/`); start with B-001 (regulations), the most
      error-prone module.
- [ ] Confirm no passage copies 10+ words of a question (`npm run content:check`
      enforces this).

**Hard rules (CLAUDE.md)**
- [ ] ISED text unchanged: `npm run verify:data` is green.
- [ ] Attribution in the footer, NOTICE, README, LEGAL_AND_LICENSING.md and
      printed papers.
- [ ] No personal data, analytics, remote fonts or runtime APIs.

**People**
- [ ] Ask a screen-reader user to try the main paths.
- [ ] Ask a ham instructor (local club or RAC) to skim the lessons.

## If the repository is made private

On GitHub Free, Pages works for public repositories only, so the live site
stops being served while the repo is private (GitHub Pro supports Pages on
private repositories). Making it public again and re-running "Deploy to
GitHub Pages" brings the site back. Scheduled workflows (the weekly ISED
watch) keep running and use the account's private-repo Actions quota.
