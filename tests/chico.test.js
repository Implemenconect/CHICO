'use strict';
/**
 * API tests for the Chico KGL layout: home banners, nested menu (Mandato ▾),
 * the "sugestão" ticket type and the portal defaults. Runs against a throwaway database.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-chico-'));
process.env.DATA_DIR = TMP;
process.env.ADMIN_EMAIL = 'admin@teste.local';
const TEST_PASSWORD = `T${require('node:crypto').randomBytes(9).toString('base64url')}9a`;
process.env.ADMIN_PASSWORD = TEST_PASSWORD;
process.env.SEED_DEMO = '0';

const app = require('../server/index.js');
const { seedIfEmpty } = require('../server/seed.js');

let server;
let base;
let cookie = '';

async function call(method, url, { body, form, auth = true } = {}) {
  const h = { 'X-Requested-With': 'portal' };
  if (auth && cookie) h.Cookie = cookie;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { h['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(base + url, { method, headers: h, body: payload });
  const set = res.headers.get('set-cookie');
  if (set && set.startsWith('pv_session=')) cookie = set.split(';')[0];
  return { status: res.status, json: await res.json().catch(() => null) };
}

before(async () => {
  seedIfEmpty();
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
  const r = await call('POST', '/api/admin/auth/login', { body: { email: 'admin@teste.local', password: TEST_PASSWORD } });
  assert.equal(r.status, 200);
});

after(() => { server.close(); });

test('portal defaults carry the Chico KGL identity and home order of the layout', async () => {
  const { json } = await call('GET', '/api/site', { auth: false });
  const s = json.data.settings;
  assert.equal(s.identity.councilorName, 'Chico KGL');
  assert.equal(s.identity.city, 'Rio Verde');
  assert.equal(s.identity.logoFooter, '/uploads/logo-branco.webp');
  const on = s.home.sections.filter((x) => x.enabled).map((x) => x.key);
  assert.deepEqual(on, ['about', 'news', 'idea', 'social', 'proposals', 'cta']);
  assert.equal(s.map, undefined);
  assert.equal(s.social.instagramFeed, 'https://www.instagram.com/chicokgl/');
});

test('fresh install ships the sourced biography and news, with source links', async () => {
  const { json } = await call('GET', '/api/site', { auth: false });
  assert.ok(json.data.settings.about.timeline.length >= 8);
  assert.match(json.data.settings.about.trajectory, /37\.048/);
  const news = await call('GET', '/api/news', { auth: false });
  const honra = news.json.data.find((n) => /Honra ao Mérito/.test(n.title));
  assert.ok(honra, 'sourced news item must be published');
  const full = await call('GET', `/api/news/${honra.slug}`, { auth: false });
  assert.match(full.json.data.item.content, /href="https:\/\/rioverde\.go\.leg\.br\//);
});

test('menu items nest under their parent; the Mandato submenu lists the mandate types', async () => {
  const { json } = await call('GET', '/api/site', { auth: false });
  const labels = json.data.menu.map((m) => m.label);
  assert.deepEqual(labels, ['Início', 'Biografia', 'Notícias', 'Mandato', 'Denúncias e Sugestões', 'Contato']);
  const mandato = json.data.menu.find((m) => m.label === 'Mandato');
  assert.deepEqual(mandato.children.map((c) => c.url), [
    '/mandato?type=projeto', '/mandato?type=requerimento', '/mandato?type=indicacao',
    '/mandato?type=fiscalizacao', '/mandato?type=resultado', '/mandato',
  ]);
  assert.ok(json.data.menu.every((m) => !('parent' in m)), 'internal parent field is not exposed');
});

test('an item whose parent does not exist stays in the main menu', async () => {
  const r = await call('POST', '/api/admin/m/menu', { body: { label: 'Galeria', url: '/galeria', parent: 'Inexistente', active: 1 } });
  assert.equal(r.status, 201);
  const { json } = await call('GET', '/api/site', { auth: false });
  const item = json.data.menu.find((m) => m.label === 'Galeria');
  assert.ok(item, 'orphan item shown at top level');
  assert.deepEqual(item.children, []);
});

test('home returns only active banners with an image, in panel order', async () => {
  const mk = (body) => call('POST', '/api/admin/m/banners', { body });
  assert.equal((await mk({ title: 'Primeiro', image: '/uploads/demo/obra.svg', url: '/mandato', active: 1 })).status, 201);
  assert.equal((await mk({ title: 'Inativo', image: '/uploads/demo/praca.svg', active: 0 })).status, 201);
  assert.equal((await mk({ title: 'Segundo', image: '/uploads/demo/saude.svg', image_mobile: '/uploads/demo/praca.svg', active: 1 })).status, 201);
  const { json } = await call('GET', '/api/home', { auth: false });
  assert.deepEqual(json.data.banners.map((b) => b.title), ['Primeiro', 'Segundo']);
  assert.equal(json.data.banners[1].image_mobile, '/uploads/demo/praca.svg');
});

test('a banner without artwork is rejected', async () => {
  const r = await call('POST', '/api/admin/m/banners', { body: { title: 'Sem imagem', active: 1 } });
  assert.equal(r.status, 400);
});

test('banner links refuse javascript: URLs', async () => {
  const r = await call('POST', '/api/admin/m/banners', { body: { title: 'XSS', image: '/uploads/demo/obra.svg', url: 'javascript:alert(1)', active: 1 } });
  assert.equal(r.status, 400);
});

test('citizens can send a suggestion and track it', async () => {
  const site = await call('GET', '/api/site', { auth: false });
  assert.ok(site.json.data.ticketTypes.some((t) => t.value === 'sugestao'));
  const form = new FormData();
  form.set('anonymous', '1');
  form.set('type', 'sugestao');
  form.set('description', 'Sugiro instalar mais bancos e sombra na praça do bairro.');
  const r = await call('POST', '/api/tickets', { form, auth: false });
  assert.equal(r.status, 201);
  const t = await call('GET', `/api/tickets/track?protocol=${r.json.data.protocol}&code=${r.json.data.code}`, { auth: false });
  assert.equal(t.status, 200);
  assert.equal(t.json.data.type, 'sugestao');
});

test('old yellow saved in the theme is upgraded to the logo yellow; a custom color is kept', () => {
  const settings = require('../server/settings');
  const { run, get } = require('../server/db');
  const base = settings.read('published');
  const old = JSON.stringify({ ...base, theme: { ...base.theme, accent: '#ffc20e' } });
  const custom = JSON.stringify({ ...base, theme: { ...base.theme, accent: '#AA00AA' } });
  run("UPDATE settings SET published = ?, draft = ? WHERE key = 'site'", old, custom);
  assert.equal(settings.migrateAccent(), 1);
  assert.equal(settings.read('published').theme.accent, '#FDD020');
  assert.equal(settings.read('draft').theme.accent, '#AA00AA');
  assert.equal(settings.migrateAccent(), 0);
  run("UPDATE settings SET draft = published WHERE key = 'site'");
  assert.ok(get("SELECT key FROM settings WHERE key = 'site'"));
});

test('settings saved before the cleanup lose the map and retired sections, and get missing sections back', () => {
  const settings = require('../server/settings');
  const { run } = require('../server/db');
  const base = settings.read('published');
  const legacy = {
    ...base,
    map: { centerLat: 1, centerLng: 2, zoom: 10 },
    social: { ...base.social, instagramFeed: 'https://www.instagram.com/chicokgl/' },
    home: { sections: [{ key: 'jobs', enabled: true }, { key: 'news', enabled: true, title: 'Notícias' }, { key: 'cta', enabled: false }] },
  };
  run("UPDATE settings SET published = ? WHERE key = 'site'", JSON.stringify(legacy));
  const read = settings.read('published');
  assert.deepEqual(read.home.sections.map((x) => x.key), ['news', 'cta', 'about', 'idea', 'social', 'proposals', 'shortcuts', 'mandate']);
  assert.equal(read.home.sections.find((x) => x.key === 'cta').enabled, false);
  assert.equal(read.map, undefined);
  assert.equal(read.social.instagramFeed, 'https://www.instagram.com/chicokgl/');
  assert.equal(read.social.instagram, base.social.instagram);
  run("UPDATE settings SET published = draft WHERE key = 'site'");
});

test('menu items and shortcuts pointing to retired pages are taken out at startup', () => {
  const { removeRetiredLinks } = require('../server/seed');
  const { run, all } = require('../server/db');
  run("INSERT INTO menu_items (label, url, active, sort) VALUES ('Redes Sociais', '/redes', 1, 99), ('Mapa', '/mapa/', 1, 98), ('Vagas', '/empregos?x=1', 1, 97)");
  run("INSERT INTO shortcuts (title, icon, url, active, sort) VALUES ('Cursos', 'graduation', '/cursos', 1, 99), ('Notícias', 'newspaper', '/noticias', 1, 98)");
  assert.equal(removeRetiredLinks(), 4);
  const urls = [...all('SELECT url FROM menu_items'), ...all('SELECT url FROM shortcuts')].map((r) => r.url);
  for (const u of ['/redes', '/mapa/', '/empregos?x=1', '/cursos']) assert.ok(!urls.includes(u), u);
  assert.ok(urls.includes('/noticias'));
  assert.equal(removeRetiredLinks(), 0);
});

test('theme colors and font saved in the panel are injected with priority over the CSS defaults', async () => {
  const settings = require('../server/settings');
  const { run } = require('../server/db');
  const current = settings.read('published');
  const themed = { ...current, theme: { ...current.theme, accent: '#FFDF61', primary: '#102030', font: 'Inter' } };
  run("UPDATE settings SET published = ? WHERE key = 'site'", JSON.stringify(themed));
  const page = await (await fetch(`${base}/`)).text();
  const style = page.match(/<style>(html:root\{[^<]*)<\/style>/);
  assert.ok(style, 'theme block must use html:root to beat site.css :root');
  assert.match(style[1], /--yellow:#FFDF61/);
  assert.match(style[1], /--navy:#102030/);
  assert.match(style[1], /--font:'Inter'/);
  assert.ok(page.indexOf('family=Inter') > -1);
  run("UPDATE settings SET published = draft WHERE key = 'site'");
});

test('Instagram feed profile is normalized and invalid values are refused', () => {
  const settings = require('../server/settings');
  const base = settings.read('draft');
  const feed = (v) => settings.sanitize({ ...base, social: { ...base.social, instagramFeed: v } }).social.instagramFeed;
  assert.equal(feed('instagram.com/chicokgl/?hl=pt'), 'https://www.instagram.com/chicokgl/');
  assert.equal(feed('@chicokgl'), 'https://www.instagram.com/chicokgl/');
  assert.equal(feed(''), '');
  assert.throws(() => feed('https://instagram.com/<script>'), /Instagram inválido/);
});

test('saved settings switch once to the campaign home layout, later edits are kept', () => {
  const settings = require('../server/settings');
  const { run } = require('../server/db');
  const base = settings.read('draft');
  const old = { ...base, home: { sections: [{ key: 'shortcuts', enabled: true, title: 'Atalhos' }, { key: 'cta', enabled: true, title: 'Denúncias' }] } };
  run("UPDATE settings SET draft = ?, published = ? WHERE key = 'site'", JSON.stringify(old), JSON.stringify(old));
  assert.equal(settings.migrateHomeLayout(), 2);
  const keys = settings.read('published').home.sections.filter((x) => x.enabled).map((x) => x.key);
  assert.deepEqual(keys, ['about', 'news', 'idea', 'social', 'proposals', 'cta']);
  assert.equal(settings.migrateHomeLayout(), 0);
  run("UPDATE settings SET draft = ?, published = ? WHERE key = 'site'", JSON.stringify(base), JSON.stringify(base));
});

test('campaign banners are added once, with desktop and phone artwork that exists on disk', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { seedCampaignBanners, CAMPAIGN_BANNERS } = require('../server/seed');
  const { all, run } = require('../server/db');
  run("DELETE FROM settings WHERE key = 'seed:campaign-banners'");
  run("DELETE FROM banners WHERE image LIKE '/uploads/banners/%'");
  assert.equal(seedCampaignBanners(), CAMPAIGN_BANNERS.length);
  const rows = all("SELECT image, image_mobile, active FROM banners WHERE image LIKE '/uploads/banners/%'");
  assert.equal(rows.length, CAMPAIGN_BANNERS.length);
  for (const r of rows) {
    assert.equal(r.active, 1);
    for (const f of [r.image, r.image_mobile]) assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', f)), f);
  }
  run("DELETE FROM banners WHERE image LIKE '/uploads/banners/%'");
  assert.equal(seedCampaignBanners(), 0, 'deleted in the panel: not added again');
  assert.equal(all("SELECT id FROM banners WHERE image LIKE '/uploads/banners/%'").length, 0);
});
