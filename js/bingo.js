// Bingo Book sécurisé.
//  - bingo_public/{id} : ce que tout le monde voit. Les champs cachés n'y sont
//    PAS écrits du tout, et les brouillons n'y apparaissent pas.
//  - bingo_full/{id}   : la fiche complète, lisible seulement par le staff.
// L'adresse de la page (#fiche-ID) dit quel dossier est ouvert.
import { db, onSession } from './firebase.js';
import { collection, doc, onSnapshot, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { esc, safeImg, toast } from './util.js';

const PUBLIC = 'bingo_public';
const FULL = 'bingo_full';
const FIELDS = ['name', 'tag', 'photo', 'crimes', 'rank', 'status', 'bounty', 'notes'];
const RANKS = {
  S: { label: 'Menace extrême', desc: 'Danger absolu pour le serveur' },
  A: { label: 'Très dangereux', desc: 'Menace sérieuse à neutraliser' },
  B: { label: 'Dangereux', desc: 'Fauteur de trouble confirmé' },
  C: { label: 'Nuisible', desc: "Trouble à l'ordre du serveur" },
  D: { label: 'Méfiant', desc: 'Comportement suspect' },
};
const KEYS = Object.keys(RANKS);
const STATUS = { active: 'Recherché', watch: 'Surveillé', renegat: 'Renégat', ban: 'Banni' };
const SILHOUETTE = `<svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#2b3a57" d="M8 125c1-24 10-35 25-40-7-9-10-20-9-33 1-19 11-31 26-31s25 12 26 31c1 13-2 24-9 33 15 5 24 16 25 40Z"/><path fill="#0d1628" d="M50 32c-11 0-17 9-17 22s7 26 17 26 17-13 17-26-6-22-17-22Z"/></svg>`;

const $ = (id) => document.getElementById(id);
const dossier = $('dossier'), formDialog = $('formDialog');
let entries = [], filtered = [], loaded = false, isAdmin = false, unsub = null;
let filter = 'ALL'; // 'ALL', 'DRAFT' ou une lettre de rang

const isHidden = (b, f) => !!b.hidden?.[f];
/** Champ caché à la personne qui regarde (le staff voit tout). */
const masked = (b, f) => isHidden(b, f) && !isAdmin;
const rankOf = (b) => (Object.hasOwn(RANKS, b.rank) && !masked(b, 'rank') ? b.rank : '');
const statusOf = (b) => (masked(b, 'status') ? '' : Object.hasOwn(STATUS, b.status) ? b.status : 'active');
const bountyOf = (b) => (b.bounty ? `${b.bounty} ryō` : 'Prime inconnue');
const order = (b) => (rankOf(b) ? KEYS.indexOf(rankOf(b)) : KEYS.length);
const BLACK = '<span class="black">Classifié</span>';

// ── Données ────────────────────────────────────────────────
function listen(colName) {
  unsub?.();
  unsub = onSnapshot(collection(db, colName), (snap) => {
    loaded = true;
    entries = snap.docs.map((d) => ({ ...d.data(), id: d.id }))
      .sort((a, b) => order(a) - order(b) || String(b.id).localeCompare(String(a.id)));
    render();
  }, (err) => {
    console.error(err);
    $('wall').innerHTML = '<p class="wall-msg">Impossible de charger les fiches. Vérifie ta connexion, puis recharge la page.</p>';
  });
}

onSession((s) => {
  if (unsub && s.admin === isAdmin) return;
  isAdmin = s.admin;
  // Déconnexion : rien de réservé au staff ne doit rester à l'écran.
  if (!isAdmin) { entries = []; filter = 'ALL'; loaded = false; formDialog.close(); dossier.close(); }
  listen(isAdmin ? FULL : PUBLIC);
});

/** Version publique : sans les champs cachés. */
function toPublic(b) {
  const pub = { id: b.id, date: b.date || '', hidden: {} };
  FIELDS.forEach((f) => {
    // Notes ou surnom vides : rien à signaler comme « Classifié ».
    if (b.hidden?.[f]) { if (b[f] || !['notes', 'tag'].includes(f)) pub.hidden[f] = true; }
    else if (b[f] != null && b[f] !== '') pub[f] = b[f];
  });
  return pub;
}

async function persist(b) {
  const batch = writeBatch(db);
  batch.set(doc(db, FULL, b.id), b);
  if (b.draft) batch.delete(doc(db, PUBLIC, b.id));
  else batch.set(doc(db, PUBLIC, b.id), toPublic(b));
  await batch.commit();
}

async function remove(id) {
  const batch = writeBatch(db);
  batch.delete(doc(db, FULL, id));
  batch.delete(doc(db, PUBLIC, id));
  await batch.commit();
}

// ── Mur d'affiches ─────────────────────────────────────────
function posterInner(b) {
  const r = rankOf(b), st = statusOf(b), img = safeImg(b.photo);
  // Le pseudo rétrécit quand il est long, pour tenir sur l'affiche.
  const size = Math.max(7, Math.min(12, 120 / Math.max(1, String(b.name || '').length))).toFixed(1);
  const nHidden = isAdmin ? FIELDS.filter((f) => isHidden(b, f)).length : 0;
  const note = [b.draft && 'Brouillon', nHidden && `${nHidden} caché${nHidden > 1 ? 's' : ''}`].filter(Boolean).join(', ');
  return `<div class="poster-in">
    <div class="poster-status">${st ? STATUS[st] : BLACK}</div>
    <div class="poster-photo">${masked(b, 'photo') ? BLACK : img ? `<img src="${esc(img)}" alt="" loading="lazy"/>` : SILHOUETTE}
      ${note ? `<span class="poster-staff">${note}</span>` : ''}${r ? `<span class="seal" data-r="${r}">${r}</span>` : ''}</div>
    <div class="poster-name" style="font-size:${size}cqi">${masked(b, 'name') ? BLACK : esc(b.name)}</div>
    <div class="poster-bounty">${masked(b, 'bounty') ? BLACK : esc(bountyOf(b))}</div>
  </div>`;
}
const posterClass = (b) => `poster st-${statusOf(b)}${b.draft ? ' is-draft' : ''}`;

function matches(b) {
  if (filter === 'DRAFT' ? !b.draft : filter !== 'ALL' && rankOf(b) !== filter) return false;
  const q = $('searchQ').value.trim().toLowerCase();
  return !q || [b.name, b.tag, b.crimes].some((t) => String(t || '').toLowerCase().includes(q));
}

function render() {
  if (!loaded) return;
  const drafts = entries.filter((b) => b.draft).length;
  if (filter === 'DRAFT' && !drafts) filter = 'ALL';
  filtered = entries.filter(matches);
  renderRanks(drafts);
  $('wall').innerHTML = filtered.length
    ? filtered.map((b) => `<a class="${posterClass(b)}" data-r="${rankOf(b)}" href="#fiche-${encodeURIComponent(b.id)}">${posterInner(b)}</a>`).join('')
    : entries.length ? '<p class="wall-msg">Aucune fiche ne correspond. Essaie un autre rang ou un autre pseudo.</p>'
      : emptyWall();
  syncDossier();
}

function emptyWall() {
  return `<div class="wall-empty">
    <div class="poster" aria-hidden="true"><div class="poster-in">
      <div class="poster-status">Recherché</div><div class="poster-photo">${SILHOUETTE}</div>
      <div class="poster-name">Personne</div><div class="poster-bounty">Pour l'instant</div></div></div>
    <div><h2>Le mur est vide</h2>${isAdmin
    ? '<p>Ajoute un premier membre à surveiller. Tu peux garder sa fiche en brouillon le temps de la compléter.</p><button class="btn primary" data-new>Créer la première fiche</button>'
    : '<p>Aucun membre n\'est recherché en ce moment. Les prochaines affiches du staff apparaîtront ici.</p>'}</div>
  </div>`;
}

function renderRanks(drafts) {
  const count = (r) => entries.filter((b) => rankOf(b) === r).length;
  const btn = (key, inner, cls = '') => `<button type="button" class="bb-rank ${cls}" data-filter="${key}" data-r="${key}" aria-pressed="${filter === key}"${RANKS[key] ? ` title="Rang ${key}, ${RANKS[key].label.toLowerCase()}" aria-label="Rang ${key}, ${RANKS[key].label.toLowerCase()} : ${count(key)}"` : ''}>${inner}</button>`;
  const focused = document.activeElement?.dataset?.filter;
  $('ranks').innerHTML = btn('ALL', `Tous <b>${entries.length}</b>`, 'plain')
    + KEYS.map((r) => btn(r, `<i>${r}</i><span class="lbl">${RANKS[r].label}</span> <b>${count(r)}</b>`)).join('')
    + (isAdmin && drafts ? btn('DRAFT', `Brouillons <b>${drafts}</b>`, 'plain') : '');
  if (focused) $('ranks').querySelector(`[data-filter="${focused}"]`)?.focus();
}

$('ranks').addEventListener('click', (e) => {
  const f = e.target.closest('[data-filter]')?.dataset.filter;
  if (!f) return;
  filter = f === filter ? 'ALL' : f;
  render();
});
$('searchQ').addEventListener('input', render);
$('wall').addEventListener('click', (e) => { if (e.target.closest('[data-new]')) openForm(); });

// ── Dossier ────────────────────────────────────────────────
function hashId() {
  if (!location.hash.startsWith('#fiche-')) return '';
  try { return decodeURIComponent(location.hash.slice(7)); } catch { return ''; }
}
const current = () => entries.find((b) => b.id === hashId());

function clearHash() { history.replaceState(null, '', location.pathname + location.search); }

/** Ouvre, met à jour ou ferme le dossier selon l'adresse de la page. */
function syncDossier() {
  const b = current();
  if (!b) {
    if (hashId() && loaded) { clearHash(); toast("Cette fiche n'existe pas ou n'est plus publiée"); }
    if (dossier.open) dossier.close();
    return;
  }
  renderDossier(b);
  if (!dossier.open) dossier.showModal();
}
window.addEventListener('hashchange', () => { if (loaded) syncDossier(); });
dossier.addEventListener('close', () => { if (hashId() && loaded) clearHash(); dossier.innerHTML = ''; });

const eye = (b, f, what = '') => (isAdmin
  ? `<button type="button" class="eye" data-redact="${f}" aria-pressed="${isHidden(b, f)}" title="${isHidden(b, f) ? 'Rendre visible aux visiteurs' : 'Cacher aux visiteurs'}">${what}${isHidden(b, f) ? 'Caché' : 'Visible'}</button>` : '');

function renderDossier(b) {
  const r = rankOf(b), st = statusOf(b), img = safeImg(b.photo);
  const i = filtered.findIndex((x) => x.id === b.id);
  const field = (f, html) => (masked(b, f) ? BLACK : html) + eye(b, f);
  const focusKey = dossier.contains(document.activeElement) ? document.activeElement.dataset.key || document.activeElement.dataset.redact : '';
  const sameId = dossier.dataset.id === b.id && dossier.open;
  const scroll = sameId ? dossier.scrollTop : 0;
  dossier.dataset.id = b.id;
  dossier.innerHTML = `
  <div class="dossier-bar">
    <button type="button" data-go="-1" data-key="prev" ${i > 0 ? '' : 'disabled'}>Précédent</button>
    <button type="button" data-go="1" data-key="next" ${i >= 0 && i < filtered.length - 1 ? '' : 'disabled'}>Suivant</button>
    <span>${i >= 0 ? `${i + 1} sur ${filtered.length}` : ''}</span>
    ${b.draft ? '' : '<button type="button" class="copy" data-act="copy" data-key="copy">Copier le lien</button>'}
    <button type="button" data-act="close" data-key="close">Fermer</button>
  </div>
  <div class="dossier-body st-${st}">
    <div>
      <div class="dossier-photo">${masked(b, 'photo') ? BLACK : img ? `<img src="${esc(img)}" alt="Photo du membre"/>` : SILHOUETTE}
        ${r ? `<span class="seal" data-r="${r}"${sameId ? ' style="animation:none"' : ''}>${r}</span>` : ''}</div>
      ${isAdmin ? `<div class="dossier-photo-tools">${eye(b, 'photo', 'Photo : ')}</div>` : ''}
    </div>
    <div>
      <div class="dossier-status">${field('status', STATUS[st])}${b.draft ? ' (brouillon)' : ''}</div>
      <h2 id="dossierName">${field('name', esc(b.name))}</h2>
      ${b.tag || isHidden(b, 'tag') ? `<p class="dossier-tag">${field('tag', esc(b.tag))}</p>` : ''}
      <dl class="facts">
        <dt>Prime</dt><dd>${field('bounty', esc(bountyOf(b)))}</dd>
        <dt>Rang</dt><dd>${field('rank', r ? `${r}, ${RANKS[r].label.toLowerCase()}. ${RANKS[r].desc}.` : 'Inconnu')}</dd>
        <dt>Fiché le</dt><dd>${esc(b.date || 'Date inconnue')}</dd>
      </dl>
      <h3>Méfaits${masked(b, 'crimes') ? '' : eye(b, 'crimes')}</h3>
      <div class="dossier-text">${masked(b, 'crimes') ? BLACK : esc(b.crimes || 'Aucun méfait déclaré.')}</div>
      ${b.notes || masked(b, 'notes') ? `<h3>Notes du staff${eye(b, 'notes')}</h3><div class="dossier-text">${masked(b, 'notes') ? BLACK : esc(b.notes)}</div>` : ''}
      ${isAdmin ? `<div class="dossier-staff">
        ${b.draft ? '<button type="button" class="main" data-act="publish" data-key="publish">Publier</button>' : ''}
        <button type="button"${b.draft ? '' : ' class="main"'} data-act="edit" data-key="edit">Modifier</button>
        <button type="button" class="del" data-act="delete" data-key="delete">Supprimer</button></div>` : ''}
    </div>
  </div>`;
  dossier.scrollTop = scroll;
  if (focusKey) (dossier.querySelector(`[data-key="${focusKey}"]:not(:disabled),[data-redact="${focusKey}"]`) || dossier.querySelector('[data-key="close"]')).focus();
}

function go(d) {
  const next = filtered[filtered.findIndex((x) => x.id === hashId()) + d];
  if (!next) return;
  history.replaceState(null, '', `#fiche-${encodeURIComponent(next.id)}`);
  syncDossier();
}
dossier.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') go(1);
  if (e.key === 'ArrowLeft') go(-1);
});

dossier.addEventListener('click', async (e) => {
  if (e.target === dossier) { dossier.close(); return; }
  const t = e.target.closest('button');
  const b = current();
  if (!t || !b) return;
  if (t.dataset.go) { go(Number(t.dataset.go)); return; }
  const act = t.dataset.act;
  if (act === 'close') { dossier.close(); return; }
  if (act === 'copy') {
    try { await navigator.clipboard.writeText(location.href); toast('Lien copié'); }
    catch { toast("Copie impossible, prends l'adresse de la page"); }
    return;
  }
  if (!isAdmin) return;
  try {
    if (t.dataset.redact) {
      const f = t.dataset.redact;
      await persist({ ...b, hidden: { ...(b.hidden || {}), [f]: !isHidden(b, f) } });
    } else if (act === 'edit') openForm(b);
    else if (act === 'publish') { await persist({ ...b, draft: false }); toast('Fiche publiée'); }
    else if (act === 'delete' && confirm(`Supprimer la fiche de ${b.name || 'ce membre'} ?`)) {
      dossier.close();
      await remove(b.id);
      toast('Fiche supprimée');
    }
  } catch (err) { console.error(err); toast(`Action refusée (${err.code || 'erreur'})`); }
});

// ── Formulaire ─────────────────────────────────────────────
let editing = null, photo = null, formHidden = {};

$('fRanks').innerHTML = KEYS.map((r) => `<label data-r="${r}"><input type="radio" name="rank" value="${r}" aria-label="Rang ${r}, ${RANKS[r].label.toLowerCase()}"/><i>${r}</i><span>${RANKS[r].label}</span></label>`).join('');

function readForm() {
  return {
    id: editing?.id || Date.now().toString(),
    name: $('fName').value.trim(), tag: $('fTag').value.trim(),
    crimes: $('fCrimes').value.trim(), notes: $('fNotes').value.trim(),
    bounty: $('fBounty').value.trim(), status: $('fStatus').value,
    rank: $('ficheForm').elements.rank.value, photo: photo || null,
    date: editing?.date || new Date().toLocaleDateString('fr-FR'),
    hidden: { ...formHidden }, draft: $('fDraft').checked,
  };
}

function refreshForm() {
  document.querySelectorAll('[data-hide]').forEach((btn) => {
    const on = !!formHidden[btn.dataset.hide];
    btn.setAttribute('aria-pressed', on);
    btn.textContent = on ? 'Caché' : 'Visible';
  });
  $('photoClear').hidden = !photo;
  const b = readForm();
  $('preview').innerHTML = `<div class="${posterClass(b)}">${posterInner({ ...b, name: b.name || 'Pseudo' })}</div>`;
}

function openForm(b = null) {
  if (!isAdmin) return;
  editing = b;
  photo = safeImg(b?.photo) || null;
  // Les notes d'une nouvelle fiche sont cachées par défaut : elles sont pour le staff.
  formHidden = b ? { ...(b.hidden || {}) } : { notes: true };
  $('formTitle').textContent = b ? 'Modifier la fiche' : 'Nouvelle fiche';
  $('fName').value = b?.name || '';
  $('fTag').value = b?.tag || '';
  $('fCrimes').value = b?.crimes || '';
  $('fNotes').value = b?.notes || '';
  $('fBounty').value = b?.bounty || '';
  $('fStatus').value = b ? (Object.hasOwn(STATUS, b.status) ? b.status : 'active') : 'active';
  $('fPhoto').value = '';
  $('fDraft').checked = !!b?.draft;
  $('ficheForm').elements.rank.value = Object.hasOwn(RANKS, b?.rank) ? b.rank : 'D';
  refreshForm();
  formDialog.showModal();
  formDialog.scrollTop = 0;
  $('fName').focus();
}

$('addBtn').addEventListener('click', () => openForm());
$('formCancel').addEventListener('click', () => formDialog.close());
$('ficheForm').addEventListener('input', (e) => { if (e.target.id !== 'fPhoto') refreshForm(); });
document.querySelectorAll('[data-hide]').forEach((btn) => btn.addEventListener('click', () => {
  formHidden[btn.dataset.hide] = !formHidden[btn.dataset.hide];
  refreshForm();
}));
$('photoClear').addEventListener('click', () => { photo = null; $('fPhoto').value = ''; refreshForm(); });

$('fPhoto').addEventListener('change', async (ev) => {
  const file = ev.target.files[0];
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
    ctx.fillStyle = '#0d1628';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    photo = c.toDataURL('image/jpeg', 0.72);
    refreshForm();
  } catch { ev.target.value = ''; toast('Image illisible. Essaie un fichier JPG ou PNG.'); }
  finally { URL.revokeObjectURL(url); }
});

$('ficheForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const b = readForm();
  if (!b.name) { toast('Écris un pseudo pour enregistrer la fiche'); $('fName').focus(); return; }
  $('saveBtn').disabled = true;
  try {
    const wasEdit = !!editing;
    await persist(b);
    formDialog.close();
    toast(b.draft ? 'Brouillon enregistré' : wasEdit ? 'Fiche mise à jour' : 'Fiche ajoutée');
  } catch (err) { console.error(err); toast(`Enregistrement refusé (${err.code || 'erreur'})`); }
  finally { $('saveBtn').disabled = false; }
});
