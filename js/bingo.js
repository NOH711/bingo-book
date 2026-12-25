// Page Bingo Book : affichage, fenêtres et actions du staff.
// Les données (et ce qui est public ou non) sont dans bingo-data.js.
// L'adresse de la page (#fiche-ID) dit quelle fiche est ouverte.
import { onSession } from './firebase.js';
import { esc, safeImg, safeUrl, toast } from './util.js';
import { RANKS, STATUS, firestoreStore, toPublic } from './bingo-data.js';

const $ = (id) => document.getElementById(id);
const KEYS = Object.keys(RANKS);
const viewDialog = $('viewDialog'), formDialog = $('formDialog'), askDialog = $('askDialog');

let store = firestoreStore, unsub = null;
let entries = [], shown = [], loaded = false;
let isAdmin = false;          // vrai rôle, vérifié par Firebase
let asVisitor = false;        // « Aperçu : Visiteur » : ne change que l'affichage
let filter = 'ALL';           // 'ALL', 'DRAFT', 'REJECTED' ou une lettre de rang

const staff = () => isAdmin && !asVisitor;
const num = (n) => new Intl.NumberFormat('fr-FR').format(n).replace(/\s/g, '\u00a0');
const ryo = (n) => `${num(n)}\u00a0ryō`;

const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const I = {
  eyeOff: svg('<path d="M3 3l18 18M10.600 6.100A9 9 0 0 1 12 6c6 0 9.500 6 9.500 6a17 17 0 0 1-2.700 3.300M6.500 7.600A16 16 0 0 0 2.500 12S6 18 12 18a9 9 0 0 0 4.200-1M10 10a3 3 0 0 0 4 4"/>'),
  ok: svg('<circle cx="12" cy="12" r="9"/><path d="m8.500 12.200 2.500 2.500 4.700-5"/>'),
  trash: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
};
const STAR = '<svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true"><path d="M20 0c1.500 13 6 18.500 20 20-14 1.500-18.500 7-20 20C18.500 27 14 21.500 0 20 14 18.500 18.500 13 20 0Z"/></svg>';
const hexIn = (r) => `<svg viewBox="0 0 42 46" aria-hidden="true"><path class="o" d="M21 1.500 40 12v22L21 44.500 2 34V12Z"/><path class="i" d="M21 5.500 36.500 14v18L21 40.500 5.500 32V14Z"/></svg><b>${r}</b>`;
const SLASH = '<svg class="slash" viewBox="0 0 126 84" aria-hidden="true"><path fill="#1e1b18" d="M0 84 28 60l14-4 22-19 13-3L126 0 98 25l-14 5-20 18-14 4Z"/><path fill="#efe6d5" d="M7 78 30 62l14-4 22-19 13-3 38-28-20 19-14 5-20 18-14 4Z"/></svg>';

// ── Session et données ─────────────────────────────────────
function start(admin) {
  if (unsub && admin === isAdmin) return;
  unsub?.();
  isAdmin = admin;
  entries = [];
  loaded = false;
  if (!admin) {
    // Déconnexion : rien de réservé au staff ne doit rester à l'écran.
    asVisitor = false;
    filter = 'ALL';
    [viewDialog, formDialog, askDialog].forEach((d) => { d.close(); d.innerHTML = ''; });
  }
  unsub = store.listen(admin, (list) => {
    loaded = true;
    entries = list.sort((a, b) => KEYS.indexOf(a.rank) - KEYS.indexOf(b.rank) || b.id.localeCompare(a.id));
    render();
  }, (err) => {
    console.error(err);
    $('list').innerHTML = '<p class="void">Impossible de charger les fiches. Vérifie ta connexion, puis recharge la page.</p>';
  });
}

/** Ce que la vue actuelle a le droit de montrer. */
const visible = () => (staff() ? entries : entries.filter((f) => f.state === 'published').map((f) => ({ ...toPublic(f), state: 'published', hiddenFields: [] })));

// ── Page ───────────────────────────────────────────────────
function render() {
  renderStaffbar();
  if (!loaded) return;
  const all = visible();
  const live = all.filter((f) => f.state !== 'rejected');
  const drafts = all.filter((f) => f.state === 'draft').length;
  const rejected = all.length - live.length;
  if (filter === 'REJECTED' && !rejected) filter = 'ALL';

  const q = $('searchQ').value.trim().toLowerCase();
  shown = all.filter((f) => (filter === 'REJECTED' ? f.state === 'rejected' : f.state !== 'rejected')
    && (filter !== 'DRAFT' || f.state === 'draft')
    && (!RANKS[filter] || f.rank === filter)
    && f.name.toLowerCase().includes(q));

  $('bingo').classList.toggle('has-fiches', live.length > 0);
  $('counts').innerHTML = `<span class="pill">TOTAL : ${live.length}</span>`
    + (staff() ? `<span class="pill amber">${drafts} Brouillon${drafts > 1 ? 's' : ''}</span>` : '');
  renderFilters(drafts, rejected);

  $('list').innerHTML = shown.length ? shown.map(card).join('') + `<div class="rule-star">${STAR}</div>` : empty(live.length);
  syncView();
}

function renderStaffbar() {
  const bar = $('staffbar');
  bar.hidden = !isAdmin;
  if (!isAdmin) { bar.innerHTML = ''; return; }
  const seg = (v, label) => `<button type="button" data-as="${v}" aria-pressed="${asVisitor === (v === 'visitor')}">${label}</button>`;
  const focus = bar.contains(document.activeElement) ? document.activeElement.dataset.as : '';
  bar.innerHTML = `<span class="pill admin">Admin connecté</span>
    <div class="preview" role="group" aria-label="Aperçu de la page">Aperçu : <span class="seg">${seg('admin', 'Admin')}${seg('visitor', 'Visiteur')}</span></div>
    ${asVisitor ? '' : `<button type="button" class="bt gold" data-new>${I.plus}Nouvelle fiche</button>`}`;
  if (focus) bar.querySelector(`[data-as="${focus}"]`).focus();
}

function renderFilters(drafts, rejected) {
  const b = (key, cls, inner, label) => `<button type="button" class="${cls}" data-filter="${key}"${RANKS[key] ? ` data-r="${key}"` : ''} aria-pressed="${filter === key}"${label ? ` aria-label="${label}" title="${label}"` : ''}>${inner}</button>`;
  const focus = document.activeElement?.dataset?.filter;
  $('ranks').innerHTML = b('ALL', 'f-all', 'TOUS')
    + KEYS.map((r) => b(r, 'hex', hexIn(r), `Rang ${r}, ${RANKS[r].toLowerCase()}`)).join('')
    + (staff() ? b('DRAFT', 'f-draft', `Brouillons (${drafts})`) : '')
    + (staff() && rejected ? b('REJECTED', 'f-draft', `Rejetées (${rejected})`) : '');
  if (focus) $('ranks').querySelector(`[data-filter="${focus}"]`)?.focus();
}

function empty(total) {
  const text = !total && filter === 'ALL' ? 'Le Bingo Book est vide pour le moment.'
    : filter === 'DRAFT' && !$('searchQ').value ? 'Aucun brouillon en attente de validation.'
      : 'Aucune fiche ne correspond à votre recherche.';
  return `<div class="void">${STAR}<p>${text}</p>${total && text.startsWith('Aucune') ? '<button type="button" class="bt" data-reset>Réinitialiser les filtres</button>' : ''}</div>`;
}

// ── Affiche ────────────────────────────────────────────────
const NINJAS = ['hood', 'hair', 'hat'];
function portrait(f) {
  const img = safeImg(f.photo);
  // Sans photo : une silhouette, toujours la même pour une fiche donnée.
  const n = [...f.id].reduce((a, c) => a + c.charCodeAt(0), 2) % NINJAS.length;
  return `<span class="portrait"><img ${img ? `class="user" src="${esc(img)}"` : `src="assets/bingo/ninja-${NINJAS[n]}.svg"`} alt=""/>${f.status === 'renegat' ? SLASH : ''}</span>`;
}
function paper(f, tag = 'div', attrs = '') {
  return `<${tag} class="fiche-paper" ${attrs}>
    <span class="fiche-top"><span class="hex" data-r="${f.rank}">${hexIn(f.rank)}</span><span class="stamp st-${f.status}">${STATUS[f.status]}</span></span>
    ${portrait(f)}
    <span class="fiche-name">${esc(f.name)}</span>
    <span class="fiche-prime">${ryo(f.bounty)}</span>
  </${tag}>`;
}
const ribbon = (f) => (f.state === 'published' ? '' : `<span class="ribbon">${f.state === 'draft' ? 'Brouillon' : 'Rejetée'}</span>`);
const stateBadge = (f) => (f.hiddenFields.length
  ? `<span class="state hid" title="Informations visibles par le staff seulement">${I.eyeOff}${f.hiddenFields.length} caché${f.hiddenFields.length > 1 ? 's' : ''}</span>`
  : f.state === 'published' ? `<span class="state ok">${I.ok}Publié</span>` : '<span class="state"></span>');

function card(f) {
  const id = esc(f.id);
  const bar = !staff() ? '' : f.state === 'draft'
    ? `<div class="fiche-bar center"><button type="button" class="bt mini green" data-act="approve" data-id="${id}">Valider</button><button type="button" class="bt mini red" data-act="reject" data-id="${id}">Rejeter</button></div>`
    : `<div class="fiche-bar">${stateBadge(f)}<button type="button" class="bt mini" data-act="edit" data-id="${id}">Modifier</button><button type="button" class="icon-bt" data-act="delete" data-id="${id}" aria-label="Supprimer la fiche de ${esc(f.name)}">${I.trash}</button></div>`;
  return `<article class="fiche${bar ? ' has-bar' : ''}${f.state === 'published' ? '' : ' draft'}" data-r="${f.rank}">${paper(f, 'a', `href="#fiche-${encodeURIComponent(f.id)}"`)}${ribbon(f)}${bar}</article>`;
}

// ── Consultation d'une fiche ───────────────────────────────
function hashId() {
  if (!location.hash.startsWith('#fiche-')) return '';
  try { return decodeURIComponent(location.hash.slice(7)); } catch { return ''; }
}
const clearHash = () => history.replaceState(null, '', location.pathname + location.search);

function syncView() {
  if (!loaded) return;
  const id = hashId();
  const f = id && visible().find((x) => x.id === id);
  if (!f) {
    if (id) { clearHash(); toast("Cette fiche n'existe pas ou n'est plus publiée"); }
    if (viewDialog.open) viewDialog.close();
    return;
  }
  const scroll = viewDialog.open ? viewDialog.scrollTop : 0;
  viewDialog.innerHTML = `
    <div class="dlg-head"><h2>Fiche de prime</h2>
      ${f.state === 'published' ? '<button type="button" class="bt mini opt" data-act="copy">Copier le lien</button>' : ''}
      <button type="button" class="bt mini" data-close>Fermer</button></div>
    <div class="view">
      <div class="fiche${f.state === 'published' ? '' : ' draft'}" data-r="${f.rank}">${paper(f)}${ribbon(f)}</div>
      <div>
        <h3>${esc(f.name)}</h3>
        <dl><dt>Rang</dt><dd>${f.rank}, ${RANKS[f.rank].toLowerCase()}</dd>
          <dt>Statut</dt><dd>${STATUS[f.status][0]}${STATUS[f.status].slice(1).toLowerCase()}</dd>
          <dt>Prime</dt><dd>${ryo(f.bounty)}</dd>
          ${f.date ? `<dt>Fiché le</dt><dd>${esc(f.date)}</dd>` : ''}</dl>
        <p class="txt">${esc(f.crimes || 'Aucune description.')}</p>
        ${f.hiddenFields.length ? `<div class="secret"><h4>${I.eyeOff}Informations réservées au staff</h4>${f.hiddenFields.map((h) => `<p><strong>${esc(h.label)} :</strong> ${esc(h.value)}</p>`).join('')}</div>` : ''}
        ${staff() ? `<div class="view-acts">
          ${f.state === 'draft' ? '<button type="button" class="bt green" data-act="approve">Valider</button><button type="button" class="bt red" data-act="reject">Rejeter</button>' : ''}
          <button type="button" class="bt" data-act="edit">Modifier</button>
          <button type="button" class="bt" data-act="delete">Supprimer</button></div>` : ''}
      </div>
    </div>`;
  if (!viewDialog.open) viewDialog.showModal();
  viewDialog.scrollTop = scroll;
}
window.addEventListener('hashchange', syncView);
viewDialog.addEventListener('close', () => { if (loaded && hashId()) clearHash(); });

// ── Actions ────────────────────────────────────────────────
const failed = (err) => { console.error(err); toast(`Action refusée (${err.code || 'erreur'})`); };

async function act(name, id) {
  if (name === 'copy') {
    try { await navigator.clipboard.writeText(location.href); toast('Lien copié'); } catch { toast("Copie impossible, prends l'adresse de la page"); }
    return;
  }
  const f = entries.find((x) => x.id === id);
  if (!staff() || !f) return;
  try {
    if (name === 'edit') openForm(f);
    else if (name === 'approve') { await store.save({ ...f, state: 'published' }); toast('Fiche publiée'); }
    else if (name === 'reject') {
      if (await ask(`Rejeter le brouillon de « ${f.name} » ? Il sera rangé dans « Rejetées ».`, 'Rejeter')) { await store.save({ ...f, state: 'rejected' }); toast('Brouillon rejeté'); }
    } else if (name === 'delete') {
      if (await ask(`Supprimer définitivement la fiche de « ${f.name} » ? Cette action est irréversible.`, 'Supprimer définitivement')) {
        viewDialog.close();
        await store.remove(f.id);
        toast('Fiche supprimée');
      }
    }
  } catch (err) { failed(err); }
}

function ask(text, yes) {
  askDialog.innerHTML = `<form method="dialog" class="ask"><p>${esc(text)}</p><div><button class="bt" value="no">Annuler</button><button class="bt red" value="yes">${esc(yes)}</button></div></form>`;
  askDialog.returnValue = '';
  askDialog.showModal();
  return new Promise((done) => { askDialog.addEventListener('close', () => done(askDialog.returnValue === 'yes'), { once: true }); });
}

$('bingo').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (e.target === viewDialog) { viewDialog.close(); return; }
  if (!t) return;
  const d = t.dataset;
  if (d.act) act(d.act, d.id || hashId());
  else if (d.filter) { filter = d.filter === filter ? 'ALL' : d.filter; render(); }
  else if (d.as) { asVisitor = d.as === 'visitor'; filter = 'ALL'; render(); }
  else if ('new' in d) openForm();
  else if ('reset' in d) { filter = 'ALL'; $('searchQ').value = ''; render(); }
  else if ('close' in d) t.closest('dialog').close();
});
$('searchQ').addEventListener('input', render);

// ── Formulaire ─────────────────────────────────────────────
let editing = null, photo = '', previewId = '';

const hiddenRow = (h = {}) => `<div class="hf"><input name="hLabel" maxlength="60" placeholder="Titre" aria-label="Titre du champ caché" value="${esc(h.label)}"/><input name="hValue" maxlength="500" placeholder="Information" aria-label="Contenu du champ caché" value="${esc(h.value)}"/><button type="button" class="icon-bt" data-unhide aria-label="Retirer ce champ">${I.trash}</button></div>`;

function openForm(f = null) {
  if (!staff()) return;
  editing = f;
  photo = f?.photo || '';
  previewId = f?.id || Date.now().toString();
  formDialog.innerHTML = `
  <div class="dlg-head"><h2 id="formTitle">${f ? 'Modifier la fiche' : 'Nouvelle fiche'}</h2><button type="button" class="bt mini" data-close>Fermer</button></div>
  <form class="form" novalidate>
    <div>
      <label class="fld"><span>Pseudo</span><input name="name" maxlength="32" autocomplete="off" value="${esc(f?.name)}"/></label>
      <fieldset class="fld"><legend>Rang</legend><div class="pick">${KEYS.map((r) => `<label class="hex" data-r="${r}" title="${RANKS[r]}"><input type="radio" name="rank" value="${r}" aria-label="Rang ${r}, ${RANKS[r].toLowerCase()}"${r === (f?.rank || 'D') ? ' checked' : ''}/>${hexIn(r)}</label>`).join('')}</div></fieldset>
      <div class="two">
        <label class="fld"><span>Statut</span><select name="status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === (f?.status || 'active') ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="fld"><span>Prime (en ryō)</span><input name="bounty" inputmode="numeric" autocomplete="off" maxlength="14" value="${f ? num(f.bounty) : ''}" placeholder="50 000"/></label>
      </div>
      <div class="fld"><label class="fld" style="margin:0"><span>Portrait</span><input name="url" type="url" placeholder="Lien https://… (facultatif)" value="${photo.startsWith('https:') ? esc(photo) : ''}"/></label>
        <div class="photo-row"><input type="file" id="fFile" accept="image/*"/><label class="bt mini" for="fFile">Choisir une image sur mon appareil</label><button type="button" class="bt mini" data-nophoto>Retirer le portrait</button></div></div>
      <label class="fld"><span>Description publique</span><textarea name="crimes" maxlength="1500">${esc(f?.crimes)}</textarea></label>
      <div class="secret"><h4>${I.eyeOff}Informations cachées (Staff uniquement)</h4><div id="hfs">${(f?.hiddenFields || []).map(hiddenRow).join('')}</div>
        <button type="button" class="bt mini" data-hide>${I.plus}Ajouter un champ caché</button></div>
    </div>
    <div class="form-side" id="preview" aria-hidden="true"></div>
    <div class="form-acts">${f
    ? '<button class="bt gold" data-state="">Enregistrer les modifications</button>'
    : '<button class="bt" data-state="draft">Enregistrer en brouillon</button><button class="bt gold" data-state="published">Publier maintenant</button>'}</div>
  </form>`;
  preview();
  formDialog.showModal();
  formDialog.scrollTop = 0;
  formDialog.querySelector('[name=name]').focus();
}

function readForm(state) {
  const form = formDialog.querySelector('form'), v = form.elements;
  return {
    id: editing?.id || previewId,
    name: v.name.value.trim(), rank: v.rank.value, status: v.status.value,
    bounty: Number(v.bounty.value.replace(/\D/g, '').slice(0, 9)) || 0,
    crimes: v.crimes.value.trim(), photo: safeImg(photo),
    date: editing?.date || new Date().toLocaleDateString('fr-FR'),
    hiddenFields: [...form.querySelectorAll('.hf')].map((r) => ({ label: r.children[0].value.trim() || 'Note', value: r.children[1].value.trim() })).filter((h) => h.value),
    state,
  };
}
function preview() {
  const f = readForm('published');
  $('preview').innerHTML = `<div class="fiche" data-r="${f.rank}">${paper({ ...f, name: f.name || 'Pseudo' })}</div>`;
  formDialog.querySelector('[data-nophoto]').hidden = !photo;
  formDialog.querySelector('[data-hide]').hidden = formDialog.querySelectorAll('.hf').length >= 15;
}

formDialog.addEventListener('input', (e) => {
  if (e.target.name === 'url') photo = safeUrl(e.target.value);
  if (e.target.type !== 'file') preview();
});
formDialog.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if ('hide' in t.dataset) { $('hfs').insertAdjacentHTML('beforeend', hiddenRow()); $('hfs').lastElementChild.children[0].focus(); preview(); }
  if ('unhide' in t.dataset) { t.closest('.hf').remove(); preview(); }
  if ('nophoto' in t.dataset) { photo = ''; formDialog.querySelector('[name=url]').value = ''; preview(); }
});

formDialog.addEventListener('change', async (e) => {
  const file = e.target.type === 'file' && e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // Réduite avant l'envoi : la photo est enregistrée dans la fiche elle-même.
    const k = Math.min(1, 480 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e4d7bd';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    photo = c.toDataURL('image/jpeg', 0.72);
    formDialog.querySelector('[name=url]').value = '';
    preview();
  } catch { toast('Image illisible. Essaie un fichier JPG ou PNG.'); }
  finally { URL.revokeObjectURL(url); e.target.value = ''; }
});

formDialog.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = readForm(e.submitter?.dataset.state || editing?.state || 'draft');
  const url = formDialog.querySelector('[name=url]');
  const stop = (msg, el) => { toast(msg); el.focus(); };
  const nameEl = formDialog.querySelector('[name=name]');
  if (f.name.length < 2) return stop('Le pseudo doit faire au moins 2 caractères', nameEl);
  if (entries.some((x) => x.id !== f.id && x.name.toLowerCase() === f.name.toLowerCase())) return stop('Une fiche existe déjà pour ce pseudo', nameEl);
  if (url.value.trim() && !safeUrl(url.value)) return stop('Le lien du portrait doit commencer par https://', url);
  if (editing) {
    const now = entries.find((x) => x.id === editing.id);
    if (!now) return toast("Cette fiche vient d'être supprimée");
    if (now.rev !== editing.rev || now.state !== editing.state) return toast("Quelqu'un vient de modifier cette fiche. Ferme et rouvre-la avant d'enregistrer.");
  }
  const btns = formDialog.querySelectorAll('.form-acts button');
  btns.forEach((b) => { b.disabled = true; });
  try {
    await store.save(f);
    formDialog.close();
    toast(editing ? 'Fiche mise à jour' : f.state === 'draft' ? 'Brouillon enregistré' : 'Fiche publiée');
  } catch (err) { failed(err); } finally { btns.forEach((b) => { b.disabled = false; }); }
});

// ── Démarrage ──────────────────────────────────────────────
// ?demo=admin ou ?demo=visiteur : fiches d'exemple, jamais sur le vrai site.
const demo = new URLSearchParams(location.search).get('demo');
if (demo && /^(deploy-preview-\d+--|localhost$)/.test(location.hostname)) {
  store = (await import('./bingo-demo.js')).demoStore;
  start(demo === 'admin');
} else {
  onSession((s) => start(s.admin));
}
