# Content guide: writing lessons and explanations

Course content is the heart of this project: one plain-language lesson for each
of the **100 exam topics**, plus a short **"why"** for each of the **984
official questions**. It is licensed **CC BY 4.0** (see
[LICENSE-CONTENT.md](../LICENSE-CONTENT.md)).

The finished reference example is
[`content/basic/B-001/B-001-001.md`](../content/basic/B-001/B-001-001.md).
Start new topics from [`content/_TEMPLATE.md`](../content/_TEMPLATE.md).

## Where files go

```
content/basic/<module>/<topic>.md      e.g. content/basic/B-003/B-003-012.md
```

One file per topic, named after the topic ID. A topic is the first three
groups of a question ID: question `B-003-012-004` belongs to topic
`B-003-012`. The real exam draws **exactly one question from each topic**, so
a topic is the natural study unit.

## File format

```markdown
---
topic: B-001-001
title: Who makes Canada's radio rules      # plain-language title (what the topic is about)
status: draft                              # draft | reviewed
sources:                                   # at least one; https only
  - label: Radiocommunication Act, s. 6(1)
    url: https://laws-lois.justice.gc.ca/eng/acts/R-2/page-2.html
---

## Lesson

The idea behind the topic, in plain language. Aim for about 120–400 words:
short enough to read on a phone.

## Questions

### B-001-001-001
Why the official answer is right, in 2–5 sentences.

### B-001-001-002
...
```

`npm run content` compiles every topic into `src/data/content/ca-basic.json`
(commit that file too). `npm run content:check` runs in CI and fails on any of
these:

- the file name, folder, `topic` and the official topic list disagree;
- a question of the topic has **no** explanation, has **two**, or an ID
  belongs to another topic (**each topic file must explain every question in
  that topic**);
- **raw HTML** anywhere (Markdown only: bold, italics, lists, tables,
  blockquotes, links);
- the text **contains an official question's wording** (see rule 1 below);
- a missing title, an invalid status, a source without an https URL, a lesson
  under 200 characters, or an explanation under 60 characters.

## Writing rules

1. **Never copy or rewrite the ISED questions.** The app already shows the
   official question and choices word for word. Explain the *idea*; don't
   restate the question. Our words stay separate from ISED's text: that's a
   condition of ISED's reproduction terms (see
   [LEGAL_AND_LICENSING.md](../LEGAL_AND_LICENSING.md)). Naming the correct
   answer is fine; reproducing the question is not.
2. **The official answer key wins.** Explain *why* the keyed answer is right.
   If you believe a keyed answer is wrong or out of date, don't argue it in
   the explanation. Open an issue with your sources.
3. **Every regulatory or technical claim needs a source** in `sources:`.
   Prefer primary sources: the Radiocommunication Act and Regulations
   (laws-lois.justice.gc.ca), RBR-4, RIC-3, ISED pages, Health Canada's Safety
   Code 6. Never write a number, limit or rule from memory. Check it.
   For technical theory (electronics, antennas, propagation), where no Canadian
   rule applies, cite an open, authoritative reference as well as the answer
   key: an ITU-R Recommendation, NOAA or Canadian space-weather pages, NIST,
   or an open textbook (OpenStax University Physics, Ellingson
   *Electromagnetics*, Steer *Microwave and RF Design*, *Lessons in Electric
   Circuits*). Copying is checked mechanically: no run of 10 or more words
   from any question stem.
4. **Plain language for absolute beginners.** Short sentences. Define every
   term the first time. One idea per paragraph. Canadian spelling.
5. **Teach, then help the learner remember.** A good lesson has the big idea,
   a small table or example, and a memory hook. A good explanation says why
   the right answer is right, and why the tempting wrong answer is wrong if
   that helps.
6. **Don't explain distractors with unsourced claims.** "The other choices
   are not where this power comes from" is better than a confident, unsourced
   description of each wrong option.
7. **Formulas in plain text**, e.g. `P = E × I`, `wavelength (m) = 300 ÷ frequency (MHz)`.
8. **No personal data**, no ads, no links to paid products.

## Status: draft → reviewed

- New content is `draft`. The app labels it *"Draft: not yet independently
  fact-checked."*
- In Phase 6 a reviewer who did **not** write the topic checks every claim
  against its sources and against the answer key, fixes problems, and changes
  the status to `reviewed`.
- A topic is `reviewed` only when its lesson **and** all its explanations
  have been checked.

## Checklist before you push

- [ ] `npm run content` ran, and `src/data/content/ca-basic.json` is committed
- [ ] every question of the topic is explained once
- [ ] every claim traces to a listed source
- [ ] no question wording copied
- [ ] `npm run validate` is green

## Study pack

`npm run content` also writes `docs/study-pack/` (one page per module: each
ISED question verbatim with its choices, the correct answer, the "Why" note
and the topic's lesson). Never edit those pages: change `content/` and run
`npm run content`. `npm run content:check` fails if they are out of date.
