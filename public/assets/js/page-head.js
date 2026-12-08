/** Plain editorial header shown at the top of every inner page (Chico KGL layout). */
import { html, ic } from './lib.js';

/**
 * @param {string} eyebrow small label above the title
 * @param {string} title page title (h1)
 * @param {string} [intro] one-line description
 * @param {[string, string?][]} [crumbs] breadcrumb trail after "Início": [label, url?]
 */
export const pageHero = (eyebrow, title, intro, crumbs = []) => html`<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="Você está em"><a href="/">Início</a>${crumbs.map(([l, u]) => html`${ic('chevron')}${u ? html`<a href="${u}">${l}</a>` : html`<span aria-current="page">${l}</span>`}`)}</nav>
    <div class="ph-text">
      ${eyebrow && eyebrow !== title ? html`<span class="ph-eyebrow">${eyebrow}</span>` : ''}
      <h1>${title}</h1>
      ${intro ? html`<p>${intro}</p>` : ''}
    </div>
  </div>
</section>`;
