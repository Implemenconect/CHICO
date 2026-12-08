/** Home page blocks of the Chico KGL layout: banner carousel, quick links, about + news, reports band. */
import {
  html, raw, ic, safeHref, extAttrs, fmtDate, demoTag,
} from './lib.js';
import { empty } from './cards.js';

const NEWS_ROW = 4;
const BIO_CHARS = 330;

const stripHtml = (h) => { const t = document.createElement('div'); t.innerHTML = h || ''; return t.textContent || ''; };
const clip = (text, n) => (text.length > n ? `${text.slice(0, n).replace(/\s+\S*$/, '')}…` : text);

/** Text slide built from "Personalização → Banner": photo + headline, no artwork needed. */
function textSlide(s) {
  const h = s.hero;
  const bg = h.showBackground && h.background;
  return html`<div class="hero-slide${bg ? ' has-bg' : ''}">
    ${bg ? html`<picture class="hero-bg">
      ${h.backgroundMobile ? html`<source media="(max-width: 699px)" srcset="${safeHref(h.backgroundMobile)}">` : ''}
      <img src="${safeHref(h.background)}" alt="" fetchpriority="high" width="1920" height="640">
    </picture>` : ''}
    <div class="wrap hero-grid">
      ${h.showPhoto && h.photo ? html`<div class="hero-photo"><img src="${safeHref(h.photo)}" alt="${s.identity.role} ${s.identity.councilorName}" width="600" height="750" fetchpriority="high"></div>` : ''}
      <div class="hero-copy">
        <h1 id="hero-title">${h.title} ${h.highlight ? html`<em>${h.highlight}</em>` : ''} ${h.subtitle ? html`<span>${h.subtitle}</span>` : ''}</h1>
        <i class="swoosh" aria-hidden="true"></i>
        <div class="hero-actions">
          ${h.primaryButton.label && h.primaryButton.url ? html`<a class="btn btn-yellow" href="${safeHref(h.primaryButton.url)}"${extAttrs(h.primaryButton.url)}>${h.primaryButton.label} ${ic('arrow')}</a>` : ''}
          ${h.secondaryButton.label && h.secondaryButton.url ? html`<a class="btn btn-ghost" href="${safeHref(h.secondaryButton.url)}"${extAttrs(h.secondaryButton.url)}>${h.secondaryButton.label}</a>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

/** Artwork slide uploaded in "Banners da página inicial". */
function imageSlide(b, first) {
  const img = html`<picture>
    ${b.image_mobile ? html`<source media="(max-width: 699px)" srcset="${safeHref(b.image_mobile)}">` : ''}
    <img src="${safeHref(b.image)}" alt="${b.title}" width="1920" height="640" loading="${first ? 'eager' : 'lazy'}" fetchpriority="${first ? 'high' : 'auto'}">
  </picture>`;
  return b.url
    ? html`<a class="banner-art" href="${safeHref(b.url)}"${extAttrs(b.url)}>${img}</a>`
    : html`<div class="banner-art">${img}</div>`;
}

export function bannerSec(s, banners) {
  const slides = [
    ...(s.hero.title || s.hero.highlight ? [textSlide(s)] : []),
    ...banners.map((b, i) => imageSlide(b, i === 0 && !s.hero.title)),
  ];
  if (!slides.length) return '';
  const many = slides.length > 1;
  return html`<section class="banner" aria-label="Destaques">
    <div class="carousel banner-carousel"${many ? raw(' data-carousel aria-roledescription="carrossel"') : ''}>
      <div class="carousel-track">${slides.map((sl, i) => html`<div class="carousel-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} de ${slides.length}">${sl}</div>`)}</div>
      ${many ? html`
        <button type="button" class="carousel-btn prev" data-dir="-1" aria-label="Banner anterior">${ic('chevron')}</button>
        <button type="button" class="carousel-btn next" data-dir="1" aria-label="Próximo banner">${ic('chevron')}</button>
        <div class="carousel-dots">${slides.map((_, i) => html`<button type="button" data-go="${i}" aria-label="Ir para o banner ${i + 1}"></button>`)}</div>` : ''}
    </div>
  </section>`;
}

/** Quick links under the banner. The last one is the highlighted call to action. */
export function quickSec(sec, shortcuts) {
  if (!shortcuts.length) return '';
  const last = shortcuts.length - 1;
  return html`<section class="quick" aria-label="${sec.title || 'Atalhos'}">
    <div class="wrap"><ul class="quick-grid">
      ${shortcuts.map((x, i) => html`<li><a class="quick-item${i === last && last > 0 ? ' cta' : ''}" href="${safeHref(x.url)}"${extAttrs(x.url)}>
        ${i === last && last > 0
          ? html`<span class="lbl">${x.title}</span><span class="ic">${ic(x.icon || 'arrow')}</span>`
          : html`<span class="ic">${ic(x.icon)}</span><span class="lbl">${x.title}</span>`}
      </a></li>`)}
    </ul></div>
  </section>`;
}

function aboutPanel(sec, s) {
  const a = s.about;
  const bio = clip(stripHtml(a.bio).trim(), BIO_CHARS);
  return html`<article class="panel about-panel reveal" id="quem-sou" aria-labelledby="about-h">
    <h2 class="panel-title" id="about-h"><span class="pi">${ic('user')}</span>${sec.title}</h2>
    <div class="about-body">
      ${a.photo ? html`<div class="about-photo"><img src="${safeHref(a.photo)}" alt="${a.fullName}" loading="lazy" width="600" height="750"></div>` : ''}
      <div class="about-text">
        <h3>${a.headline || `Quem é ${a.fullName}?`}</h3>
        ${bio ? html`<p>${bio}</p>` : html`<p>${s.identity.slogan}</p>`}
        <a class="btn btn-yellow" href="/quem-sou">Ler Biografia Completa ${ic('arrow')}</a>
      </div>
    </div>
  </article>`;
}

const newsTile = (n) => html`<a class="news-tile" href="/noticias/${n.slug}">
  <span class="thumb">${n.cover ? html`<img src="${safeHref(n.cover)}" alt="" loading="lazy" width="480" height="300">` : ic('newspaper')}</span>
  <strong>${n.title}</strong>
  <small>${ic('calendar')} ${fmtDate(n.publish_at, { long: true })} ${demoTag(n)}</small>
</a>`;

/** "Últimas Notícias": the latest stories side by side (swipeable row on phones). */
export function newsSec(sec, news) {
  const items = news.slice(0, NEWS_ROW);
  return html`<section class="section news-sec" id="noticias"><div class="wrap"><div class="panel reveal" aria-labelledby="news-h">
    <div class="panel-head">
      <h2 class="panel-title" id="news-h"><span class="pi">${ic('newspaper')}</span>${sec.title}</h2>
      ${items.length ? html`<a class="btn btn-line btn-sm" href="/noticias">Ver todas</a>` : ''}
    </div>
    ${items.length ? html`<div class="news-strip">${items.map(newsTile)}</div>` : empty('Em breve as primeiras notícias do mandato aparecerão aqui.')}
  </div></div></section>`;
}

/** "Sobre o Vereador" panel, full width. */
export function aboutSec(sec, s) {
  return html`<section class="section duo-sec"><div class="wrap duo single">${aboutPanel(sec, s)}</div></section>`;
}

export const reportSec = (sec) => html`<section class="report" id="denuncias">
  <div class="wrap"><div class="report-band reveal">
    <div class="report-text">
      <span class="siren">${ic('siren')}</span>
      <div><h2>${sec.title}</h2>${sec.subtitle ? html`<p>${sec.subtitle}</p>` : ''}</div>
    </div>
    <a class="report-card red" href="/denuncias?tipo=denuncia"><span class="rc-ic">${ic('megaphone')}</span><strong>Fazer denúncia</strong><span class="go">${ic('chevron')}</span></a>
    <a class="report-card green" href="/denuncias?tipo=sugestao"><span class="rc-ic">${ic('bulb')}</span><strong>Enviar sugestão</strong><span class="go">${ic('chevron')}</span></a>
  </div></div>
</section>`;
