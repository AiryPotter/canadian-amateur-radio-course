import './styles/tokens.css';
import { render } from 'lit';
import { html } from 'lit';
import { applyInitialThemeMode } from './lib/theme.js';
import { lockLanguage } from './lib/i18n.js';
import { APP_BANKS, APP_LANGUAGE } from './data/app-config.js';
import { CA_BASIC } from './data/exam-banks.js';
import { attachCourseContent } from './data/course-content.js';
import './components/exam-shell.js';

// theme first: the stored theme-button preference, otherwise the OS preference applies.
applyInitialThemeMode();

// This edition ships one interface language (see src/data/app-config.ts).
lockLanguage(APP_LANGUAGE);

// Guild explanations ride beside the verbatim ISED questions (content/).
attachCourseContent(CA_BASIC);

const app = document.querySelector<HTMLElement>('#app');

if (app) {
  // Only the edition's banks are offered (Canadian Basic).
  render(html`<exam-shell .banks="${APP_BANKS}" .edition="${true}"></exam-shell>`, app);
}
