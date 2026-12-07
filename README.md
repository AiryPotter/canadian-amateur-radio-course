# Canadian Amateur Radio Course

**Open Source Canadian Amateur's Radio Operator Guild**

[![Validate](https://github.com/AiryPotter/canadian-amateur-radio-course/actions/workflows/validate.yml/badge.svg)](https://github.com/AiryPotter/canadian-amateur-radio-course/actions/workflows/validate.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-lightgrey.svg)](LICENSE-CONTENT.md)

A free, open-source course and offline study app for the **Amateur Radio
Operator Certificate with Basic Qualification**, the Canadian amateur ("ham")
radio exam set by Innovation, Science and Economic Development Canada (ISED).

Our aim is more Canadian radio amateurs. Anyone should be able to **learn** the
material, **keep** it, and **rehearse** the real exam using ISED's official
questions, at no cost and with no account.

> ✅ **Status: v1.1.0.** All 100 topic lessons and 984 explanations are
> written and independently fact-checked, with three practical guides and
> ISED's reference sheets. Use it online at
> **https://airypotter.github.io/canadian-amateur-radio-course/**, or install
> it and study offline. See the [roadmap](docs/ROADMAP.md) for what's next.
> Current state and open items: [docs/STATUS.md](docs/STATUS.md).

## How to take the exam (start here)

The official exam is given by an **ISED-accredited examiner**, in person or
by video. There is **no self-serve official exam online**; ISED's online
exams are for practice. Step-by-step instructions are in
[docs/guides/book-your-exam.md](docs/guides/book-your-exam.md), which is
also Step 1 on the app's **Start here** tab.

| You want to… | Official ISED page |
|---|---|
| Find an examiner near you | [Accredited examiners](https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/accredited-examiners) → *Accredited examiner search* |
| Take a practice exam online (not official) | [Amateur radio exam generator](https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/amateur-radio-exam-generator) → *Basic practice exam* |
| See all the official questions | [Amateur radio exam generator](https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/amateur-radio-exam-generator) → *Print all basic questions* (PDF). In this repo: the **[study pack](docs/study-pack/README.md)** (each question with its answer and our explanation) |
| Get the reference sheet allowed in the exam | Same page → *Reference Material for Amateur Radio Exam – Basic Qualification*; also in [`public/reference/`](public/reference/) |
| Read the rules examiners follow | [RIC-1, Guide for Examiners](https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/radiocom-information-circulars-ric/ric-1-guide-examiners-accredited-conduct-examinations-amateur-radio-operator-certificates) |
| Ask ISED about exams or certificates | [Amateur Radio Service Centre](https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/contact-us) · [District offices (RIC-66)](https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/radiocom-information-circulars-ric/ric-66-addresses-and-telephone-numbers-district-offices) |
| See ISED's amateur forms and publications | [Forms folder](docs/guides/forms/README.md): ISED-ISDE2381 (certificate application and report) and ISED-ISDE3841 (examiner application), with RIC-1, RIC-3, RIC-9, RBR-3 and RBR-4 |
| Apply for your certificate after you pass | [Amateurs and clubs](https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/amateurs-and-clubs) (see [After you pass](docs/guides/after-you-pass.md)) |

## What you get

- **All 984 official ISED Basic questions**, reproduced word for word from
  ISED's July 2025 bank.
- **Mock exams built like the real one:** 100 questions, one from each of the
  100 exam topics. 70% passes; 80% or more earns **Basic with Honours**,
  which adds HF (below 30 MHz).
- **Topic practice** with instant feedback, and **spaced review** that brings
  back the questions you miss.
- **Plain-language lessons and explanations** for all 100 topics and all
  984 questions, fact-checked against official sources (see
  [content/](content/)).
- **Study pack:** [one readable page per exam module](docs/study-pack/README.md)
  with every question, its choices, the correct answer, our explanation and
  the lesson, generated from ISED's bank so the wording is exact.
- **For study groups and instructors:** a 6-character group code gives
  everyone the same practice paper, and an instructor can print that paper
  and its answer key straight from the Exam tab. Practice papers are not
  official ISED exams.
- **Practical guides:** booking your exam, field radios, and what to do
  after you pass. ISED's two reference sheets are included.
- **Three ways to study:** a guided course, question-first drilling (with a
  "missed questions" drill), or test-first with a personal study plan.
- **Works offline** and installs on phones and computers.
- **No accounts, no ads, no tracking.** Your progress stays on your device;
  save it to a backup file to keep a copy or move to another device.

## The exam at a glance

| Module | Topic | Questions on the exam |
|---|---|---|
| B-001 | Regulations and Policies | 25 |
| B-002 | Operating and Procedures | 9 |
| B-003 | Station Assembly, Practice and Safety | 21 |
| B-004 | Circuit Components | 6 |
| B-005 | Basic Electronics and Theory | 13 |
| B-006 | Feedlines and Antenna Systems | 13 |
| B-007 | Radio Wave Propagation | 8 |
| B-008 | Interference and Suppression | 5 |

Facts in this repository are checked against official sources. See
[docs/VERIFIED_FACTS.md](docs/VERIFIED_FACTS.md).

## Use it

- **Web app:** https://airypotter.github.io/canadian-amateur-radio-course/
  _(goes live once GitHub Pages is switched on for this repository)_
- **Run it yourself:**

```bash
npm install
npm run dev        # http://localhost:5173/canadian-amateur-radio-course/
npm run validate   # typecheck + build + tests
```

Build for a different host path with `BASE_PATH=/ npm run build`.

## Help build it

Lessons, explanations, fact-checks and code are all welcome. Start with
[CONTRIBUTING.md](CONTRIBUTING.md). The project's working rules, for people
and AI assistants alike, are in [CLAUDE.md](CLAUDE.md).

## References

Official sources used in the lessons, guides and checks. Each lesson lists
the exact sections it relies on; check dates are in
[docs/VERIFIED_FACTS.md](docs/VERIFIED_FACTS.md). Editions as checked on
2026-12-05.

**Legislation (Government of Canada, Justice Laws Website)**

1. *Radiocommunication Act*, R.S.C. 1985, c. R-2 (current to 2026-11-12). https://laws-lois.justice.gc.ca/eng/acts/R-2/FullText.html
2. *Radiocommunication Regulations*, SOR/96-484 (current to 2026-11-12). https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-484/FullText.html

**Innovation, Science and Economic Development Canada (ISED)**

3. ISED. (2025). *Basic Qualification Question Bank for Amateur Radio Operator Certificate Examinations* (in force 2025-07-15). https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/downloads
4. ISED. (2025, May). *Reference Material for Amateur Radio Exam – Basic Qualification* (Version 1). https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/amateur-radio-exam-generator
5. ISED. (2022, July). *RBR-4: Standards for the Operation of Radio Stations in the Amateur Radio Service* (Issue 3). https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/regulations-reference-rbr/rbr-4-standards-operation-radio-stations-amateur-radio-service
6. ISED. (2022, March). *RIC-3: Information on the Amateur Radio Service* (Issue 5). https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/radiocom-information-circulars-ric/ric-3-information-amateur-radio-service
7. ISED. (2025, May). *RIC-1: Guide for Examiners Accredited to Conduct Examinations for Amateur Radio Operator Certificates* (Issue 8). https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/radiocom-information-circulars-ric/ric-1-guide-examiners-accredited-conduct-examinations-amateur-radio-operator-certificates
8. ISED. (2005, October). *RIC-9: Call Sign Policy and Special Event Prefixes* (Issue 2, provisional). https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/radiocom-information-circulars-ric/ric-9-call-sign-policy-and-special-event-prefixes
9. ISED. (2007, September). *RBR-3: Technical Requirements Respecting Identification of Radio Stations* (Issue 1). https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/official-publications/information/regulations-reference-rbr/rbr-3-technical-requirements-respecting-identification-radio-stations
10. ISED. (2016). *ISED-ISDE2381: Application and Report for Amateur Radio Operator Certificate and Call Sign* [Form]. https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/learn-more/key-documents/forms/ised-isde2381-application-and-report-amateur-radio-operator-certificate-and-call-sign
11. ISED. (2022, January). *ISED-ISDE3841: Accredited Amateur Examiner Application Form* [Form]. https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/learn-more/key-documents/forms/ised-isde3841-accredited-amateur-examiner-application-form
12. ISED. (2018). *RIC-66: Addresses and Telephone Numbers of District Offices*. https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/radiocom-information-circulars-ric/ric-66-addresses-and-telephone-numbers-district-offices
13. ISED. (2022, July). *CPC-2-0-03: Radiocommunication and Broadcasting Antenna Systems* (Issue 6). https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/learn-more/key-documents/procedures/client-procedures-circulars-cpc/cpc-2-0-03-radiocommunication-and-broadcasting-antenna-systems
14. ISED. (1994). *EMCAB-2: Criteria for Resolution of Immunity Complaints Involving Fundamental Emissions of Radiocommunications Transmitters* (Issue 1). https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/safety-and-compliance/electromagnetic-compatibility-advisory-bulletins-emcab/emcab-2-criteria-resolution-immunity-complaints-involving-fundamental-emissions-radiocommunications
15. ISED. (2024, June). *RSS-210: Licence-Exempt Radio Apparatus: Category I Equipment* (Issue 11). https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/devices-and-equipment/radio-equipment-standards/radio-standards-specifications-rss/rss-210-licence-exempt-radio-apparatus-category-i-equipment
16. ISED. *Spectrum Management and Telecommunications* (home page). https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en
17. ISED. *Amateur radio operator certificate services* (exam generator, accredited examiners, FAQ, Amateur Radio Service Centre). https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en

**Health Canada**

18. Health Canada. (2015). *Safety Code 6: Limits of Human Exposure to Radiofrequency Electromagnetic Energy in the Frequency Range from 3 kHz to 300 GHz*. https://www.canada.ca/en/health-canada/services/publications/health-risks-safety/limits-human-exposure-radiofrequency-electromagnetic-energy-range-3-300.html

**International**

19. International Telecommunication Union. (2024). *Radio Regulations* (2024 edition). https://www.itu.int/pub/R-REG-RR-2024
20. ITU-R. (1995). *Recommendation M.1172: Miscellaneous abbreviations and signals to be used for radiocommunications in the maritime mobile service*. https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1172-0-199510-I!!PDF-E.pdf
21. ITU-R propagation recommendations (cited in the B-007 lessons): [P.368](https://www.itu.int/rec/R-REC-P.368/en), [P.453](https://www.itu.int/rec/R-REC-P.453/en), [P.531](https://www.itu.int/rec/R-REC-P.531/en), [P.533](https://www.itu.int/rec/R-REC-P.533/en), [P.534](https://www.itu.int/rec/R-REC-P.534/en), [P.1239](https://www.itu.int/rec/R-REC-P.1239/en).
22. United States. *47 CFR 97.119, Station identification* (cited in B-001-021 for operating in the US). https://www.ecfr.gov/current/title-47/chapter-I/subchapter-D/part-97/subpart-B/section-97.119

Open textbooks and other public references used for the technical topics
(for example OpenStax, NOAA, NIST and CCOHS) are cited in the lessons
themselves.

## Licences and credits

| What | Licence |
|---|---|
| Code | [MIT](LICENSE) |
| Course content (`content/`, `docs/guides/`) | [CC BY 4.0](LICENSE-CONTENT.md) |
| ISED question bank | Crown copyright, reproduced under ISED's non-commercial terms. See [LEGAL_AND_LICENSING.md](LEGAL_AND_LICENSING.md). |

**Exam questions:** _Basic Qualification Question Bank for Amateur Radio
Operator Certificate Examinations_, Innovation, Science and Economic
Development Canada (ISED). This is a copy of an official work that is
published by the Government of Canada. It has not been produced in
affiliation with, or with the endorsement of, the Government of Canada.

**Built on** the [Tartanleaf Ham Exam Trainer](https://github.com/gregweir/HamExamTrainer)
by Greg Weir / Tartanleaf (MIT). Its full commit history is preserved here.
Upstream design notes are in [`docs/upstream/`](docs/upstream/).

_This app is a study aid. It is not an examination and does not grant any
qualification. Exams are administered by ISED-accredited examiners._
