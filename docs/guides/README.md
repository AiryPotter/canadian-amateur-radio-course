# Practical guides

Short guides for the steps around the exam. Each guide is also shown in the
app's **Guides** tab: `npm run content` compiles them into
`src/data/content/ca-basic.json`.

| Guide | What it covers |
|---|---|
| [Booking your exam](book-your-exam.md) | Finding an accredited examiner, virtual exams, what's allowed, accessibility, retests |
| [Field radios](field-radios.md) | FRS/GMRS versus amateur radio, budget handhelds, what to carry |
| [After you pass](after-you-pass.md) | Certificate and call sign, first contact, clubs, what's next |

Rules (checked by `npm run content:check`): front matter with `id`, `title`,
`order`, `summary`, `checked` (the date the facts were last verified) and at
least one https source; Markdown only; never store examiner names, emails or
phone numbers. Link to ISED's live examiner search instead. Re-check every
guide's facts before each release and update `checked`.
