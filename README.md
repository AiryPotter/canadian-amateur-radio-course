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
