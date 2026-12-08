import {
  html, ic, render, api, safeHref, state, fmtDate, countUp, reveal, MANDATE_LABELS, socialRow, instagramFeed,
} from './lib.js';
import { mountCarousels } from './carousel.js';
import {
  bannerSec, quickSec, aboutSec, newsSec,
} from './home-sections.js';
import { reportSec, wireReportForm } from './report-form.js';

const head = (sec, link, linkLabel) => html`<div class="sec-head reveal">
  <div>${sec.eyebrow ? html`<span class="eyebrow">${sec.eyebrow}</span>` : ''}<h2>${sec.title}</h2>${sec.subtitle ? html`<p>${sec.subtitle}</p>` : ''}</div>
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

/** "Nas redes": latest Instagram posts (official profile embed) and the social buttons. */
function socialSec(sec, s) {
  const feed = instagramFeed(s.social.instagramFeed);
  if (!feed) return '';
  return html`<section class="section dark" id="redes">
    <div class="wrap">${head({ ...sec, eyebrow: 'Instagram' })}
      ${feed}
      <div class="ig-social">${socialRow(s.social)}</div>
    </div>
  </section>`;
}

export async function homeView(main, _params, _query, stale) {
  const { data } = await api('/home');
  if (stale()) return;
  const site = state.site;
  const s = site.settings;
  const enabled = s.home.sections.filter((x) => x.enabled);
  const R = {
    shortcuts: (sec) => quickSec(sec, site.shortcuts),
    mandate: (sec) => spotlightSec(sec, data),
    about: (sec) => aboutSec(sec, s),
    news: (sec) => newsSec(sec, data.news),
    cta: (sec) => reportSec(sec),
    social: (sec) => socialSec(sec, s),
  };
  render(main, html`${bannerSec(s, data.banners || [])}${enabled.filter((x) => R[x.key]).map((x) => R[x.key](x))}`);
  countUp(main);
  mountCarousels(main);
  wireReportForm(main);
  reveal(main);
  document.title = s.seo.title;
}
