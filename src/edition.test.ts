import { describe, it, expect } from 'vitest';
import { fixture, html } from '@open-wc/testing';
import { APP_BANKS, APP_BANK_IDS, APP_IDENTITY, APP_LANGUAGE, ISED_ATTRIBUTION } from './data/app-config.js';
import { BANKS } from './data/exam-banks.js';
import './components/exam-shell.js';
import './components/site-footer.js';
import type { ExamShell } from './components/exam-shell.js';

/**
 * Guild edition rules (see CLAUDE.md "Scope"): the app ships the Canadian
 * Basic Qualification only, in English, with the ISED attribution the
 * reproduction terms require. Upstream behaviour stays available to the
 * upstream tests through exam-shell's default `banks`.
 */
describe('Guild edition configuration', () => {
  it('ships exactly the Canadian Basic bank, in English', () => {
    expect(APP_BANK_IDS).toEqual(['ca-basic']);
    expect(APP_BANKS.map(b => b.id)).toEqual(['ca-basic']);
    expect(APP_LANGUAGE).toBe('en');
  });

  it('the Canadian Basic bank keeps the official exam rules', () => {
    const basic = APP_BANKS[0]!;
    expect(basic.questionCount).toBe(984);
    expect(basic.examLength).toBe(100);
    expect(basic.passPercent).toBe(70);
    expect(basic.honoursPercent).toBe(80);
    expect(basic.sections).toHaveLength(100);
  });

  it('every app bank exists in the upstream registry', () => {
    for (const b of APP_BANKS) expect(BANKS).toContain(b);
  });

  it('names the ISED work, its author and the no-endorsement statement', () => {
    expect(ISED_ATTRIBUTION.workTitle).toBe(
      'Basic Qualification Question Bank for Amateur Radio Operator Certificate Examinations',
    );
    expect(ISED_ATTRIBUTION.author).toContain('Innovation, Science and Economic Development Canada');
    expect(ISED_ATTRIBUTION.notAffiliated).toMatch(/not been produced in affiliation with, or with the endorsement of, the Government of Canada/);
  });
});

describe('exam-shell as the edition renders it', () => {
  it('with APP_BANKS: Canadian Basic is selected and no bank chooser is offered', async () => {
    const el = await fixture<ExamShell>(html`<exam-shell .banks="${APP_BANKS}"></exam-shell>`);
    await el.updateComplete;
    expect(el.bank.id).toBe('ca-basic');
    expect(el.shadowRoot!.querySelector('select.bank-chooser')).toBeNull();
    expect(el.shadowRoot!.textContent).toContain(APP_IDENTITY.name);
    expect(el.shadowRoot!.textContent).toContain('ISED Basic question bank');
  });

  it('a stored non-edition bank (e.g. us-tech) is ignored', async () => {
    const el = await fixture<ExamShell>(html`<exam-shell .banks="${APP_BANKS}"></exam-shell>`);
    await el.progress.setSetting('bank', 'us-tech');
    const el2 = await fixture<ExamShell>(html`<exam-shell .banks="${APP_BANKS}"></exam-shell>`);
    el2.progress = el.progress;
    await new Promise(r => setTimeout(r, 30));
    await el2.updateComplete;
    expect(el2.bank.id).toBe('ca-basic');
  });
});

describe('site-footer', () => {
  it('shows the Guild, the ISED attribution and the upstream credit', async () => {
    const el = await fixture(html`<site-footer></site-footer>`);
    const text = el.shadowRoot!.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain(APP_IDENTITY.guild);
    expect(text).toContain(ISED_ATTRIBUTION.workTitle);
    expect(text).toContain('not been produced in affiliation with');
    expect(text).toContain(APP_IDENTITY.upstreamName);
    const hrefs = [...el.shadowRoot!.querySelectorAll('a')].map(a => a.getAttribute('href'));
    expect(hrefs).toContain(APP_IDENTITY.repoUrl);
  });
});
