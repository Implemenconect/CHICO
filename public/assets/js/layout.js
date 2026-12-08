/** Site chrome: header with dropdown menu, mobile drawer, bottom tab bar and footer. */
import {
  html, raw, ic, safeHref, extAttrs, isPreview, waLink, socialRow,
} from './lib.js';

/** Icon shown next to each menu label, guessed from the destination. */
const NAV_ICONS = [
  [/^\/$/, 'home'], [/^\/quem-sou/, 'user'], [/^\/noticias/, 'newspaper'], [/^\/mandato/, 'landmark'],
  [/^\/denuncias/, 'chat'], [/^\/redes/, 'share'], [/^\/fale-comigo/, 'phone'], [/^\/servicos/, 'grid'],
];
const navIcon = (url) => (NAV_ICONS.find(([re]) => re.test(url || '')) || [, 'chevron'])[1];

const brand = (id, src, cls = '') => (src
  ? html`<img class="${cls}" src="${safeHref(src)}" alt="${id.role} ${id.councilorName}" width="640" height="236">`
  : html`<span class="brand-text"><small>${id.role}</small><strong>${id.councilorName}</strong></span>`);

function navItem(m) {
  if (!m.children || !m.children.length) {
    return html`<li><a href="${safeHref(m.url)}"${extAttrs(m.url)} data-nav>${ic(navIcon(m.url))}<span>${m.label}</span></a></li>`;
  }
  return html`<li class="has-sub">
    <a href="${safeHref(m.url)}"${extAttrs(m.url)} data-nav>${ic(navIcon(m.url))}<span>${m.label}</span>${ic('down', 'icon caret')}</a>
    <ul class="sub" aria-label="${m.label}">${m.children.map((c) => html`<li><a href="${safeHref(c.url)}"${extAttrs(c.url)}>${c.label}</a></li>`)}</ul>
  </li>`;
}

export function headerTpl(s, menu) {
  const id = s.identity;
  return html`
    ${isPreview ? html`<div class="ribbon preview">Pré-visualização — alterações ainda não publicadas</div>` : ''}
    ${s.announcement.enabled && s.announcement.text ? html`<div class="ribbon">${s.announcement.url ? html`<a href="${safeHref(s.announcement.url)}">${s.announcement.text}</a>` : s.announcement.text}</div>` : ''}
    <header class="site-header">
      <div class="hdr-top">
        <div class="wrap">
          <div class="hdr-social">${socialRow(s.social)}</div>
          <a class="brand" href="/" aria-label="Página inicial">${brand(id, id.logo)}</a>
          <form class="hdr-search" role="search" data-header-search>
            <input type="search" name="q" placeholder="Buscar no site..." aria-label="Buscar no site" autocomplete="off">
            <button type="submit" aria-label="Buscar">${ic('search')}</button>
          </form>
          <div class="header-actions">
            <button class="icon-btn" type="button" data-open-search aria-label="Buscar no portal">${ic('search')}</button>
            <button class="icon-btn menu-toggle" type="button" data-open-drawer aria-label="Abrir menu" aria-expanded="false" aria-controls="drawer">${ic('menu')}</button>
          </div>
        </div>
      </div>
      <nav class="nav" aria-label="Menu principal"><div class="wrap"><ul>${menu.map(navItem)}</ul></div></nav>
    </header>`;
}

export function drawerTpl(s, menu) {
  const link = (m, sub) => html`<a class="${sub ? 'sub' : ''}" href="${safeHref(m.url)}"${extAttrs(m.url)}>${sub ? '' : ic(navIcon(m.url))}<span>${m.label}</span> ${ic('chevron')}</a>`;
  return html`
    <div class="drawer" id="drawer" role="dialog" aria-modal="true" aria-label="Menu">
      <div class="drawer-bg" data-close-drawer></div>
      <div class="drawer-panel">
        <div class="drawer-grip"></div>
        <nav aria-label="Menu">
          ${menu.map((m) => html`${link(m)}${(m.children || []).map((c) => link(c, true))}`)}
          <a href="/acompanhar">${ic('search')}<span>Acompanhar protocolo</span> ${ic('chevron')}</a>
        </nav>
        ${socialRow(s.social)}
        <button class="btn btn-ghost btn-block" type="button" data-install hidden style="margin-top:16px">${ic('install')} Instalar o app no celular</button>
      </div>
    </div>`;
}

export function tabbarTpl() {
  return html`
    <nav class="tabbar" aria-label="Navegação rápida">
      <a href="/" data-tab="/">${ic('home')}<span>Início</span></a>
      <a href="/noticias" data-tab="/noticias">${ic('newspaper')}<span>Notícias</span></a>
      <a href="/denuncias" class="tab-main" data-tab="/denuncias"><span class="bubble">${ic('megaphone')}</span><span class="label">Denunciar</span></a>
      <a href="/mandato" data-tab="/mandato">${ic('landmark')}<span>Mandato</span></a>
      <button type="button" data-open-drawer aria-controls="drawer" aria-expanded="false">${ic('menu')}<span>Menu</span></button>
    </nav>`;
}

/** Brand-colored round social buttons used in the footer. */
const SOCIAL_COLOR = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['x', 'X']];
function colorSocial(social, whatsapp) {
  const items = SOCIAL_COLOR.filter(([k]) => social[k]).map(([k, label]) => html`<a class="sc sc-${k}" href="${safeHref(social[k])}" target="_blank" rel="noopener noreferrer" aria-label="${label}">${ic(k === 'x' ? 'xsocial' : k)}</a>`);
  if (whatsapp) items.push(html`<a class="sc sc-whatsapp" href="${waLink(whatsapp)}" target="_blank" rel="noopener" aria-label="WhatsApp">${ic('whatsapp')}</a>`);
  return items.length ? html`<div class="sc-row">${items}</div>` : '';
}

export function footerTpl(s, menu, links) {
  const c = s.contact;
  const id = s.identity;
  const quick = menu.filter((m) => m.url !== '/');
  const social = colorSocial(s.social, c.whatsapp);
  return html`
    <footer class="site-footer">
      <div class="wrap">
        <div class="cols">
          <div class="ft-brand">
            <a href="/" aria-label="Página inicial">${brand(id, id.logoFooter || id.logo, 'logo')}</a>
            ${s.footer.text ? html`<p>${s.footer.text}</p>` : ''}
          </div>
          <div><h4>Menu Rápido</h4><ul class="ft-menu">
            <li><a href="/">${ic('chevron')} Início</a></li>
            ${quick.map((m) => html`<li><a href="${safeHref(m.url)}"${extAttrs(m.url)}>${ic('chevron')} ${m.label}</a></li>`)}
          </ul></div>
          <div><h4>Contato</h4><ul class="ft-contact">
            ${c.phone ? html`<li>${ic('phone')}<a href="tel:${c.phone.replace(/[^\d+]/g, '')}">${c.phone}</a></li>` : ''}
            ${c.whatsapp && c.whatsapp !== c.phone ? html`<li>${ic('whatsapp')}<a href="${waLink(c.whatsapp)}" target="_blank" rel="noopener">${c.whatsapp}</a></li>` : ''}
            ${c.email ? html`<li>${ic('mail')}<a href="mailto:${c.email}">${c.email}</a></li>` : ''}
            <li>${ic('pin')}<span>${c.address || `${id.city} - ${id.state}`}</span></li>
            ${c.hours ? html`<li>${ic('clock')}<span>${c.hours}</span></li>` : ''}
          </ul></div>
          <div>
            ${social ? html`<h4>Siga nas Redes Sociais</h4>${social}` : ''}
            ${s.footer.showLinks && links.length ? html`<h4${social ? raw(' style="margin-top:1.5rem"') : ''}>Links oficiais</h4><ul>${links.map((l) => html`<li><a href="${safeHref(l.url)}" target="_blank" rel="noopener noreferrer">${l.title}</a></li>`)}</ul>` : ''}
          </div>
        </div>
        <div class="bottom">
          <span>© ${new Date().getFullYear()} ${id.portalName} · ${id.city} – ${id.state}</span>
          <span><a href="/privacidade">Política de privacidade</a> · <a href="/admin" rel="nofollow">Área restrita</a></span>
        </div>
      </div>
    </footer>`;
}
