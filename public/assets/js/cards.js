import {
  html, ic, safeHref, fmtDate, demoTag, MANDATE_LABELS, progressLabel,
} from './lib.js';

const thumb = (src, alt, fallbackIcon = 'newspaper', tag = '') => (src
  ? html`<div class="thumb"><img src="${safeHref(src)}" alt="${alt}" loading="lazy" decoding="async" width="640" height="360">${tag}</div>`
  : html`<div class="thumb ph">${ic(fallbackIcon)}${tag}</div>`);

export function newsCard(n) {
  return html`<a class="card" href="/noticias/${n.slug}">
    ${thumb(n.cover, n.title, 'newspaper', n.category ? html`<span class="tag yellow">${n.category}</span>` : '')}
    <div class="card-body">
      <div class="meta"><span>${ic('calendar')} ${fmtDate(n.publish_at)}</span>${demoTag(n)}</div>
      <h3>${n.title}</h3>
      ${n.summary ? html`<p>${n.summary}</p>` : ''}
    </div>
  </a>`;
}

export function newsRow(n) {
  return html`<a class="news-row" href="/noticias/${n.slug}">
    ${n.cover ? html`<div class="thumb"><img src="${safeHref(n.cover)}" alt="" loading="lazy" width="96" height="96"></div>` : html`<div class="thumb ph">${ic('newspaper')}</div>`}
    <div>
      <div class="meta">${n.category ? html`<span class="tag">${n.category}</span>` : ''}<span>${fmtDate(n.publish_at)}</span>${demoTag(n)}</div>
      <h3>${n.title}</h3>
    </div>
  </a>`;
}

export function newsFeature(n) {
  return html`<a class="news-feature" href="/noticias/${n.slug}">
    <div class="bg">${n.cover ? html`<img src="${safeHref(n.cover)}" alt="" fetchpriority="low" width="1200" height="675">` : ''}</div>
    <div class="in">
      <div class="meta">${n.featured ? html`<span class="tag yellow">Destaque</span>` : ''}${n.category ? html`<span class="tag navy">${n.category}</span>` : ''}${demoTag(n)}</div>
      <h3>${n.title}</h3>
      ${n.summary ? html`<p>${n.summary}</p>` : ''}
      <div class="meta"><span>${ic('calendar')} ${fmtDate(n.publish_at, { long: true })}</span>${n.author ? html`<span>${ic('user')} ${n.author}</span>` : ''}</div>
    </div>
  </a>`;
}

const SEAL = {
  protocolado: ['wait', 'file'], em_tramitacao: ['wait', 'clock'], aprovado: ['ok', 'check'], sancionado: ['law', 'landmark'],
  atendido: ['law', 'check'], concluido: ['law', 'check'], vetado: ['no', 'close'], retirado: ['off', 'close'], arquivado: ['off', 'close'],
};

/** Status badge of a mandate item: colored by outcome, with an icon. */
export function statusSeal(progress) {
  const [tone, icon] = SEAL[progress] || ['wait', 'clock'];
  return html`<span class="seal seal-${tone}">${ic(icon)}${progressLabel(progress)}</span>`;
}

const TYPE_ICON = {
  projeto: 'file', requerimento: 'chat', indicacao: 'bulb', oficio: 'mail', fiscalizacao: 'search', demanda: 'users', resultado: 'chart',
};
const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** Calendar leaf with day / month / year of a mandate item. */
function dateLeaf(iso) {
  const [y, mo, d] = String(iso || '').slice(0, 10).split('-').map(Number);
  if (!y) return html`<span class="mx-date none">${ic('clock')}</span>`;
  return html`<span class="mx-date"><b>${String(d).padStart(2, '0')}</b><span>${MONTHS_SHORT[mo - 1]}</span><em>${y}</em></span>`;
}

/** Mandate item as a "ficha": calendar leaf, type icon, title, outcome badge. */
export function mandateItem(m) {
  const type = (MANDATE_LABELS[m.type] || [])[1] || m.type;
  return html`<li class="mx-item mx-${m.type}">
    <a href="/mandato/${m.slug}">
      ${dateLeaf(m.date)}
      <span class="mx-body">
        <span class="mx-kind"><span class="mx-ic">${ic(TYPE_ICON[m.type] || 'file')}</span>${type}${m.number ? html`<span class="mx-no">${m.number}</span>` : ''}${demoTag(m)}</span>
        <strong class="mx-title">${m.title}</strong>
        ${m.description ? html`<span class="mx-desc">${m.description}</span>` : ''}
      </span>
      <span class="mx-side">${m.progress ? statusSeal(m.progress) : ''}<span class="mx-go">${ic('arrow')}</span></span>
    </a>
  </li>`;
}

export const empty = (msg, cta = '') => html`<div class="empty">${ic('sparkle')}<p style="margin:8px 0 0">${msg}</p>${cta}</div>`;
