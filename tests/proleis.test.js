'use strict';
/**
 * ProLeis importer: row mapping and upsert into the Mandato module.
 * Uses rows shaped like the real JSON of proleis.goyas.com.br/consulta; no network.
 */
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-proleis-'));
const TEST_PASSWORD = `T${require('node:crypto').randomBytes(9).toString('base64url')}9a`;
process.env.ADMIN_PASSWORD = TEST_PASSWORD;
process.env.SEED_DEMO = '0';

const { seedIfEmpty } = require('../server/seed.js');
const { all, get, run } = require('../server/db');
const proleis = require('../server/proleis');

const pdf = (name) => `<a class="btn-pdf" href="\\/file\\/lei\\/${name}.pdf" target="_blank" title="Abrir PDF"><i class="fa fa-file-pdf-o"></i></a>`;
const SANCIONADO = {
  id: 8888, numprolei: 29, data: '11/02/2026', complementar: 1, leinum: '7.842',
  nome: 'DISPÕE SOBRE A INSTITUIÇÃO DO DIA MUNICIPAL DO FORRÓ NO MUNICÍPIO DE RIO VERDE-GO, E DÁ OUTRAS PROVIDÊNCIAS',
  situacao_leg: 'Aprovado', datadecisao: '2026-03-20', situacao_exc: 'Sancionado', datasancao: '2026-03-23',
  pro: pdf('LEI-PRO8888'), teor: pdf('LEI-TEOR8888'),
};
const RETIRADO = {
  id: 8556, numprolei: 399, data: '23/06/2025', complementar: 2, leinum: '',
  nome: 'ALTERA A LEI COMPLEMENTAR N 5.727-2009, QUE INSTITUI O CÓDIGO TRIBUTÁRIO DO MUNICÍPIO DE RIO VERDE',
  situacao_leg: 'Retirado', datadecisao: '2025-10-23', situacao_exc: 'Pendente', pro: pdf('LEI-PRO8556'), teor: '',
};

before(() => { seedIfEmpty(); });

test('ementa in caps becomes readable sentence case, keeping acronyms and city name', () => {
  assert.equal(proleis.sentenceCase(SANCIONADO.nome), 'Dispõe sobre a instituição do dia municipal do forró no município de Rio Verde-GO, e dá outras providências');
  assert.equal(proleis.sentenceCase('INSTITUI O PROGRAMA DE APOIO AO CUIDADOR INDEPENDENTE (PACI)'), 'Institui o programa de apoio ao cuidador independente (PACI)');
  assert.equal(proleis.sentenceCase('Já em caixa mista'), 'Já em caixa mista');
});

test('a sanctioned bill maps to a "projeto" with law number, PDFs and the "sancionado" step', () => {
  const item = proleis.toMandateItem(SANCIONADO);
  assert.equal(item.key, 'proleis:8888');
  assert.equal(item.date, '2026-02-11');
  assert.equal(item.progress, 'sancionado');
  assert.equal(item.number, 'PL 29/2026 · Lei 7.842');
  assert.equal(item.external_url, 'https://proleis.goyas.com.br/file/lei/LEI-PRO8888.pdf');
  assert.match(item.content, /Lei Municipal nº 7\.842/);
  assert.match(item.content, /LEI-TEOR8888\.pdf/);
});

test('a withdrawn complementary bill maps to "retirado" without an Executive step', () => {
  const item = proleis.toMandateItem(RETIRADO);
  assert.equal(item.progress, 'retirado');
  assert.equal(item.number, 'PLC 399/2025');
  assert.equal(item.category, 'Lei complementar');
  assert.match(item.title, /5\.727\/2009/);
  assert.doesNotMatch(item.content, /Executivo/);
});

test('rows without id or ementa, and PDF links outside ProLeis files, are ignored', () => {
  assert.equal(proleis.toMandateItem({ id: 'x', nome: 'A' }), null);
  assert.equal(proleis.toMandateItem({ id: 1 }), null);
  const evil = proleis.toMandateItem({ ...SANCIONADO, pro: '<a href="https://evil.example/x.pdf">x</a>', teor: '' });
  assert.equal(evil.external_url, 'https://proleis.goyas.com.br/consulta');
});

test('sync creates published items once, then refreshes situation but keeps panel edits', async () => {
  const pending = { ...SANCIONADO, leinum: '', situacao_exc: 'Pendente', datasancao: null, teor: '' };
  const first = await proleis.syncOnce(null, async () => [pending, RETIRADO]);
  assert.equal(first.ok, true);
  assert.equal(first.created, 2);
  const row = get("SELECT * FROM mandate WHERE external_key = 'proleis:8888'");
  assert.equal(row.type, 'projeto');
  assert.equal(row.status, 'published');
  assert.equal(row.progress, 'aprovado');

  run("UPDATE mandate SET title = 'Dia Municipal do Forró', status = 'draft' WHERE id = ?", row.id);
  const second = await proleis.syncOnce(null, async () => [SANCIONADO, RETIRADO]);
  assert.deepEqual([second.created, second.updated], [0, 2]);
  const after = get('SELECT * FROM mandate WHERE id = ?', row.id);
  assert.equal(after.progress, 'sancionado');
  assert.equal(after.title, 'Dia Municipal do Forró');
  assert.equal(after.status, 'draft');
  assert.equal(all("SELECT id FROM mandate WHERE external_key LIKE 'proleis:%'").length, 2);
});

test('withdrawn bills stay off the site: created as draft, unpublished when withdrawn, panel republish sticks', async () => {
  const novo = { ...SANCIONADO, id: 9001, numprolei: 500, leinum: '', situacao_exc: 'Pendente', teor: '' };
  await proleis.syncOnce(null, async () => [novo, { ...RETIRADO, id: 9002 }]);
  assert.equal(get("SELECT status FROM mandate WHERE external_key = 'proleis:9002'").status, 'draft');
  assert.equal(get("SELECT status FROM mandate WHERE external_key = 'proleis:9001'").status, 'published');

  const withdrawn = { ...novo, situacao_leg: 'Retirado' };
  await proleis.syncOnce(null, async () => [withdrawn]);
  assert.equal(get("SELECT status FROM mandate WHERE external_key = 'proleis:9001'").status, 'draft');

  run("UPDATE mandate SET status = 'published' WHERE external_key = 'proleis:9001'");
  await proleis.syncOnce(null, async () => [withdrawn]);
  assert.equal(get("SELECT status FROM mandate WHERE external_key = 'proleis:9001'").status, 'published');
});

test('a failed fetch reports the error and changes nothing', async () => {
  const count = all('SELECT id FROM mandate').length;
  const r = await proleis.syncOnce(null, async () => { throw new Error('HTTP 503'); });
  assert.equal(r.ok, false);
  assert.match(r.status, /HTTP 503/);
  assert.equal(all('SELECT id FROM mandate').length, count);
});
