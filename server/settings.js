'use strict';
const { get, run } = require('./db');
const { plain, safeUrl, sanitizeRich, ValidationError } = require('./crud');
const { ABOUT } = require('./content');

/**
 * Default portal configuration. Inserted once into the `settings` table by the
 * seed; from then on everything is edited through "Personalização do Portal".
 */
const DEFAULTS = {
  identity: {
    portalName: 'Vereador Chico KGL',
    councilorName: 'Chico KGL',
    role: 'Vereador',
    slogan: 'Trabalho, fiscalização e resultados para nossa cidade.',
    party: '',
    city: 'Rio Verde',
    state: 'GO',
    logo: '/uploads/logo.webp',
    logoFooter: '/uploads/logo-branco.webp',
    photo: '/uploads/chico-retrato.webp',
  },
  theme: {
    primary: '#0B2566', secondary: '#123A8C', accent: '#FDD020', text: '#FFFFFF', muted: '#B9C6E4',
    font: 'Plus Jakarta Sans', radius: 12,
  },
  announcement: { enabled: false, text: '', url: '' },
  hero: {
    title: 'Trabalho, Fiscalização e',
    highlight: 'Resultados',
    subtitle: 'para nossa cidade!',
    background: '',
    backgroundMobile: '',
    photo: '/uploads/chico-retrato.webp',
    showBackground: false,
    showPhoto: true,
    primaryButton: { label: 'Acompanhe o mandato', url: '/mandato' },
    secondaryButton: { label: 'Fazer denúncia', url: '/denuncias' },
  },
  about: {
    photo: '/uploads/chico-retrato.webp',
    fullName: 'Chico KGL',
    headline: 'Quem é Chico KGL?',
    bio: '<p>Chico KGL é vereador de Rio Verde-GO, eleito com o compromisso de representar a população, fiscalizar os recursos públicos e buscar melhorias reais para a cidade. Atuante, próximo da comunidade e sempre atento às demandas dos bairros, tem como marca principal o trabalho, a transparência e a defesa dos interesses da nossa gente.</p>',
    education: '',
    ...ABOUT,
  },
  contact: {
    phone: '', whatsapp: '', email: '', address: '', hours: '', mapsUrl: '',
    whatsappMessage: 'Olá, vereador! Vim pelo portal e gostaria de falar sobre…',
  },
  social: { instagram: 'https://www.instagram.com/chicokgl/', facebook: 'https://www.facebook.com/chicokgl/', youtube: '', tiktok: '', x: '', instagramFeed: 'https://www.instagram.com/chicokgl/' },
  home: {
    sections: [
      // Titles: the words between *asterisks* get the yellow highlight on the site.
      { key: 'about', enabled: true, title: 'Conheça o Vereador', subtitle: '' },
      { key: 'news', enabled: true, title: 'Acompanhe as *últimas notícias*', subtitle: '' },
      { key: 'idea', enabled: true, title: 'Tem uma ideia, sugestão *ou melhoria para nossa cidade?*', subtitle: 'Participe! Envie sua sugestão e ajude a construir soluções e projetos que melhorem a vida da nossa população.' },
      { key: 'social', enabled: true, title: 'Redes Sociais', subtitle: '' },
      { key: 'proposals', enabled: true, title: 'Veja quais requerimentos e *projetos de lei* ele tem proposto', subtitle: '' },
      { key: 'cta', enabled: true, title: 'Faça uma *Denúncia*', subtitle: 'Ajude a fiscalizar e combater irregularidades na nossa cidade. Sua denúncia é segura, sigilosa e pode fazer a diferença!' },
      { key: 'shortcuts', enabled: false, title: 'Acompanhe o mandato', subtitle: '' },
      { key: 'mandate', enabled: false, title: 'Ação em destaque', subtitle: 'O trabalho do mandato na prática' },
    ],
  },
  footer: { text: 'Mandato do vereador Chico KGL na Câmara Municipal de Rio Verde – GO.', showLinks: false },
  seo: {
    title: 'Vereador Chico KGL — Rio Verde (GO)',
    description: 'Portal oficial do mandato do vereador Chico KGL: notícias, projetos de lei, requerimentos, indicações, fiscalização, denúncias e sugestões em Rio Verde.',
    keywords: 'vereador, Chico KGL, Rio Verde, Goiás, câmara municipal, denúncia, projetos de lei',
    ogImage: '/uploads/og.png',
    analytics: '',
  },
  privacy: {
    policy: '<h2>Política de privacidade</h2><p>Este portal coleta apenas os dados estritamente necessários para responder às suas solicitações, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).</p><h3>Denúncias anônimas</h3><p>Na modalidade anônima não solicitamos nome, telefone ou e-mail e não registramos o endereço IP do envio. Evite incluir na descrição ou nos anexos informações que permitam identificar você.</p><h3>Solicitações identificadas</h3><p>Nome e contato são usados exclusivamente para retorno sobre a demanda e não são compartilhados com terceiros sem base legal.</p><h3>Seus direitos</h3><p>Você pode solicitar acesso, correção ou exclusão dos seus dados pelos canais de contato do gabinete.</p>',
    cookieNotice: 'Este portal usa apenas cookies essenciais ao funcionamento. Não usamos rastreadores de publicidade.',
  },
};

const SETTINGS_KEY = 'site';

function deepMerge(base, over) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over === undefined ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over || {})) {
    out[k] = k in base ? deepMerge(base[k], over[k]) : over[k];
  }
  return out;
}

const KNOWN_SECTIONS = new Set(DEFAULTS.home.sections.map((x) => x.key));

/**
 * Saved settings may still carry parts removed from the portal (map, jobs…): drop them.
 * Sections added later (or saved away during an earlier cleanup) come back from DEFAULTS.
 */
function withKnownSections(s) {
  const saved = Array.isArray(s.home?.sections) ? s.home.sections.filter((x) => x && KNOWN_SECTIONS.has(x.key)) : [];
  const missing = DEFAULTS.home.sections.filter((d) => !saved.some((x) => x.key === d.key));
  const { map: _map, ...rest } = s;
  return { ...rest, home: { ...s.home, sections: [...saved, ...missing] } };
}

/**
 * Normalize the Instagram profile used for the automatic feed.
 * Accepts "https://instagram.com/user", "instagram.com/user/?hl=pt", "@user" or "user";
 * returns "https://www.instagram.com/user/" or '' (empty input).
 */
function instagramProfile(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  const m = v.match(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/([^/?#]+)/i) || v.match(/^@?([^/?#\s]+)$/);
  const user = m && m[1].replace(/^@/, '');
  if (!user || !/^[A-Za-z0-9._]{1,30}$/.test(user)) {
    throw new ValidationError('Link do perfil do Instagram inválido. Use, por exemplo, https://www.instagram.com/seuperfil');
  }
  return `https://www.instagram.com/${user}/`;
}

function read(which = 'published') {
  const row = get('SELECT * FROM settings WHERE key = ?', SETTINGS_KEY);
  if (!row) return structuredClone(DEFAULTS);
  try { return withKnownSections(deepMerge(DEFAULTS, JSON.parse(row[which === 'draft' ? 'draft' : 'published']))); } catch { return structuredClone(DEFAULTS); }
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const FONTS = ['Plus Jakarta Sans', 'Inter', 'Manrope', 'Sora', 'Montserrat', 'Nunito Sans'];

/** Validate/sanitize a full settings object coming from the admin. */
function sanitize(input) {
  const s = deepMerge(DEFAULTS, input || {});
  const url = (v) => (v ? safeUrl(v) : '');
  const txt = (v, n = 300) => plain(v, n);
  const out = structuredClone(DEFAULTS);

  for (const k of Object.keys(DEFAULTS.identity)) out.identity[k] = ['logo', 'logoFooter', 'photo'].includes(k) ? url(s.identity[k]) : txt(s.identity[k], 120);
  for (const k of ['primary', 'secondary', 'accent', 'text', 'muted']) {
    if (!HEX.test(s.theme[k])) throw new ValidationError(`Cor inválida em "${k}". Use o formato #RRGGBB.`);
    out.theme[k] = s.theme[k];
  }
  out.theme.font = FONTS.includes(s.theme.font) ? s.theme.font : DEFAULTS.theme.font;
  out.theme.radius = Math.min(Math.max(Number(s.theme.radius) || 0, 0), 16);

  out.announcement = { enabled: !!s.announcement.enabled, text: txt(s.announcement.text, 200), url: url(s.announcement.url) };

  const h = s.hero;
  out.hero = {
    title: txt(h.title, 120), highlight: txt(h.highlight, 120), subtitle: txt(h.subtitle, 400),
    background: url(h.background), backgroundMobile: url(h.backgroundMobile), photo: url(h.photo),
    showBackground: !!h.showBackground, showPhoto: !!h.showPhoto,
    primaryButton: { label: txt(h.primaryButton.label, 40), url: url(h.primaryButton.url) },
    secondaryButton: { label: txt(h.secondaryButton.label, 40), url: url(h.secondaryButton.url) },
  };

  const a = s.about;
  out.about = {
    photo: url(a.photo), fullName: txt(a.fullName, 120), headline: txt(a.headline, 160),
    bio: sanitizeRich(a.bio), story: sanitizeRich(a.story), education: sanitizeRich(a.education),
    experience: sanitizeRich(a.experience), trajectory: sanitizeRich(a.trajectory),
    values: (Array.isArray(a.values) ? a.values : []).slice(0, 12).map((v) => ({ title: txt(v.title, 80), text: txt(v.text, 300) })).filter((v) => v.title),
    timeline: (Array.isArray(a.timeline) ? a.timeline : []).slice(0, 30).map((v) => ({ year: txt(v.year, 12), title: txt(v.title, 120), text: txt(v.text, 400) })).filter((v) => v.title),
  };

  for (const k of Object.keys(DEFAULTS.contact)) out.contact[k] = k === 'mapsUrl' ? url(s.contact[k]) : txt(s.contact[k], 300);
  for (const k of Object.keys(DEFAULTS.social)) if (k !== 'instagramFeed') out.social[k] = url(s.social[k]);
  out.social.instagramFeed = instagramProfile(s.social.instagramFeed);

  const seen = new Set();
  out.home.sections = (Array.isArray(s.home.sections) ? s.home.sections : [])
    .filter((x) => x && KNOWN_SECTIONS.has(x.key) && !seen.has(x.key) && seen.add(x.key))
    .map((x) => ({ key: x.key, enabled: !!x.enabled, title: txt(x.title, 120), subtitle: txt(x.subtitle, 300) }));
  DEFAULTS.home.sections.forEach((d) => { if (!seen.has(d.key)) out.home.sections.push({ ...d }); });

  out.footer = { text: txt(s.footer.text, 400), showLinks: !!s.footer.showLinks };
  out.seo = {
    title: txt(s.seo.title, 120), description: txt(s.seo.description, 300), keywords: txt(s.seo.keywords, 300),
    ogImage: url(s.seo.ogImage), analytics: txt(s.seo.analytics, 40).replace(/[^\w-]/g, ''),
  };
  out.privacy = { policy: sanitizeRich(s.privacy.policy), cookieNotice: txt(s.privacy.cookieNotice, 300) };
  return out;
}

function saveDraft(data) {
  const clean = sanitize(data);
  const json = JSON.stringify(clean);
  const exists = get('SELECT key FROM settings WHERE key = ?', SETTINGS_KEY);
  if (exists) run("UPDATE settings SET draft = ?, updated_at = datetime('now') WHERE key = ?", json, SETTINGS_KEY);
  else run('INSERT INTO settings (key, draft, published) VALUES (?, ?, ?)', SETTINGS_KEY, json, json);
  return clean;
}

function publish() {
  run("UPDATE settings SET published = draft, published_at = datetime('now') WHERE key = ?", SETTINGS_KEY);
}

const OLD_ACCENT = '#FFC20E';

/**
 * One-time upgrade: portals still using the original yellow get the logo's yellow
 * (draft and published). A color picked in the panel is left alone.
 * @returns {number} how many versions (draft/published) were changed
 */
function migrateAccent() {
  const row = get('SELECT draft, published FROM settings WHERE key = ?', SETTINGS_KEY);
  if (!row) return 0;
  let changed = 0;
  for (const col of ['draft', 'published']) {
    let data;
    try { data = JSON.parse(row[col]); } catch { continue; }
    if (String(data?.theme?.accent || '').toUpperCase() !== OLD_ACCENT) continue;
    const next = { ...data, theme: { ...data.theme, accent: DEFAULTS.theme.accent } };
    run(`UPDATE settings SET ${col} = ? WHERE key = ?`, JSON.stringify(next), SETTINGS_KEY);
    changed += 1;
  }
  return changed;
}

/** Section that only exists in the campaign home layout: its absence marks settings saved before it. */
const LAYOUT_MARKER = 'proposals';

/**
 * One-time switch of saved settings to the campaign home layout (order, titles and visibility
 * of the home sections, as in the approved artwork). Runs at startup; later edits are kept.
 */
function migrateHomeLayout() {
  const row = get('SELECT draft, published FROM settings WHERE key = ?', SETTINGS_KEY);
  if (!row) return 0;
  let changed = 0;
  for (const col of ['draft', 'published']) {
    let data;
    try { data = JSON.parse(row[col]); } catch { continue; }
    const sections = data?.home?.sections;
    if (Array.isArray(sections) && sections.some((x) => x && x.key === LAYOUT_MARKER)) continue;
    const next = { ...data, home: { ...(data.home || {}), sections: structuredClone(DEFAULTS.home.sections) } };
    run(`UPDATE settings SET ${col} = ? WHERE key = ?`, JSON.stringify(next), SETTINGS_KEY);
    changed += 1;
  }
  return changed;
}

function status() {
  const row = get('SELECT draft = published AS same, updated_at, published_at FROM settings WHERE key = ?', SETTINGS_KEY);
  return row ? { hasDraft: !row.same, updatedAt: row.updated_at, publishedAt: row.published_at } : { hasDraft: false };
}


module.exports = { DEFAULTS, FONTS, read, sanitize, saveDraft, publish, status, migrateAccent, migrateHomeLayout };
