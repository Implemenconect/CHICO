'use strict';
/**
 * ProLeis importer (Câmara Municipal de Rio Verde).
 *
 * The Câmara publishes its bills at https://proleis.goyas.com.br/consulta. The
 * same URL answers JSON (DataTables format) when requested with
 * "X-Requested-With: XMLHttpRequest", filtered by the councilor id ("autor").
 * Each bill becomes a "projeto" item of the Mandato module:
 *  - new bills are created (published by default; withdrawn bills stay as drafts);
 *  - known bills get their situation, law number, PDFs and date refreshed;
 *  - title, description, images and publication status edited in the panel are kept.
 */
const { get, run, tx } = require('./db');
const { moduleByKey } = require('./schema');
const crud = require('./crud');
const { audit } = require('./auth');

const BASE = 'https://proleis.goyas.com.br';
const DEFAULT_AUTHOR = '224'; // FRANCISCO GRIMALDI DE LIMA (Chico KGL)
const FETCH_TIMEOUT_MS = 20000;
const MAX_BYTES = 5 * 1024 * 1024;
const SYNC_INTERVAL_MS = 12 * 3600 * 1000;
const KEY_PREFIX = 'proleis:';

const authorId = () => {
  const v = String(process.env.PROLEIS_AUTOR || DEFAULT_AUTHOR).trim();
  if (!/^\d{1,6}$/.test(v)) throw new Error('PROLEIS_AUTOR deve ser o número do vereador no ProLeis.');
  return v;
};
const consultaUrl = (autor) => `${BASE}/consulta?descricao=&numproj=&numlei=&ano=0&mes=0&autor=${autor}&complementar=&status=0`;

// ---- Text helpers ----------------------------------------------------------

const ACRONYMS = new Set(['go', 'sus', 'tea', 'pcd', 'ubs', 'cmei', 'covid', 'fampe', 'paci', 'ii', 'iii', 'iv']);
const PROPER = [['rio verde', 'Rio Verde'], ['goiás', 'Goiás'], ['brasil', 'Brasil']];

/** "DISPÕE SOBRE ... RIO VERDE-GO" → "Dispõe sobre ... Rio Verde-GO". Exported for tests. */
function sentenceCase(text) {
  const raw = String(text || '').replace(/\s+/g, ' ').trim();
  if (!raw || raw !== raw.toUpperCase()) return raw;
  let s = raw.toLowerCase()
    .replace(/\(([^)]+)\)/g, (_, inner) => `(${inner.toUpperCase()})`)
    .replace(/[\p{L}\d]+/gu, (w) => (ACRONYMS.has(w) ? w.toUpperCase() : w))
    .replace(/(\d)-(\d{4})/g, '$1/$2');
  PROPER.forEach(([from, to]) => { s = s.split(from).join(to); });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const brToIso = (d) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(d || '').trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
};
const isoToBr = (d) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Pulls the PDF path out of the DataTables cell HTML, only if it is a ProLeis file. */
function pdfUrl(cell) {
  const m = /href="(\/file\/lei\/[\w.-]+\.pdf)"/i.exec(String(cell || '').replace(/\\\//g, '/'));
  return m ? BASE + m[1] : '';
}

/** Maps the Câmara/Executive situation to the portal's progress steps. */
function progressOf(row) {
  const leg = String(row.situacao_leg || '').toLowerCase();
  const exc = String(row.situacao_exc || '').toLowerCase();
  if (exc.startsWith('sancion') || exc.startsWith('promulg') || row.leinum) return 'sancionado';
  if (exc.startsWith('vetad')) return 'vetado';
  if (leg.startsWith('retirad') || exc.startsWith('retirad')) return 'retirado';
  if (leg.startsWith('aprovad')) return 'aprovado';
  return 'em_tramitacao';
}

/**
 * One ProLeis row → fields of a Mandato item. Exported for tests.
 * @returns {null | {key:string, title:string, description:string, number:string, date:string, progress:string, content:string, external_url:string, category:string}}
 */
function toMandateItem(row) {
  if (!row || !Number.isInteger(Number(row.id)) || !row.nome) return null;
  const date = brToIso(row.data);
  const year = date.slice(0, 4);
  const complementar = Number(row.complementar) === 2;
  const kind = complementar ? 'Projeto de Lei Complementar' : 'Projeto de Lei';
  const projNo = row.numprolei ? `${row.numprolei}${year ? `/${year}` : ''}` : '';
  const law = String(row.leinum || '').trim();
  const ementa = sentenceCase(row.nome);
  const projPdf = pdfUrl(row.pro);
  const lawPdf = pdfUrl(row.teor);
  const progress = progressOf(row);

  const steps = [
    row.situacao_leg ? `<li><strong>Câmara:</strong> ${esc(row.situacao_leg)}${row.datadecisao ? ` em ${isoToBr(row.datadecisao)}` : ''}</li>` : '',
    row.situacao_exc && progress !== 'retirado' ? `<li><strong>Executivo:</strong> ${esc(row.situacao_exc)}${row.datasancao ? ` em ${isoToBr(row.datasancao)}` : ''}</li>` : '',
    law ? `<li><strong>Virou a Lei Municipal nº ${esc(law)}</strong></li>` : '',
  ].join('');
  const links = [
    projPdf ? `<a href="${projPdf}" target="_blank" rel="noopener">Texto do projeto (PDF)</a>` : '',
    lawPdf ? `<a href="${lawPdf}" target="_blank" rel="noopener">Texto da lei (PDF)</a>` : '',
  ].filter(Boolean).join(' · ');

  const content = [
    `<p><strong>${kind}${projNo ? ` nº ${esc(projNo)}` : ''}</strong>${date ? ` · apresentado em ${esc(row.data)}` : ''}</p>`,
    `<p>${esc(ementa)}</p>`,
    steps ? `<ul>${steps}</ul>` : '',
    links ? `<p>${links}</p>` : '',
    `<p><em>Dados importados automaticamente do <a href="${BASE}/consulta" target="_blank" rel="noopener">ProLeis da Câmara Municipal de Rio Verde</a>.</em></p>`,
  ].join('');

  return {
    key: `${KEY_PREFIX}${Number(row.id)}`,
    title: ementa.slice(0, 220),
    description: `${kind}${projNo ? ` nº ${projNo}` : ''}${law ? ` · Lei nº ${law}` : ''}`,
    number: `${complementar ? 'PLC' : 'PL'} ${projNo}${law ? ` · Lei ${law}` : ''}`.trim(),
    date,
    progress,
    content,
    external_url: projPdf || lawPdf || `${BASE}/consulta`,
    category: complementar ? 'Lei complementar' : '',
  };
}

// ---- Fetch + apply ---------------------------------------------------------

async function fetchRows(autor) {
  const res = await fetch(consultaUrl(autor), {
    redirect: 'error',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json', 'User-Agent': 'PortalDoVereador/1.0 (sincronizacao ProLeis)' },
  });
  if (!res.ok) throw new Error(`ProLeis respondeu HTTP ${res.status}.`);
  const text = await res.text();
  if (text.length > MAX_BYTES) throw new Error('Resposta do ProLeis muito grande.');
  let json;
  try { json = JSON.parse(text); } catch { throw new Error('ProLeis não retornou JSON (o sistema pode ter mudado).'); }
  if (!json || !Array.isArray(json.data)) throw new Error('Formato inesperado na resposta do ProLeis.');
  return json.data;
}

/** Upserts the rows into the Mandato module. Exported for tests. */
function applyRows(rows) {
  const mod = moduleByKey('mandate');
  const autoPublish = process.env.PROLEIS_AUTO_PUBLISH !== '0';
  let created = 0;
  let updated = 0;
  tx(() => {
    rows.map(toMandateItem).filter(Boolean).forEach((item) => {
      const { key, ...data } = item;
      const existing = get('SELECT id, title, progress, status FROM mandate WHERE external_key = ?', key);
      if (existing) {
        // Only casing fixes reach the title; a title reworded in the panel is kept.
        const title = String(existing.title).toLowerCase() === data.title.toLowerCase() ? data.title : existing.title;
        // A bill that has just been withdrawn leaves the site; republishing it in the panel sticks.
        const status = data.progress === 'retirado' && existing.progress !== 'retirado' ? 'draft' : existing.status;
        run(`UPDATE mandate SET title = ?, status = ?, number = ?, date = ?, progress = ?, content = ?, external_url = ?, updated_at = datetime('now') WHERE id = ?`,
          title, status, data.number, data.date, data.progress, data.content, data.external_url, existing.id);
        updated += 1;
        return;
      }
      crud.create(mod, { ...data, type: 'projeto', external_key: key, status: autoPublish && data.progress !== 'retirado' ? 'published' : 'draft' }, null, { system: true });
      created += 1;
    });
  });
  return { created, updated };
}

const state = { last: null };
let running = null;

async function syncOnce(user = null, fetcher = fetchRows) {
  if (running) return running;
  running = (async () => {
    const at = crud.localNow().replace('T', ' ');
    try {
      const rows = await fetcher(authorId());
      const { created, updated } = applyRows(rows);
      state.last = { ok: true, at, total: rows.length, created, updated, status: `OK: ${rows.length} projetos no ProLeis · ${created} novos · ${updated} atualizados` };
      if (user) audit(user, 'sync', 'mandate', null, `Sincronizou projetos de lei do ProLeis (${created} novos)`);
    } catch (err) {
      state.last = { ok: false, at, status: `Erro: ${err.message}` };
    }
    return state.last;
  })();
  try { return await running; } finally { running = null; }
}

function startScheduler() {
  const tick = () => syncOnce().then((r) => { if (!r.ok) process.stderr.write(`[proleis] ${r.status}\n`); });
  setTimeout(tick, 20 * 1000).unref();
  setInterval(tick, SYNC_INTERVAL_MS).unref();
}

module.exports = { sentenceCase, toMandateItem, applyRows, syncOnce, startScheduler, lastStatus: () => state.last };
