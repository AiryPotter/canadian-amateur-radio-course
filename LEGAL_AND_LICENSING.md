# Legal and licensing

_Plain-language summary. This is not legal advice._

This project aims to be usable by anyone, for any lawful purpose. Everything
the Guild writes is openly licensed. The official exam questions belong to the
Government of Canada and come with their own terms, which this project follows
and cannot change.

## The three layers

| Layer | Where | Terms | Commercial use? |
|---|---|---|---|
| **Code** | `src/`, `scripts/`, config, workflows, and docs not listed below | [MIT](LICENSE): © Tartanleaf and © Guild contributors | ✅ Yes, keep the copyright notice |
| **Course content** | `content/`, `docs/guides/` | [CC BY 4.0](LICENSE-CONTENT.md) | ✅ Yes, with credit |
| **ISED question bank** | `data/raw/ca/`, generated `src/data/banks/ca-*.json`, and the questions as shown in the app | Crown copyright, [ISED terms](https://ised-isde.canada.ca/site/ised/en/node/44) | ❌ Not without ISED's written permission |

## The ISED question bank

**Work:** _Basic Qualification Question Bank for Amateur Radio Operator
Certificate Examinations_. **Author organization:** Innovation, Science and
Economic Development Canada (ISED). Source:
https://apc-cap.ic.gc.ca/datafiles/amat_basic_quest.zip

ISED's copyright page (checked 2026-12-02) allows **non-commercial
reproduction without permission** when you:

1. take care that the copy is accurate;
2. give the complete title of the work and the author organization;
3. say that it is a copy of an official work published by the Government of
   Canada, and that it was not produced in affiliation with, or with the
   endorsement of, the Government of Canada;
4. reproduce it **as is, without alterations**.

ISED's **written permission is always required** for:

- **commercial** distribution;
- any **revision, adaptation or translation** of the work.

ISED defines non-commercial as for your own purposes, or distribution at large
where no fees whatsoever are charged.

### How this project complies

- **Verbatim only.** `scripts/parse-ca.ts` splits ISED's delimited file and
  never rewrites a string. A round-trip test rebuilds every raw line
  byte-for-byte. The only change is the order the four answers are shown in,
  which is presentation, not wording.
- **Attribution** appears in the app footer, [`NOTICE`](NOTICE),
  [`data/raw/SOURCES.md`](data/raw/SOURCES.md) and here.
- **Not affiliated.** The required statement appears in the app footer. This
  project is a community effort and is not endorsed by ISED.
- **Our words stay separate.** Lessons and explanations live in `content/`,
  keyed by question ID. They never edit, paraphrase into, or replace a
  question's text, choices or answer.
- **Free of charge.** The app and repository are free. Nothing here is sold.

### What this means if you reuse this repository

- You may use, change and sell **our code** (MIT) and **our course content**
  (CC BY 4.0).
- If you distribute the **ISED question bank** commercially, or change or
  translate it, you need ISED's written permission. ISED has an online
  application process for this. A fork that drops `data/raw/ca/` and the
  generated bank files has no ISED material left in it.

## Required statement (copy this wherever the questions appear)

> Exam questions: _Basic Qualification Question Bank for Amateur Radio
> Operator Certificate Examinations_, Innovation, Science and Economic
> Development Canada (ISED). This is a copy of an official work that is
> published by the Government of Canada. It has not been produced in
> affiliation with, or with the endorsement of, the Government of Canada.

## ISED reference sheets

`public/reference/` holds unaltered copies of ISED's two Basic reference
sheets (the unlabelled exam sheet and the labelled training sheet), which the
app links to and caches for offline use. They are copies of official works
published by the Government of Canada, reproduced for non-commercial use under
the same terms as the question bank above, and they were not produced in
affiliation with, or with the endorsement of, the Government of Canada.
Titles, version, source and checksums: `public/reference/README.md`.

## Other notices

- The upstream **Tartanleaf Ham Exam Trainer** is MIT-licensed:
  https://github.com/gregweir/HamExamTrainer. Its copyright line is kept in
  [`LICENSE`](LICENSE) as the MIT licence requires.
- The **US NCVEC pools** carried in the codebase are public domain (packaged
  under Apache-2.0). This edition's app does not show them, and the
  production build leaves them out of the download.
- **Privacy:** the app has no accounts, analytics, ads or server. Progress
  stays in your browser's storage on your device.
- **No personal data in this repository:** examiner names, emails and phone
  numbers are never committed. The app links to ISED's official examiner
  search instead.
