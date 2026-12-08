'use strict';
/**
 * First-run seed. Creates: the initial administrator, the default portal
 * configuration, navigation menu and service shortcuts. It also inserts a small
 * set of DEMONSTRATION items (is_demo = 1) so the layout can be evaluated; they
 * are labelled "Exemplo" on the public site and can be removed with one click
 * in the dashboard ("Remover conteúdo de exemplo").
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { get, run, tx, DATA_DIR, db } = require('./db');
const { moduleByKey, MODULES } = require('./schema');
const auth = require('./auth');
const crud = require('./crud');
const settings = require('./settings');
const { NEWS } = require('./content');

// [label, url, highlight, parent label]
const MENU = [
  ['Início', '/'], ['Biografia', '/quem-sou'], ['Notícias', '/noticias'], ['Mandato', '/mandato'],
  ['Projetos de Lei', '/mandato?type=projeto', 0, 'Mandato'], ['Requerimentos', '/mandato?type=requerimento', 0, 'Mandato'],
  ['Indicações', '/mandato?type=indicacao', 0, 'Mandato'], ['Fiscalizações', '/mandato?type=fiscalizacao', 0, 'Mandato'],
  ['Resultados', '/mandato?type=resultado', 0, 'Mandato'], ['Todas as ações', '/mandato', 0, 'Mandato'],
  ['Denúncias e Sugestões', '/denuncias'], ['Contato', '/fale-comigo'],
];

// The last shortcut is shown as the highlighted (yellow) call to action.
const SHORTCUTS = [
  ['Projetos de Lei', 'Leis propostas pelo vereador', 'handshake', '/mandato?type=projeto'],
  ['Requerimentos', 'Pedidos de informação e providências', 'file', '/mandato?type=requerimento'],
  ['Indicações', 'Sugestões enviadas ao Executivo', 'megaphone', '/mandato?type=indicacao'],
  ['Fiscalizações', 'Obras e serviços acompanhados', 'search', '/mandato?type=fiscalizacao'],
  ['Resultados', 'O que já virou realidade', 'chart', '/mandato?type=resultado'],
  ['Acompanhe o Mandato', 'Todas as ações do gabinete', 'arrow', '/mandato'],
];

// Photos of the councilor shown in the Biography gallery (album "Quem sou"). Real content, not demo.
const BIO_PHOTOS = [
  ['Chico KGL na tribuna', '/uploads/chico-tribuna-1.webp'],
  ['Chico KGL discursa em sessão', '/uploads/chico-tribuna-2.webp'],
];

const iso = (days) => {
  const d = new Date(Date.now() + days * 864e5 - new Date().getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
};

function demoContent() {
  const D = '/uploads/demo';
  return {
    banners: [
      { title: 'Sua voz muda a cidade! Denúncias anônimas e sugestões com protocolo de acompanhamento.', image: `${D}/banner-denuncias.svg`, url: '/denuncias', active: 1 },
    ],
    news: [
      { title: 'Exemplo: Chico KGL cobra melhorias nas vias do bairro Jardim das Acácias', summary: 'Notícia de demonstração para visualizar o layout. Edite ou exclua no painel.', category: 'Infraestrutura', author: 'Assessoria', featured: 1, status: 'published', publish_at: iso(-1), cover: `${D}/obra.svg`, content: '<p>Este é um <strong>conteúdo de exemplo</strong>. Substitua pelo texto real no painel em <em>Notícias</em>.</p>' },
      { title: 'Exemplo: solicitada ampliação do atendimento na UBS do Setor Central', summary: 'Conteúdo de demonstração.', category: 'Saúde', author: 'Assessoria', status: 'published', publish_at: iso(-2), cover: `${D}/saude.svg`, content: '<p>Conteúdo de exemplo.</p>' },
      { title: 'Exemplo: pedido de revitalização da praça do Setor Universitário avança na Câmara', summary: 'Conteúdo de demonstração.', category: 'Cidade', author: 'Assessoria', status: 'published', publish_at: iso(-3), cover: `${D}/praca.svg`, content: '<p>Conteúdo de exemplo.</p>' },
      { title: 'Exemplo: indicação para reforço na iluminação pública é apresentada', summary: 'Conteúdo de demonstração.', category: 'Iluminação', author: 'Assessoria', status: 'published', publish_at: iso(-5), cover: `${D}/iluminacao.svg`, content: '<p>Conteúdo de exemplo.</p>' },
    ],
    mandate: [
      { type: 'projeto', title: 'Exemplo: projeto de lei de incentivo ao esporte nos bairros', description: 'Item de demonstração do módulo Mandato.', date: iso(-20).slice(0, 10), progress: 'em_tramitacao', status: 'published', category: 'Esporte' },
      { type: 'requerimento', title: 'Exemplo: requerimento de recapeamento de vias', description: 'Item de demonstração.', date: iso(-15).slice(0, 10), progress: 'protocolado', status: 'published', category: 'Infraestrutura' },
      { type: 'indicacao', title: 'Exemplo: indicação de reforço na iluminação pública', description: 'Item de demonstração.', date: iso(-12).slice(0, 10), progress: 'atendido', status: 'published', category: 'Iluminação' },
      { type: 'fiscalizacao', title: 'Exemplo: fiscalização de obra de pavimentação', description: 'Item de demonstração.', date: iso(-5).slice(0, 10), progress: 'concluido', status: 'published', category: 'Obras' },
      { type: 'resultado', title: 'Exemplo: praça revitalizada após pedido do gabinete', description: 'Item de demonstração.', date: iso(-2).slice(0, 10), progress: 'concluido', status: 'published', category: 'Cidade' },
    ],
  };
}

/** Pages taken out of the portal (map, social feed, jobs, courses, local businesses). */
const RETIRED_PATHS = ['/mapa', '/redes', '/empregos', '/cursos', '/comercio'];

/**
 * Takes out menu items and shortcuts that still point to retired pages (portals created before they were removed).
 * @returns {number} rows removed
 */
function removeRetiredLinks() {
  const marks = RETIRED_PATHS.map(() => '?').join(', ');
  const bare = "rtrim(CASE WHEN instr(url, '?') > 0 THEN substr(url, 1, instr(url, '?') - 1) ELSE url END, '/')";
  return ['menu_items', 'shortcuts']
    .reduce((n, table) => n + Number(run(`DELETE FROM ${table} WHERE ${bare} IN (${marks})`, ...RETIRED_PATHS).changes), 0);
}

/** Home carousel artwork shipped with the portal (public/uploads/banners, made from the official photos). */
const CAMPAIGN_BANNERS = [
  { title: 'Trabalho, Fiscalização e Resultados para nossa cidade! — Vereador Chico KGL, Rio Verde', file: 'mandato', url: '/mandato' },
  { title: 'Sua voz muda a cidade! Denúncias e sugestões com protocolo', file: 'denuncias', url: '/denuncias' },
  { title: 'Projetos, requerimentos e fiscalização — acompanhe o mandato de perto', file: 'fiscalizacao', url: '/mandato' },
];
/** Settings row that records the one-time insert, so banners deleted in the panel do not come back. */
const BANNERS_MARK = 'seed:campaign-banners';

/** Adds the campaign banners once (the home carousel shows image banners only). Returns how many were added. */
function seedCampaignBanners() {
  if (get('SELECT key FROM settings WHERE key = ?', BANNERS_MARK)) return 0;
  const base = Number(get('SELECT COALESCE(MAX(sort), 0) AS n FROM banners').n);
  tx(() => {
    CAMPAIGN_BANNERS.forEach((b, i) => run(
      'INSERT INTO banners (title, image, image_mobile, url, active, sort) VALUES (?, ?, ?, ?, 1, ?)',
      b.title, `/uploads/banners/${b.file}.webp`, `/uploads/banners/${b.file}-mobile.webp`, b.url, base + i + 1,
    ));
    run("INSERT INTO settings (key, draft, published) VALUES (?, '{}', '{}')", BANNERS_MARK);
  });
  return CAMPAIGN_BANNERS.length;
}

/** Inserts the real, sourced news items that are not in the database yet (matched by title). */
function seedRealContent() {
  const mod = moduleByKey('news');
  let added = 0;
  NEWS.forEach((item) => {
    if (get('SELECT id FROM news WHERE title = ?', item.title)) return;
    crud.create(mod, item, null, { system: true });
    added += 1;
  });
  return added;
}

function seedDemo() {
  const demo = demoContent();
  for (const [key, items] of Object.entries(demo)) {
    const mod = moduleByKey(key);
    items.forEach((item) => crud.create(mod, item, null, { system: true, columns: { is_demo: 1 } }));
  }
}

function seedIfEmpty({ force = false } = {}) {
  if (force) {
    tx(() => {
      MODULES.forEach((m) => run(`DELETE FROM ${m.table}`));
      ['settings', 'users', 'sessions', 'notifications', 'audit_log', 'revisions', 'ticket_notes', 'ticket_history'].forEach((t) => run(`DELETE FROM ${t}`));
    });
  }
  if (get('SELECT id FROM users LIMIT 1')) return false;

  const email = (process.env.ADMIN_EMAIL || 'admin@portal.local').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || `${crypto.randomBytes(6).toString('base64url')}9a`;
  tx(() => {
    run("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')", 'Administrador', email, auth.hashPassword(password));
    if (!get("SELECT key FROM settings WHERE key = 'site'")) settings.saveDraft(settings.DEFAULTS);
    settings.publish();
    MENU.forEach(([label, url, highlight, parent], i) => run('INSERT INTO menu_items (label, url, highlight, parent, active, sort) VALUES (?, ?, ?, ?, 1, ?)', label, url, highlight || 0, parent || '', i + 1));
    SHORTCUTS.forEach(([title, subtitle, icon, url], i) => run('INSERT INTO shortcuts (title, subtitle, icon, url, active, sort) VALUES (?, ?, ?, ?, 1, ?)', title, subtitle, icon, url, i + 1));
    BIO_PHOTOS.forEach(([title, image], i) => run("INSERT INTO gallery (title, image, album, status, sort) VALUES (?, ?, 'Quem sou', 'published', ?)", title, image, i + 1));
    seedRealContent();
    if (process.env.SEED_DEMO === '1') seedDemo();
  });

  if (!process.env.ADMIN_PASSWORD) {
    const file = path.join(DATA_DIR, 'CREDENCIAIS-INICIAIS.txt');
    fs.writeFileSync(file, `Acesso inicial ao painel (/admin)\nE-mail: ${email}\nSenha: ${password}\n\nAltere a senha em "Minha conta" e apague este arquivo.\n`, { mode: 0o600 });
    process.stdout.write(`\n[seed] Administrador criado: ${email}. Senha inicial gravada em ${file}\n`);
  }
  return true;
}

if (require.main === module) {
  seedIfEmpty({ force: process.argv.includes('--force') });
  db.close();
}

module.exports = { seedIfEmpty, seedRealContent, removeRetiredLinks, seedCampaignBanners, RETIRED_PATHS, CAMPAIGN_BANNERS };
