import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import { APP_IDENTITY, ISED_ATTRIBUTION } from '../data/app-config.js';
import { t } from '../lib/i18n.js';

/**
 * Edition footer: what this is, whose questions they are (the attribution the
 * ISED reproduction terms require), and credit to the upstream MIT project.
 * Replaces the upstream RadioBook "read more" promotion.
 */
@customElement('site-footer')
export class SiteFooter extends LitElement {
  static styles = css`
    :host {
      display: block;
      max-width: 780px;
      margin: 0 auto;
      padding: 18px 22px 40px;
      font-family: var(--font-body, system-ui, sans-serif);
      font-size: 12.5px;
      line-height: 1.55;
      color: var(--tl-text-muted, #255665);
    }

    p { margin: 0 0 8px; }

    .guild {
      font-weight: 700;
      color: var(--tl-text, #173847);
    }

    a {
      color: var(--tl-text-muted, #255665);
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 2px;
    }

    a:hover { color: var(--tl-link, #2f5e5b); }
    a:focus-visible { outline: 3px solid var(--tl-navy, #173847); outline-offset: 2px; }
  `;

  protected render() {
    return html`
      <footer aria-label="${t('footer.aria')}">
        <p><span class="guild">${APP_IDENTITY.guild}</span> — ${t('footer.mission')}</p>
        <p class="ised">
          ${t('footer.questions', { title: ISED_ATTRIBUTION.workTitle, author: ISED_ATTRIBUTION.author })}
          ${ISED_ATTRIBUTION.notAffiliated}
          <a href="${ISED_ATTRIBUTION.sourceUrl}" target="_blank" rel="noopener">ISED</a>
        </p>
        <p>
          ${t('footer.code', { upstream: APP_IDENTITY.upstreamName })}
          <a href="${APP_IDENTITY.repoUrl}" target="_blank" rel="noopener">${t('footer.source')}</a>
        </p>
      </footer>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'site-footer': SiteFooter;
  }
}
