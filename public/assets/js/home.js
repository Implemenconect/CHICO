import {
  html, ic, render, api, safeHref, state, fmtDate, countUp, reveal, socialRow, instagramFeed, MANDATE_LABELS,
} from './lib.js';
import { jobCard, courseCard, bizCard, postCard, empty } from './cards.js';
import { mountMap } from './map.js';
import { mountCarousels } from './carousel.js';
import {
  bannerSec, quickSec, aboutSec, newsSec, reportSec,
} from './home-sections.js';

const head = (sec, link, linkLabel) => html`<div class="sec-head reveal">
  <div><span class="eyebrow"><span class="tricolor"></span>${sec.eyebrow || ''}</span><h2>${sec.title}</h2>${sec.subtitle ? html`<p>${sec.subtitle}</p>` : ''}</div>
  ${link ? html`<a class="link-arrow" href="${link}">${linkLabel} ${ic('arrow')}</a>` : ''}
</div>`;

/** "Ação em destaque": the most recent mandate item flagged as featured in the panel. */
function spotlightSec(sec, d) {
  const m = d.spotlight;
  if (!m) return '';
  const photo = (m.images || [])[0];
  const typeLabel = (MANDATE_LABELS[m.type] || [])[1] || '';
  return html`<section class="section dark" id="mandato">
    <div class="wrap">${head({ ...sec, eyebrow: 'Trabalho legislativo' }, '/mandato', 'Ver todas as ações')}
      <article class="spotlight reveal">
        ${photo ? html`<a class="spotlight-photo" href="/mandato/${m.slug}" tabindex="-1" aria-hidden="true"><img src="${safeHref(photo.url)}" alt="" loading="lazy" decoding="async" width="1200" height="800"></a>` : ''}
        <div class="spotlight-body">
          <div class="meta">${typeLabel ? html`<span class="tag yellow">${typeLabel}</span>` : ''}${m.date ? html`<span>${ic('calendar')} ${fmtDate(m.date, { long: true })}</span>` : ''}${m.category ? html`<span>${m.category}</span>` : ''}</div>
          <h3><a href="/mandato/${m.slug}">${m.title}</a></h3>
          ${m.description ? html`<p>${m.description}</p>` : ''}
          <a class="btn btn-yellow" href="/mandato/${m.slug}">Saiba mais ${ic('arrow')}</a>
        </div>
      </article>
    </div>
  </section>`;
}

function mapSec(sec, d) {
  if (!d.places.length) return '';
  return html`<section class="section dark-2" id="mapa">
    <div class="wrap">${head({ ...sec, eyebrow: 'Mapa' }, '/mapa', 'Tela cheia')}<div data-map></div></div>
  </section>`;
}

function jobsSec(sec, d) {
  if (!d.jobs.items.length) return '';
  return html`<section class="section paper" id="vagas">
    <div class="wrap">${head({ ...sec, eyebrow: 'Trabalho e renda' }, '/empregos', `Ver todas as ${d.jobs.total} vagas`)}
      <div class="grid home-jobs">${d.jobs.items.map(jobCard)}</div>
    </div>
  </section>`;
}

function coursesSec(sec, d) {
  if (!d.courses.items.length) return '';
  return html`<section class="section white" id="cursos">
    <div class="wrap">${head({ ...sec, eyebrow: 'Capacitação' }, '/cursos', 'Ver todos os cursos')}
      <div class="grid home-courses">${d.courses.items.map(courseCard)}</div>
    </div>
  </section>`;
}

function bizSec(sec, d) {
  return html`<section class="section white" id="comercio">
    <div class="wrap">${head({ ...sec, eyebrow: 'Comércio local' }, '/comercio', 'Guia completo')}
      ${d.businesses.length ? html`<div class="h-scroll">${d.businesses.slice(0, 8).map((b) => bizCard(b, 'Olá! Encontrei vocês no portal do vereador.'))}</div>` : ''}
      <div class="notice warn" style="margin-top:18px;align-items:center;flex-wrap:wrap">${ic('store')}<p style="flex:1;min-width:200px"><strong>Tem um negócio na cidade?</strong> Cadastre gratuitamente e apareça para toda a população.</p><a class="btn btn-navy btn-sm" href="/comercio#cadastrar">Cadastrar meu comércio</a></div>
    </div>
  </section>`;
}

function socialSec(sec, d, s) {
  const feed = instagramFeed(s.social.instagramFeed);
  return html`<section class="section dark" id="redes">
    <div class="wrap">${head({ ...sec, eyebrow: 'Redes sociais' }, d.social.length ? '/redes' : '', 'Ver mais')}
      ${feed}
      ${!feed && !d.social.length ? empty('Em breve as publicações do Instagram do vereador aparecerão aqui.') : ''}
      ${d.social.length ? html`<div class="social-grid"${feed ? ' style="margin-top:24px"' : ''}>${d.social.map(postCard)}</div>` : ''}
      <div style="margin-top:20px">${socialRow(s.social)}</div>
    </div>
  </section>`;
}

export async function homeView(main, _params, _query, stale) {
  const { data } = await api('/home');
  if (stale()) return;
  const site = state.site;
  const s = site.settings;
  const enabled = s.home.sections.filter((x) => x.enabled);
  const cfg = (key) => enabled.find((x) => x.key === key);
  const R = {
    shortcuts: (sec) => quickSec(sec, site.shortcuts),
    mandate: (sec) => spotlightSec(sec, data),
    about: (sec) => aboutSec(sec, s),
    news: (sec) => newsSec(sec, data.news),
    map: (sec) => mapSec(sec, data),
    jobs: (sec) => jobsSec(sec, data),
    courses: (sec) => coursesSec(sec, data),
    businesses: (sec) => bizSec(sec, data),
    social: (sec) => socialSec(sec, data, s),
    cta: (sec) => reportSec(sec),
  };
  render(main, html`${bannerSec(s, data.banners || [])}${enabled.filter((x) => R[x.key]).map((x) => R[x.key](x))}`);
  countUp(main);
  mountCarousels(main);
  reveal(main);
  document.title = s.seo.title;

  const mapHost = main.querySelector('[data-map]');
  if (mapHost) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); mountMap(mapHost, data.places); }
    }, { rootMargin: '300px' });
    io.observe(mapHost);
  }
}
