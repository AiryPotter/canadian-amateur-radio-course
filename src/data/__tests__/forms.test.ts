import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { guideList } from '../course-content.js';

const DIR = 'docs/guides/forms';
const readme = readFileSync(`${DIR}/README.md`, 'utf8');
const flat = readme.replace(/\s+/g, ' ');

describe('ISED forms beside the exam guide (docs/guides/forms)', () => {
  it('every PDF is listed with its size and checksum, and matches them', () => {
    const pdfs = readdirSync(DIR).filter(f => f.endsWith('.pdf')).sort();
    expect(pdfs).toEqual(['ISED-ISDE2381E.pdf', 'ISED-ISDE3841E.pdf']);
    for (const f of pdfs) {
      const row = readme.split('\n').find(l => l.startsWith(`| \`${f}\``));
      expect(row, f).toBeTruthy();
      const [, bytes, sha] = row!.split('|').map(c => c.trim().replace(/`/g, '')).filter(Boolean);
      const buf = readFileSync(`${DIR}/${f}`);
      expect(buf.length, f).toBe(Number(bytes));
      expect(createHash('sha256').update(buf).digest('hex'), f).toBe(sha);
    }
  });

  it('links each form to its official ISED page and states the reuse terms', () => {
    for (const id of ['ised-isde2381', 'ised-isde3841']) {
      expect(readme).toContain(`learn-more/key-documents/forms/${id}-`);
    }
    expect(flat).toContain('not been produced in affiliation with');
    expect(flat).toMatch(/Adobe Acrobat Reader/);
    expect(flat).toContain('Please wait');
    expect(flat).toContain('Firefox');
  });

  it('the exam guide explains both forms and links the official PDFs', () => {
    const book = guideList().find(g => g.id === 'book-your-exam')!;
    expect(book.html).toContain('ISED-ISDE2381E.pdf');
    expect(book.html).toContain('ISED-ISDE3841E.pdf');
    expect(book.html).toContain('become examiners');
    expect(book.html).toContain('docs/guides/forms');
  });
});
