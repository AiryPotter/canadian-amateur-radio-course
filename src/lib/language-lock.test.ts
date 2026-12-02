import { describe, it, expect, vi, beforeEach } from 'vitest';

// The lock is module state: each test loads a fresh copy of the module.
describe('edition language lock', () => {
  beforeEach(() => { vi.resetModules(); });

  it('pins the language: setLang is ignored and t() stays English', async () => {
    const i18n = await import('./i18n.js');
    i18n.lockLanguage('en');
    expect(i18n.isLanguageLocked()).toBe(true);
    i18n.setLang('fr');
    expect(i18n.getLang()).toBe('en');
    expect(i18n.t('tab.exam')).toBe('Exam');
  });

  it('keys added after the fork fall back to English in the French dictionary', async () => {
    const i18n = await import('./i18n.js');
    expect(i18n.isLanguageLocked()).toBe(false);
    i18n.setLang('fr');
    expect(i18n.t('tab.exam')).toBe('Examen');
    expect(i18n.t('footer.source')).toBe('Source code and course content on GitHub');
    i18n.setLang('en');
  });
});
