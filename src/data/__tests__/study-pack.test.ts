import { describe, it, expect } from 'vitest';
import { Marked } from 'marked';
import { buildStudyPack, escapeMd, anchor, STUDY_DIR, LETTERS } from '../../../scripts/study-pack.js';
import { BASIC_MODULES } from '../official-structure.js';
import bankJson from '../banks/ca-basic.json';

interface Q { id: string; section: string; question: string; choices: string[]; correctIndex: number; question_fr?: string }
const bank = bankJson as unknown as Q[];
const pack = buildStudyPack('.');
const marked = new Marked({ gfm: true, async: false });
const textOf = (md: string) => {
  const div = document.createElement('div');
  div.innerHTML = marked.parse(md) as string;
  return div.textContent!.replace(/\s+/g, ' ').trim();
};

describe('study pack (docs/study-pack)', () => {
  it('has an index and one page per official module', () => {
    expect([...pack.keys()].sort()).toEqual(
      [`${STUDY_DIR}/README.md`, ...BASIC_MODULES.map(m => `${STUDY_DIR}/${m.code}.md`)].sort(),
    );
  });

  it('contains every ISED question exactly once, verbatim, with its answer and a Why note', () => {
    for (const m of BASIC_MODULES) {
      const page = pack.get(`${STUDY_DIR}/${m.code}.md`)!;
      for (const q of bank.filter(x => x.section.startsWith(m.code + '-'))) {
        const blocks = page.split(`**${q.id}.** `);
        expect(blocks.length, q.id).toBe(2);
        const block = blocks[1]!.split(/\n\*\*B-\d{3}-\d{3}-\d{3}\.\*\* |\n\[Back to contents\]/)[0]!;
        const lines = block.split('\n');
        expect(textOf(lines[0]!), `${q.id} question`).toBe(q.question.replace(/\s+/g, ' ').trim());
        q.choices.forEach((c, i) => {
          const line = lines.find(l => l.startsWith(`- **${LETTERS[i]}.** `))!;
          expect(line, `${q.id} choice ${LETTERS[i]}`).toBeTruthy();
          const shown = textOf(line.replace(/^- /, '').replace(' ✅ **correct answer**', ''));
          expect(shown, `${q.id} choice ${LETTERS[i]}`).toBe(`${LETTERS[i]}. ${c}`.replace(/\s+/g, ' ').trim());
          expect(line.includes('✅'), `${q.id} mark ${LETTERS[i]}`).toBe(i === q.correctIndex);
        });
        expect(block).toContain(`**Answer: ${LETTERS[q.correctIndex]}.**`);
        expect(block).toContain('> **Why:**');
      }
    }
  });

  it('is English only and carries the ISED attribution', () => {
    const all = [...pack.values()].join('\n');
    expect(all).not.toContain(bank[0]!.question_fr!);
    for (const page of pack.values()) {
      expect(page).toContain('Innovation, Science and Economic Development Canada (ISED)');
      expect(page).toContain('has not been produced in affiliation with');
      expect(page.startsWith('<!-- GENERATED')).toBe(true);
    }
  });

  it('every contents link points at a heading on the same page', () => {
    for (const m of BASIC_MODULES) {
      const page = pack.get(`${STUDY_DIR}/${m.code}.md`)!;
      const anchors = new Set([...page.matchAll(/^## (.+)$/gm)].map(x => anchor(x[1]!)));
      const links = [...page.matchAll(/\]\(#([^)]+)\)/g)].map(x => x[1]!);
      expect(links.length).toBeGreaterThan(m.topics);
      for (const l of links) expect(anchors.has(l), `${m.code} #${l}`).toBe(true);
    }
  });

  it('escapes Markdown so special characters show exactly as written', () => {
    const tricky = 'Use <b>tags</b>, *stars*, _under_, `ticks`, a | pipe, [brackets] & #hash \\ back';
    expect(textOf(escapeMd(tricky))).toBe(tricky);
  });

  it('builds GitHub-style anchors', () => {
    expect(anchor("B-001-012: No payment, and keeping other people's messages private"))
      .toBe('b-001-012-no-payment-and-keeping-other-peoples-messages-private');
  });
});
