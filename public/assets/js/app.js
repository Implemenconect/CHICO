import {
  html, ic, render, api, safeHref, isPreview, state, nav, debounce, qs,
} from './lib.js';
import { headerTpl, drawerTpl, tabbarTpl, footerTpl } from './layout.js';
import { pageHero } from './page-head.js';
import { homeView } from './home.js';
import * as P from './pages.js';
import * as F from './forms.js';

const ROUTES = [
  [/^\/$/, homeView],
  [/^\/quem-sou$/, P.aboutView],
  [/^\/mandato$/, P.mandateList],
  [/^\/mandato\/([\w-]+)$/, P.mandateDetail],
  [/^\/noticias$/, P.newsList],
  [/^\/noticias\/([\w-]+)$/, P.newsDetail],
  [/^\/servicos$/, P.servicesView],
  [/^\/denuncias$/, F.ticketView],
  [/^\/acompanhar$/, F.trackView],
  [/^\/empregos$/, P.jobsView],
  [/^\/cursos$/, P.coursesView],
  [/^\/comercio$/, P.businessView],
  [/^\/mapa$/, P.mapView],
  [/^\/redes$/, P.socialView],
  [/^\/galeria$/, P.galleryView],
  [/^\/documentos$/, P.documentsView],
  [/^\/fale-comigo$/, F.contactView],
  [/^\/privacidade$/, P.privacyView],
  [/^\/busca$/, P.searchView],
  [/^\/pagina\/([\w-]+)$/, P.customPage],
];

const main = document.getElementById('main');
function searchTpl() {
  return html`
    <div class="search-box" id="search" role="dialog" aria-modal="true" aria-label="Buscar">
      <form role="search">
        ${ic('search')}
        <input type="search" name="q" placeholder="Buscar notícias, projetos, vagas…" autocomplete="off" aria-label="Termo de busca">
        <button type="button" class="icon-btn" data-close-search aria-label="Fechar busca">${ic('close')}</button>
      </form>
      <div class="search-results" aria-live="polite"></div>
    </div>`;
}

// ---- Layout wiring ----
let deferredInstall = null;

function wireLayout() {
  const drawer = document.getElementById('drawer');
  const search = document.getElementById('search');
  const setDrawer = (open) => {
    drawer.classList.toggle('open', open);
    document.querySelectorAll('[data-open-drawer]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-drawer]')) setDrawer(true);
    else if (e.target.closest('[data-close-drawer]')) setDrawer(false);
    if (e.target.closest('[data-open-search]')) { search.classList.add('open'); search.querySelector('input').focus(); }
    if (e.target.closest('[data-close-search]')) search.classList.remove('open');
    if (e.target.closest('[data-install]') && deferredInstall) { deferredInstall.prompt(); deferredInstall = null; }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setDrawer(false); search.classList.remove('open');
      if (document.activeElement?.closest?.('.nav')) document.activeElement.blur();
    }
  });
  const input = search.querySelector('input');
  const out = search.querySelector('.search-results');
  const doSearch = debounce(async () => {
    const q = input.value.trim();
    if (q.length < 2) { render(out, ''); return; }
    try {
      const { data } = await api(`/search${qs({ q })}`);
      render(out, data.length ? data.map((r) => html`<a href="${safeHref(r.url)}"><small>${r.type}</small><strong>${r.title}</strong>${r.sub ? html`<p>${r.sub}</p>` : ''}</a>`)
        : html`<p style="color:var(--muted);padding:16px 0">Nada encontrado para “${q}”.</p>`);
    } catch (err) { render(out, html`<p>${err.message}</p>`); }
  }, 250);
  input.addEventListener('input', doSearch);
  document.querySelector('[data-header-search]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get('q').trim();
    if (q) nav.go(`/busca?q=${encodeURIComponent(q)}`);
  });
  search.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); search.classList.remove('open'); nav.go(`/busca?q=${encodeURIComponent(input.value)}`); });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e;
    document.querySelectorAll('[data-install]').forEach((b) => { b.hidden = false; });
  });
  window.__closeOverlays = () => { setDrawer(false); search.classList.remove('open'); };
}

function cookieNotice(s) {
  try { if (localStorage.getItem('pv-cookie') === '1') return; } catch { return; }
  const el = document.createElement('div');
  el.className = 'cookie';
  render(el, html`<span>${s.privacy.cookieNotice} <a href="/privacidade">Saiba mais</a></span><button class="btn btn-navy btn-sm" type="button">Entendi</button>`);
  el.querySelector('button').addEventListener('click', () => { try { localStorage.setItem('pv-cookie', '1'); } catch { /* private mode */ } el.remove(); });
  document.body.appendChild(el);
}

// ---- Router ----
function setActive(path) {
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const href = a.getAttribute('href');
    a.classList.toggle('active', href === '/' ? path === '/' : path.startsWith(href.split('?')[0]));
  });
  document.querySelectorAll('[data-tab]').forEach((a) => {
    const t = a.dataset.tab;
    a.classList.toggle('active', t === '/' ? path === '/' : path.startsWith(t));
  });
}

let routeSeq = 0;
async function route() {
  const seq = ++routeSeq;
  const path = location.pathname.replace(/\/+$/, '') || '/';
  window.__closeOverlays?.();
  // Close the desktop dropdown after picking an item (it stays open while it has focus).
  if (document.activeElement?.closest?.('.nav')) document.activeElement.blur();
  setActive(path);
  const match = ROUTES.map(([re, fn]) => [path.match(re), fn]).find(([m]) => m);
  render(main, html`<div class="boot"><div class="spinner" role="status" aria-label="Carregando"></div></div>`);
  try {
    if (!match) throw Object.assign(new Error('Página não encontrada.'), { status: 404 });
    const [m, fn] = match;
    await fn(main, m.slice(1), new URLSearchParams(location.search), () => seq !== routeSeq);
  } catch (err) {
    if (seq !== routeSeq) return;
    render(main, html`${pageHero(err.status === 404 ? 'Erro 404' : 'Ops', err.status === 404 ? 'Não encontramos esta página' : 'Algo deu errado', err.message)}
      <div class="wrap page-body"><a class="btn btn-navy" href="/">${ic('home')} Voltar ao início</a></div>`);
  }
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

nav.go = (url, { replace = false } = {}) => {
  const u = new URL(url, location.origin);
  if (isPreview) u.searchParams.set('preview', '1');
  if (u.pathname === location.pathname && u.search === location.search && u.hash) {
    document.getElementById(u.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    history.replaceState(null, '', u);
    return;
  }
  history[replace ? 'replaceState' : 'pushState'](null, '', u);
  window.scrollTo(0, 0);
  route();
};

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
  const href = a.getAttribute('href');
  if (href.startsWith('#')) {
    const el = document.getElementById(href.slice(1));
    if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth' }); }
    return;
  }
  const url = new URL(a.href, location.origin);
  if (url.origin !== location.origin || /^\/(admin|api|uploads|vendor|assets)\b/.test(url.pathname)) return;
  e.preventDefault();
  nav.go(url.pathname + url.search + url.hash);
});
window.addEventListener('popstate', route);

async function boot() {
  try {
    const { data } = await api(`/site${isPreview ? '?preview=1' : ''}`);
    state.site = data;
    const s = data.settings;
    if (isPreview) {
      const t = s.theme;
      const st = document.documentElement.style;
      st.setProperty('--navy', t.primary); st.setProperty('--navy-2', t.secondary); st.setProperty('--yellow', t.accent);
      st.setProperty('--white', t.text); st.setProperty('--muted', t.muted); st.setProperty('--radius', `${t.radius / 16}rem`);
      st.setProperty('--font', `'${t.font}', system-ui, sans-serif`);
    }
    document.getElementById('top').innerHTML = String(headerTpl(s, data.menu));
    document.getElementById('chrome').innerHTML = String(html`${drawerTpl(s, data.menu)}${tabbarTpl()}${searchTpl()}`);
    document.getElementById('foot').innerHTML = String(footerTpl(s, data.menu, data.links));
    wireLayout();
    cookieNotice(s);
    await route();
  } catch (err) {
    render(main, html`<div class="wrap page-body"><div class="empty"><h2>Portal temporariamente indisponível</h2><p>${err.message}</p>
      <a class="btn btn-navy" href="/">Tentar novamente</a></div></div>`);
  }
}

if ('serviceWorker' in navigator && !isPreview) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

boot();
