# Verified facts

_Checked 2026-12-02 against official ISED sources and ISED's own data file.
Re-check before every release. If anything else in this repository (including
the original Gemini/Copilot planning documents) disagrees with this page, this
page wins until a newer official source says otherwise. Update the date when
you re-verify._

## The Basic exam

| Fact | Value | Source |
|---|---|---|
| Question bank in force | effective **2025-07-15** (released 2025-01-27) | ISED Amateur Radio Exam Generator page; RAC news |
| Later edition | a PDF edition dated **2025-08-26** exists | ISED question bank PDF |
| Exam length | **100 questions**, **one drawn from each of 100 topics** | RIC-3 §5.1 |
| Pass mark | **70%** | RIC-3 §5.1 |
| Honours | **80% or more** overall; **no per-module minimum** | RIC-3 §5.1 |
| Time limit | **none set**; most candidates finish within ~1 hour, normally ≤ 2 hours | RIC-3 §5.4 |
| Reference sheets | ISED publishes a **labelled** formula and block-diagram set for study, and an identical **unlabelled** set usable **during** the exam | ISED Amateur Radio Exam Generator page |
| Virtual exams | formalized in RIC-1 Issue 8 (May 2025): one-on-one video, photo ID, emailed answer sheet, camera and microphone on throughout | RIC-1 §7.2.1 (checked 2026-12-03) |
| Exam aids | closed book except the unlabelled ISED sheet; calculators allowed if they can't store formulas or text | RIC-1 §7.2 (checked 2026-12-03) |
| Reference sheet files | exam sheet SHA-256 `e4e6a0ec…93ae9` (5 pages), training sheet `2e0bf5e3…1a831e` (7 pages), both Version 1 (May 2025) | ISED Downloads ZIP (downloaded 2026-12-03) |
| RIC-3 | Issue 5, March 2022 (the 2025-07-15 date is the bank's, not RIC-3's) | ISED documents list |

## Questions per module

The topic count per module **is** the number of questions per module on every
exam.

| Module | Official title (RIC-3 syllabus) | On each exam (= topics) | In the bank |
|---|---|---|---|
| B-001 | Regulations and Policies | 25 | 199 |
| B-002 | Operating and Procedures | 9 | 99 |
| B-003 | Station Assembly, Practice and Safety | 21 | 199 |
| B-004 | Circuit Components | 6 | 63 |
| B-005 | Basic Electronics and Theory | 13 | 142 |
| B-006 | Feedlines and Antenna Systems | 13 | 140 |
| B-007 | Radio Wave Propagation | 8 | 87 |
| B-008 | Interference and Suppression | 5 | 55 |
| **Total** | | **100** | **984** |

Counted from ISED's `amat_basic_quest_delim.txt` (984 rows, every row with 11
fields and full French text). The count matches the RIC-3 syllabus.

## The official data file

- URL: `https://apc-cap.ic.gc.ca/datafiles/amat_basic_quest.zip` contains
  `amat_basic_quest_delim.txt`.
- **Semicolon-delimited**, UTF-8, CRLF line endings, one header row,
  **11 fields**: `question_id; question_english; correct_answer_english;
  incorrect_answer_1..3_english; question_french; correct_answer_french;
  incorrect_answer_1..3_french`.
- **The correct answer is always field 3.** There is no A–D key, so the app
  shuffles the answers. `scripts/parse-ca.ts` uses a deterministic,
  ID-seeded order.

## Privileges (RIC-3 Issue 5, §4.5)

- **Basic:** all amateur bands **above 30 MHz**; **250 W DC input**; may
  assemble only **commercially available transmitter kits of professional
  design** (no home-made transmitters); may reprogram radios but not modify
  their circuits.
- **Basic with Honours:** adds all bands **below 30 MHz** (HF). Nothing else.
- **Advanced:** **1000 W DC input**; may build and modify transmitters, set up
  repeaters and club stations, and remotely control stations.
- **Morse code:** all bands, when held with Basic.

## Licensing of the bank

See [LEGAL_AND_LICENSING.md](../LEGAL_AND_LICENSING.md). In short:
non-commercial, unaltered, attributed copies are allowed. Commercial
distribution and any revision, adaptation or translation need ISED's written
permission. We found no evidence that the bank is under the Open Government
Licence.

## Corrections to the original planning documents

| The plans said | Verified |
|---|---|
| Exam split 18/13/7/7/18/14/11/12 | **25/9/21/6/13/13/8/5** |
| Pipe-delimited file with an A–D answer key | Semicolon-delimited, EN+FR, correct answer first |
| 120-minute hard timer | No official limit |
| Honours lets you build homebrew transmitters | Advanced only |
| Bank is under the Open Government Licence | ISED non-commercial terms |
| "RIC-3 July 15, 2025 revision" | RIC-3 is Issue 5 (2022); 2025-07-15 is the bank date |
| Per-module honours minimums | Honours = 80% overall |
| "QUEREDO" emergency term | Not a procedure word (MAYDAY / PAN PAN / SÉCURITÉ) |
| React + Zustand stack | This repository builds on the Tartanleaf trainer: Lit + TypeScript + Vite + idb |

## Notes from the code audit (2026-12-02)

- Upstream's mock-exam sampler allocates questions in proportion to topic
  size. For the current bank this happens to give exactly one question per
  topic (0 topics skipped or doubled in 200 seeded exams). Since Push 2,
  "one per topic" is an explicit rule (`oneQuestionPerSection` in
  `src/data/exam-banks.ts`), with tests that include an uneven-size bank.
- 2026-12-02: ISED's current download is byte-identical to the shipped copy
  (SHA-256 `34c7cd79…284f`, recorded in `data/manifest.json`). ISED
  regenerates the zip daily, so its date changes while the content stays the
  same. `.github/workflows/ised-watch.yml` re-checks weekly.

## Bank items whose facts have changed (checked 2026-12-02)

The bank stays as ISED wrote it. Lessons keep the keyed answer and add a
dated note.

- **B-002-009-011 (CHU).** The NRC ended CHU's shortwave time broadcasts on
  June 22, 2026
  (https://nrc.canada.ca/en/certifications-evaluations-standards/canadas-official-time/nrc-shortwave-station-broadcasts-chu).
- **B-001-023 (CPC-2-0-03).** Lessons follow issue 6 (July 2022). In 2026 ISED
  consulted on changes (DGSO-001-26). Re-check the lessons when a new issue
  is published.

## Release re-check (2026-12-03, v1.0.0)

Live ISED bank and reference sheets match their recorded checksums. Current
issues: RBR-4 Issue 3 (July 2022), RIC-3 Issue 5 (March 2022), RIC-1 Issue 8
(May 2025), RIC-9 Issue 2 (Provisional, 2005), CPC-2-0-03 Issue 6 (July
2022), EMCAB-2 Issue 1 (1994), RSS-210 Issue 11 (June 2024), Safety Code 6
(2015).

## Exam process and links (checked 2026-12-05)

- The official exam is given by an accredited examiner; ISED's exam
  generator is "a learning aid for prospective amateurs and administrative
  tool for accredited examiners" (ISED certificate services home page,
  modified 2026-11-10). Examiner search: *Accredited examiners* page.
- **Print-from-home certificates (notice dated 2026-10-28):** the Amateur
  Radio Service Centre no longer prints and mails certificates; you
  download a PDF from your web profile. "Account" is now "web profile".
- New amateurs: examiner submits scores → emailed authentication key → web
  profile → *New amateur application* (Amateurs and clubs page, modified
  2026-10-28).
- *Radiocommunication Act*: current to 2026-11-12, last amended 2026-11-01.
  s. 9(1)(a)–(b) and s. 10(1) (individual: up to $5,000 and/or one year)
  re-checked and unchanged. The content of the 2026-11-01 amendment was not
  reviewed section by section; see docs/STATUS.md.
- *Radiocommunication Regulations*: current to 2026-11-12, last amended
  2021-04-01.
- RIC-66 (district offices), issued 2018-08-30, page modified 2026-09-21.
  Linked only; no addresses or numbers are copied into this repository.

## ISED amateur forms and publications (checked 2026-12-07)

ISED's amateur *Publications* page (modified 2025-07-15) lists RIC-1
(Issue 8), RIC-3 (Issue 5), RIC-9 (Issue 2, provisional), RBR-3 (Issue 1,
September 2007), RBR-4 (Issue 3) and two forms:

- **ISED-ISDE2381**, Application and Report for Amateur Radio Operator
  Certificate and Call Sign. Form page modified 2010-05-16; PDF created
  2016-06-29; 91,174 bytes; SHA-256 `a909ca61…a600`.
- **ISED-ISDE3841** (2022/01), Accredited Amateur Examiner Application
  Form. Form page modified 2022-03-21; 85,921 bytes; SHA-256 `a111ef2e…2a1f`.
  RIC-1 s. 4.1: attach it, signed, when applying online for accreditation,
  or send it to the ARSC; s. 4.4: also used for renewal. Examiners need
  Basic, Morse code (5 wpm) and Advanced, and must be 18+ (s. 3.2).

Both are dynamic XFA forms (`NeedsRendering` true), encrypted with an empty
open password, and carry Adobe usage rights (UR3). The ordinary PDF page is
only a "Please wait…" placeholder. Checked 2026-12-07: pdf.js (Firefox's
viewer) renders both (`isPureXfa`); Firefox enabled XFA in release 93.
ISED-ISDE2381E's XFA template (read 2026-12-07): request types New,
Re-examination, Advanced, Morse Code, Address Change, Additional Call Sign,
Reinstate a Certificate; applicant details and three call sign choices; an
"Examiner use only" block (scores, examiner number). It is dated 2016/06 and
still names Industry Canada and an older ARSC email address.

## US identification rule for Canadian visitors (checked 2026-12-03)

47 CFR 97.119(g): a station operating in the US under reciprocal authority
puts the US letter-numeral location indicator **before** its home call sign,
except that for a licence granted by Canada the indicator goes **after** the
call sign. At least once per intercommunication it also gives its location
by city and state (or commonwealth or possession). Checked against the
official GPO annual edition (CFR 2014, title 47 vol. 5, s. 97.119) and the
current text, whose amendment history ends at 75 FR 78171 (Dec. 15, 2010),
so the 2014 official text is still current. 97.119(c): an indicator is
separated by a slant or a word meaning one. This resolves the open warning
from the Phase 6 review of B-001-021 (docs/reviews/B-001.md): the exam's
keyed format (call sign, "portable"/"mobile", US prefix) agrees with the US
rule, and the lesson now cites it.

## Sources

- ISED Amateur Radio Exam Generator: https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/amateur-radio-exam-generator
- RIC-3, Information on the Amateur Radio Service: https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/radiocom-information-circulars-ric/ric-3-information-amateur-radio-service
- ISED copyright terms: https://ised-isde.canada.ca/site/ised/en/node/44
- ISED downloads (question banks, examiner list): https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/node/5
