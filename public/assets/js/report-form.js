/**
 * Home "Denúncias e Sugestões" band: navy panel with the call on the left and a compact,
 * one-screen form on the right (tabs Denúncia / Sugestão). Posts to /api/tickets like the full wizard.
 */
import { html, ic, render, api, state, toast } from './lib.js';
import { hlTitle, wave } from './home-blocks.js';

const MAX_FILES = 5;
const MAX_SIZE = 8 * 1024 * 1024;
const FILE_TYPES = /^image\/(jpeg|png|webp)$|^application\/pdf$/;
const MIN_DESCRIPTION = 15;
const SUGGESTION_TYPES = ['sugestao', 'melhoria'];
const DROP_TEXT = 'Clique ou arraste fotos ou documentos';

const MODES = {
  denuncia: {
    label: 'Fazer Denúncia', icon: 'alert', anonymous: true, placeholder: 'Descreva a denúncia: o que acontece, desde quando e quem é afetado…',
    types: (all) => all.filter((t) => !SUGGESTION_TYPES.includes(t.value)),
  },
  sugestao: {
    label: 'Enviar Sugestão', icon: 'bulb', anonymous: false, placeholder: 'Conte sua ideia para melhorar a rua, o bairro ou a cidade…',
    types: (all) => all.filter((t) => SUGGESTION_TYPES.includes(t.value)),
  },
};

const tabs = (mode) => html`<div class="rf-tabs" role="tablist" aria-label="Tipo de envio">
  ${Object.entries(MODES).map(([key, m]) => html`<button type="button" role="tab" class="rf-tab" data-mode="${key}" aria-selected="${key === mode}">${ic(m.icon)} ${m.label}</button>`)}
</div>`;

const identityFields = (hidden) => html`<div class="rf-id" data-id-fields${hidden ? ' hidden' : ''}>
  <div class="field"><label for="rf-name">Seu nome</label><input id="rf-name" name="name" maxlength="120" autocomplete="name" placeholder="Opcional"></div>
  <div class="field"><label for="rf-contact">Telefone ou e-mail <b>*</b></label><input id="rf-contact" name="contact" maxlength="120" autocomplete="tel" placeholder="Para o gabinete dar retorno"></div>
  <label class="check rf-consent"><input type="checkbox" name="consent" value="1"> <span>Autorizo o uso destes dados só para o retorno, conforme a <a href="/privacidade" target="_blank">política de privacidade</a>.</span></label>
</div>`;

function formTpl(mode) {
  const m = MODES[mode];
  const types = m.types(state.site.ticketTypes);
  return html`${tabs(mode)}
  <form class="rf-form" novalidate>
    <div class="field"><label for="rf-type">Assunto <b>*</b></label>
      <select id="rf-type" name="type" required><option value="">Selecione o assunto</option>${types.map((t) => html`<option value="${t.value}">${t.label}</option>`)}</select></div>
    <div class="field"><label for="rf-loc">Local <span>(opcional)</span></label><input id="rf-loc" name="location" maxlength="300" placeholder="Ex.: Bairro, rua, referência"></div>
    <div class="field"><label for="rf-desc">Descrição <b>*</b></label><textarea id="rf-desc" name="description" maxlength="4000" required placeholder="${m.placeholder}"></textarea></div>
    <div class="field"><span class="label">Anexar arquivos <span>(opcional)</span></span>
      <label class="rf-drop" for="rf-files">${ic('upload')}<span data-files-label>${DROP_TEXT}</span><small>JPG, PNG, WEBP ou PDF · até ${MAX_FILES} arquivos de 8 MB</small></label>
      <input id="rf-files" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple class="sr-only"></div>
    ${identityFields(m.anonymous)}
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div class="rf-foot">
      <label class="check rf-anon"><input type="checkbox" name="anonymous" value="1" ${m.anonymous ? 'checked' : ''}> <span>Enviar de forma anônima</span>
        <span class="rf-tip" tabindex="0" title="Sem nome nem contato. Não registramos o IP e removemos a localização (GPS) das fotos.">${ic('shield')}</span></label>
      <button class="btn btn-yellow rf-send" type="submit">${ic('megaphone')} Enviar</button>
    </div>
  </form>`;
}

const successTpl = ({ protocol, code }) => html`<div class="rf-done" role="status">
  ${ic('shieldcheck')}
  <h3>Recebemos seu envio!</h3>
  <div class="rf-codes"><div><small>Protocolo</small><strong>${protocol}</strong></div><div><small>Código</small><strong>${code}</strong></div></div>
  <p>Anote os dois: o código não pode ser recuperado depois.</p>
  <div class="rf-actions">
    <a class="btn btn-yellow btn-sm" href="/acompanhar?protocolo=${protocol}&codigo=${code}">${ic('search')} Acompanhar</a>
    <button type="button" class="btn btn-line btn-sm" data-again>Enviar outro</button>
  </div>
</div>`;

/** Keeps only accepted files, warning about the rest. */
function pickFiles(list) {
  const ok = [...list].filter((f) => {
    if (f.size > MAX_SIZE) { toast(`"${f.name}" passa de 8 MB.`, true); return false; }
    if (!FILE_TYPES.test(f.type)) { toast(`"${f.name}": envie JPG, PNG, WEBP ou PDF.`, true); return false; }
    return true;
  });
  if (ok.length > MAX_FILES) toast(`Máximo de ${MAX_FILES} arquivos.`, true);
  return ok.slice(0, MAX_FILES);
}

/** First problem with the form as [message, field], or null when it can be sent. `f` is form.elements. */
function problem(f, anonymous) {
  if (!f.type.value) return ['Escolha o assunto.', f.type];
  if (f.description.value.trim().length < MIN_DESCRIPTION) return [`Descreva com pelo menos ${MIN_DESCRIPTION} caracteres.`, f.description];
  if (!anonymous && !f.contact.value.trim()) return ['Informe um telefone ou e-mail para retorno, ou marque "Enviar de forma anônima".', f.contact];
  if (!anonymous && !f.consent.checked) return ['Marque a autorização de uso dos dados para retorno.', f.consent];
  return null;
}

function buildPayload(f, files, anonymous) {
  const fd = new FormData();
  fd.set('anonymous', anonymous ? '1' : '0');
  ['type', 'description', 'location', 'website'].forEach((k) => fd.set(k, f[k].value));
  if (!anonymous) { fd.set('name', f.name.value); fd.set('contact', f.contact.value); fd.set('consent', '1'); }
  files.forEach((file) => fd.append('attachments', file));
  return fd;
}

function wireFiles(card, onFiles) {
  const input = card.querySelector('#rf-files');
  const drop = card.querySelector('.rf-drop');
  const label = card.querySelector('[data-files-label]');
  const set = (list) => {
    const files = pickFiles(list);
    onFiles(files);
    label.textContent = files.length ? files.map((x) => x.name).join(', ') : DROP_TEXT;
    drop.classList.toggle('has-files', files.length > 0);
  };
  input.addEventListener('change', () => set(input.files));
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); set(e.dataTransfer.files); });
}

async function send(card, form, files, mode) {
  const f = form.elements;
  const anonymous = f.anonymous.checked;
  const issue = problem(f, anonymous);
  if (issue) { toast(issue[0], true); issue[1].focus(); return; }
  const btn = form.querySelector('.rf-send');
  btn.disabled = true;
  try {
    const { data } = await api('/tickets', { method: 'POST', form: buildPayload(f, files, anonymous) });
    render(card, successTpl(data));
    card.querySelector('[data-again]').addEventListener('click', () => mount(card, mode));
  } catch (err) {
    toast(err.message, true);
    btn.disabled = false;
  }
}

/** Draws the form inside `card` and wires tabs, files, anonymity and sending. */
function mount(card, mode) {
  render(card, formTpl(mode));
  const f = card.querySelector('form');
  let files = [];
  card.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => mount(card, b.dataset.mode)));
  wireFiles(card, (list) => { files = list; });
  const idFields = card.querySelector('[data-id-fields]');
  f.elements.anonymous.addEventListener('change', () => { idFields.hidden = f.elements.anonymous.checked; });
  f.addEventListener('submit', (e) => { e.preventDefault(); send(card, f, files, mode); });
}

/** "Faça uma Denúncia": megaphone call; "Enviar Denúncia" opens the form right inside the band. */
export const reportSec = (sec) => html`<section class="band report-band" id="denuncias" aria-labelledby="report-h">
  ${wave('top')}
  <div class="wrap">
    <div class="report-call">
      <div class="report-art" aria-hidden="true"><span class="ra-mega">${ic('megaphone')}</span><span class="ra-alert">${ic('alert')}</span></div>
      <div class="report-text">
        <h2 class="band-title" id="report-h">${hlTitle(sec.title)}</h2>
        ${sec.subtitle ? html`<p>${sec.subtitle}</p>` : ''}
        <div class="report-actions">
          <button type="button" class="btn btn-yellow btn-lg" data-open-report aria-expanded="false" aria-controls="report-form">${ic('send')} Enviar Denúncia ${ic('arrow')}</button>
          <a class="report-more" href="/acompanhar">${ic('search')} Acompanhar um protocolo</a>
        </div>
      </div>
    </div>
    <div class="report-form-card" id="report-form" data-report-form hidden></div>
  </div>
</section>`;

/** Call after the home is rendered: the form is drawn the first time the button is used. */
export function wireReportForm(root) {
  const card = root.querySelector('[data-report-form]');
  const btn = root.querySelector('[data-open-report]');
  if (!card || !btn) return;
  btn.addEventListener('click', () => {
    const open = card.hidden;
    if (open && !card.firstChild) mount(card, 'denuncia');
    card.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) card.querySelector('select, input, textarea')?.focus({ preventScroll: true });
    if (open) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}
