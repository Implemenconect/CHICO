/** Header card shown at the top of every inner page (Chico KGL layout). */
import { html, ic } from './lib.js';

/** Icon of the page, guessed from the current address. */
const PAGE_ICONS = [
  [/^\/quem-sou/, 'user'], [/^\/mandato/, 'landmark'], [/^\/noticias/, 'newspaper'], [/^\/denuncias/, 'megaphone'],
  [/^\/acompanhar/, 'search'], [/^\/fale-comigo/, 'chat'], [/^\/redes/, 'share'], [/^\/galeria/, 'image'],
  [/^\/documentos/, 'file'], [/^\/mapa/, 'map'], [/^\/empregos/, 'briefcase'], [/^\/cursos/, 'graduation'],
  [/^\/comercio/, 'store'], [/^\/servicos/, 'grid'], [/^\/busca/, 'search'], [/^\/privacidade/, 'shield'],
];
const pageIcon = () => (PAGE_ICONS.find(([re]) => re.test(location.pathname)) || [, 'star'])[1];

/**
 * @param {string} eyebrow small label above the title
 * @param {string} title page title (h1)
 * @param {string} [intro] one-line description
 * @param {[string, string?][]} [crumbs] breadcrumb trail after "Início": [label, url?]
 */
export const pageHero = (eyebrow, title, intro, crumbs = []) => html`<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="Você está em"><a href="/">${ic('home')} Início</a>${crumbs.map(([l, u]) => html`${ic('chevron')}${u ? html`<a href="${u}">${l}</a>` : html`<span aria-current="page">${l}</span>`}`)}</nav>
    <div class="ph-card">
      <span class="ph-badge" aria-hidden="true">${ic(pageIcon())}</span>
      <div class="ph-text">
        ${eyebrow ? html`<span class="ph-eyebrow">${eyebrow}</span>` : ''}
        <h1>${title}</h1>
        ${intro ? html`<p>${intro}</p>` : ''}
      </div>
      <span class="ph-mark" aria-hidden="true">${ic(pageIcon())}</span>
      <i class="ph-swoosh" aria-hidden="true"></i>
    </div>
  </div>
</section>`;
