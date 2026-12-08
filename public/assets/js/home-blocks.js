/**
 * Home blocks of the campaign layout: highlighted titles, wave dividers, the "ideia" call,
 * Instagram band and the latest bills/requests lists.
 */
import {
  html, raw, ic, MANDATE_LABELS, progressLabel, socialRow, instagramFeed,
} from './lib.js';

/** "Acompanhe as *últimas notícias*" → the part between asterisks gets the yellow marker. */
export const hlTitle = (t) => String(t || '').split(/\*([^*]+)\*/).map((p, i) => (i % 2 ? html`<mark class="hl">${p}</mark>` : p));

/** Curved green/yellow edge between a navy band and its neighbour (`at`: top | bottom). */
export const wave = (at) => raw(`<svg class="wave wave-${at}" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <path class="w-fill" d="M0 52 C 380 92 1060 14 1440 46 V80 H0 Z"/>
  <path class="w-green" d="M0 36 C 380 76 1060 -2 1440 30"/>
  <path class="w-yellow" d="M0 45 C 380 85 1060 7 1440 39"/>
</svg>`);

/** "Tem uma ideia?": chat-bubble illustration and the button to the suggestion form. */
export function ideaSec(sec) {
  return html`<section class="idea-sec" aria-labelledby="idea-h"><div class="wrap idea">
    <div class="idea-art" aria-hidden="true">
      <span class="ia-ray"></span>
      <span class="ia ia-chat">${ic('dots')}</span>
      <span class="ia ia-bulb">${ic('bulb')}</span>
      <span class="ia ia-check">${ic('check')}</span>
    </div>
    <div class="idea-text">
      <h2 class="hl-title" id="idea-h">${hlTitle(sec.title)}</h2>
      ${sec.subtitle ? html`<p>${sec.subtitle}</p>` : ''}
      <a class="btn btn-navy" href="/denuncias?tipo=sugestao">${ic('send')} Enviar Sugestão ${ic('arrow')}</a>
    </div>
  </div></section>`;
}

/** "Redes Sociais": latest posts of the Instagram profile on a navy band. */
export function socialSec(sec, s) {
  const feed = instagramFeed(s.social.instagramFeed);
  if (!feed) return '';
  return html`<section class="band social-band" id="redes" aria-labelledby="social-h">
    ${wave('top')}
    <div class="wrap">
      <h2 class="band-title" id="social-h">${hlTitle(sec.title)}</h2>
      ${sec.subtitle ? html`<p class="band-sub">${sec.subtitle}</p>` : ''}
      ${feed}
      <div class="ig-social">${socialRow(s.social)}</div>
    </div>
    ${wave('bottom')}
  </section>`;
}

const PROGRESS_TONE = { aprovado: 'ok', sancionado: 'ok', atendido: 'ok', concluido: 'ok', vetado: 'no', retirado: 'off', arquivado: 'off' };

function proposalRow(m, kind) {
  const label = (MANDATE_LABELS[m.type] || [])[1] || 'Item';
  const head = m.number ? `${label} nº ${m.number}` : m.title;
  const sub = m.number ? m.title : m.description;
  const prog = progressLabel(m.progress);
  return html`<li><a href="/mandato/${m.slug}">
    <span class="pr-ic pr-${kind}">${ic(kind === 'projeto' ? 'file' : 'check')}</span>
    <span class="pr-text"><strong>${head}</strong>${sub ? html`<small>${sub}</small>` : ''}</span>
    ${kind === 'projeto' && prog
      ? html`<span class="pr-state pr-${PROGRESS_TONE[m.progress] || 'run'}">${PROGRESS_TONE[m.progress] === 'ok' ? ic('check') : ic('clock')} ${prog}</span>`
      : html`<span class="pr-go">${ic('arrow')}</span>`}
  </a></li>`;
}

const proposalCol = (title, link, linkLabel, items, kind) => html`<div class="pr-col">
  <div class="pr-head"><h3>${title}</h3><a href="${link}">${linkLabel} ${ic('arrow')}</a></div>
  ${items.length ? html`<ul class="pr-list">${items.map((m) => proposalRow(m, kind))}</ul>`
    : html`<p class="pr-empty">Em breve os primeiros registros aparecerão aqui.</p>`}
</div>`;

/** "Veja quais requerimentos e projetos de lei ele tem proposto": two short lists. */
export function proposalsSec(sec, d) {
  return html`<section class="proposals-sec" aria-labelledby="pr-h"><div class="wrap">
    <h2 class="hl-title center" id="pr-h">${hlTitle(sec.title)}</h2>
    ${sec.subtitle ? html`<p class="sec-lead">${sec.subtitle}</p>` : ''}
    <div class="pr-grid">
      ${proposalCol('Projetos de Lei em Destaque', '/mandato?type=projeto', 'Ver todos os projetos', d.projects || [], 'projeto')}
      ${proposalCol('Requerimentos Recentes', '/mandato?type=requerimento', 'Ver todos os requerimentos', d.requests || [], 'requerimento')}
    </div>
  </div></section>`;
}
