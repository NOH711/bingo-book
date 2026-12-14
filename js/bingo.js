// Bingo Book sécurisé.
//  - bingo_public/{id} : ce que tout le monde voit. Les champs cachés n'y sont
//    PAS écrits du tout, et les brouillons n'y apparaissent pas.
//  - bingo_full/{id}   : la fiche complète, lisible seulement par le staff.
import { db, onSession } from './firebase.js';
import { collection, doc, onSnapshot, getDocs, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { esc, safeImg, toast } from './util.js';

const PUBLIC = 'bingo_public';
const FULL = 'bingo_full';
const OLD = 'bandits_skyfall'; // ancienne collection, pour l'import
const FIELDS = ['name', 'tag', 'photo', 'crimes', 'rank', 'status', 'bounty', 'notes'];
const RANKS = ['S', 'A', 'B', 'C', 'D'];

const RI = {
  S: { label: 'Menace Extrême', color: '#cc0000', pct: 100, desc: 'Danger absolu pour le serveur' },
  A: { label: 'Très Dangereux', color: '#cc7700', pct: 80, desc: 'Menace sérieuse à neutraliser' },
  B: { label: 'Dangereux', color: '#b8a000', pct: 60, desc: 'Fauteur de trouble confirmé' },
  C: { label: 'Nuisible', color: '#1a7a1a', pct: 40, desc: "Trouble à l'ordre du serveur" },
  D: { label: 'Méfiant', color: '#666', pct: 20, desc: 'Comportement suspect' },
};
const SI = {
  active: { cls: 'sa', txt: '🔴 Actif' }, ban: { cls: 'sb', txt: '⚫ Banni' },
  watch: { cls: 'sw', txt: '🟠 Surveillance' }, renegat: { cls: 'sr', txt: '🟣 Renégat' },
};

const $ = (id) => document.getElementById(id);
let entries = [], filtered = [], idx = 0, isAdmin = false, unsub = null;
let activeFilters = new Set(RANKS);

// ── Données ────────────────────────────────────────────────
function listen(colName) {
  unsub?.();
  unsub = onSnapshot(collection(db, colName), (snap) => {
    entries = snap.docs.map((d) => ({ ...d.data(), id: d.id }))
      .sort((a, b) => String(b.id).localeCompare(String(a.id)));
    applyFilters(false);
  }, (err) => {
    console.error(err);
    $('book').innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:3rem;color:#c88">Impossible de charger le Bingo Book.</div>`;
  });
}

onSession((s) => {
  isAdmin = s.admin;
  listen(isAdmin ? FULL : PUBLIC);
});

/** Version publique : sans les champs cachés. */
function toPublic(b) {
  const pub = { id: b.id, date: b.date || '', hidden: {} };
  FIELDS.forEach((f) => {
    if (b.hidden?.[f]) pub.hidden[f] = true;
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

// ── Filtres ────────────────────────────────────────────────
function applyFilters(resetIdx = true) {
  const q = $('searchQ').value.toLowerCase();
  filtered = entries.filter((b) => {
    if (b.draft && !isAdmin) return false;
    if (b.rank && !activeFilters.has(b.rank)) return false;
    if (!b.rank && activeFilters.size !== RANKS.length) return false;
    return [b.name, b.tag, b.crimes].some((t) => String(t || '').toLowerCase().includes(q));
  });
  if (resetIdx) idx = 0;
  idx = Math.min(idx, Math.max(0, filtered.length - 1));
  render();
  renderStats();
}

document.querySelectorAll('.rf').forEach((el) => el.addEventListener('click', () => {
  const r = el.dataset.r;
  if (r === 'ALL') activeFilters = activeFilters.size === RANKS.length ? new Set() : new Set(RANKS);
  else activeFilters.has(r) ? activeFilters.delete(r) : activeFilters.add(r);
  document.querySelectorAll('.rf').forEach((f) => f.classList.toggle('on',
    f.dataset.r === 'ALL' ? activeFilters.size === RANKS.length : activeFilters.has(f.dataset.r)));
  applyFilters();
}));
$('searchQ').addEventListener('input', () => applyFilters());

// ── Affichage ──────────────────────────────────────────────
function RW(b, field, inner) {
  const hidden = !!b.hidden?.[field];
  if (!isAdmin) return hidden ? `<div class="classified-box">██ CLASSIFIÉ ██</div>` : inner;
  return `<div class="rw${hidden ? ' is-hidden' : ''}"><div class="rc">${inner}</div>
    <button class="rtoggle${hidden ? ' active' : ''}" data-redact="${field}" title="${hidden ? 'Caché aux visiteurs : cliquer pour afficher' : 'Visible : cliquer pour cacher'}">${hidden ? '🔒' : '▬'}</button></div>`;
}

function render() {
  const book = $('book'), nav = $('navRow');
  if (!filtered.length) {
    book.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:4rem 2rem;color:#8a6a6a"><div style="font-size:4rem;opacity:.15;margin-bottom:1rem">✦</div><p style="font-style:italic">${entries.length ? 'Aucun résultat.' : 'Le Bingo Book est vide.' + (isAdmin ? ' Ajoute la première fiche.' : '')}</p></div>`;
    nav.style.display = 'none';
    book.classList.add('empty-book');
    return;
  }
  nav.style.display = 'flex';
  book.classList.remove('empty-book');
  const b = filtered[idx];
  const ri = RI[b.rank] || { label: '?', color: '#666', pct: 0, desc: 'Rang inconnu' };
  const si = SI[b.status] || SI.active;
  $('pageCtr').textContent = `${idx + 1} / ${filtered.length}`;
  $('prevBtn').disabled = idx === 0;
  $('nextBtn').disabled = idx === filtered.length - 1;

  const img = safeImg(b.photo);
  const photoHTML = img ? `<img src="${esc(img)}" alt="" style="width:100%;height:100%;object-fit:cover;border:3px solid var(--dred)">` : `<div class="no-photo">💀</div>`;
  const draft = !!b.draft;
  const adminBtns = isAdmin ? `<div class="divider"></div><div style="display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.2rem">
      <button class="bb-btn" style="clip-path:none;font-size:.58rem;padding:.28rem .65rem" data-act="edit">✏ Modifier</button>
      ${draft ? `<button class="bb-btn" style="clip-path:none;font-size:.58rem;padding:.28rem .65rem;border-color:#44ff44;color:#44ff44" data-act="publish">✔ Publier</button>` : ''}
      <button class="bb-btn red" style="clip-path:none;font-size:.58rem;padding:.28rem .65rem" data-act="delete">✕ Supprimer</button>
    </div>` : '';

  book.innerHTML = `
  <div class="page left">
    ${draft ? `<div class="draft-stamp">BROUILLON</div>` : ''}
    <div class="photo-side">
      ${draft ? `<div class="draft-label">⬡ BROUILLON — Non publié</div>` : ''}
      <div class="photo-frame">
        ${RW(b, 'photo', photoHTML)}
        <span class="pc tl"></span><span class="pc tr"></span><span class="pc bl"></span><span class="pc br"></span>
        <div class="wanted-stamp">${draft ? 'BROUILLON' : 'RECHERCHÉ'}</div>
      </div>
      ${RW(b, 'rank', `<div class="rank-badge" data-r="${esc(b.rank)}">${esc(b.rank)}</div>`)}
      <div class="rank-lbl">${b.hidden?.rank && !isAdmin ? '' : esc(ri.desc)}</div>
    </div>
    <span class="page-num l">— ${idx * 2 + 1} —</span>
  </div>
  <div class="page right">
    <div class="info-side">
      <div class="page-ttl">Fiche · ${draft ? 'Brouillon' : 'Classifié'}</div>
      ${RW(b, 'name', `<div class="criminal-name">${esc(b.name)}</div>`)}
      ${RW(b, 'tag', `<div class="criminal-tag">⬡ ${esc(b.tag || 'Fauteur de trouble')}</div>`)}
      <div class="divider"></div>
      <div class="fl">Dangerosité${b.hidden?.rank && !isAdmin ? '' : ` — Rang ${esc(b.rank)} : ${esc(ri.label)}`}</div>
      ${RW(b, 'rank', `<div class="danger-track"><div class="danger-fill" style="width:${ri.pct}%;background:${ri.color}"></div></div>`)}
      <div class="divider"></div>
      <div style="display:grid;grid-template-columns:auto 1fr;gap:.15rem .5rem;margin-bottom:.3rem">
        <span class="fl">Statut</span><span class="fv">${RW(b, 'status', `<span class="status-badge ${si.cls}">${si.txt}</span>`)}</span>
        <span class="fl">Prime</span><span class="fv">${RW(b, 'bounty', esc(b.bounty || '???') + ' ryō')}</span>
        <span class="fl">Date</span><span class="fv">${esc(b.date || '—')}</span>
      </div>
      <div class="divider"></div>
      <div class="fl">Méfaits</div>
      ${RW(b, 'crimes', `<div class="crimes-text">${esc(b.crimes || 'Aucun méfait déclaré.')}</div>`)}
      ${b.notes || b.hidden?.notes ? `<div class="divider"></div><div class="fl">Notes du staff</div>${RW(b, 'notes', `<div class="crimes-text" style="border-left-color:#8b6914">${esc(b.notes)}</div>`)}` : ''}
      ${adminBtns}
    </div>
    <span class="page-num r">— ${idx * 2 + 2} —</span>
  </div>`;
}

function renderStats() {
  const pub = entries.filter((b) => !b.draft);
  const drafts = entries.filter((b) => b.draft);
  const rc = {};
  pub.forEach((b) => { if (b.rank) rc[b.rank] = (rc[b.rank] || 0) + 1; });
  let h = `<div class="stat"><div class="sdot" style="background:var(--gold)"></div>TOTAL : ${pub.length}</div>`;
  RANKS.forEach((r) => { if (rc[r]) h += `<div class="stat"><div class="sdot" style="background:${RI[r].color}"></div>RANG ${r} : ${rc[r]}</div>`; });
  if (isAdmin && drafts.length) h += `<div class="stat"><div class="sdot" style="background:var(--gold)"></div>BROUILLONS : ${drafts.length}</div>`;
  $('statsBar').innerHTML = h;
}

const navigate = (d) => { idx = Math.max(0, Math.min(filtered.length - 1, idx + d)); render(); };
$('prevBtn').addEventListener('click', () => navigate(-1));
$('nextBtn').addEventListener('click', () => navigate(1));
document.addEventListener('keydown', (e) => {
  if (document.querySelector('.overlay.open, .modal-bg.open')) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (e.key === 'ArrowRight') navigate(1);
  if (e.key === 'ArrowLeft') navigate(-1);
});

// Actions staff sur la fiche affichée
$('book').addEventListener('click', async (e) => {
  if (!isAdmin) return;
  const b = filtered[idx];
  if (!b) return;
  const redact = e.target.closest('[data-redact]');
  const act = e.target.closest('[data-act]')?.dataset.act;
  try {
    if (redact) {
      const f = redact.dataset.redact;
      await persist({ ...b, hidden: { ...(b.hidden || {}), [f]: !b.hidden?.[f] } });
    } else if (act === 'edit') openForm(b);
    else if (act === 'publish') { await persist({ ...b, draft: false }); toast('✔ Fiche publiée'); }
    else if (act === 'delete' && confirm(`Supprimer la fiche de ${b.name || 'ce membre'} ?`)) { await remove(b.id); toast('Fiche supprimée'); }
  } catch (err) { console.error(err); toast('⚠ Action refusée (' + (err.code || 'erreur') + ')'); }
});

// ── Formulaire ─────────────────────────────────────────────
let selectedRank = 'S', photoB64 = null, formHidden = {}, formDraft = false;

function setHideBtn(btn, on) { btn.classList.toggle('active', on); btn.textContent = on ? '🔒 Caché' : '▬ Visible'; }
function setDraftBtn(on) { const d = $('draftToggleBtn'); d.classList.toggle('active', on); d.textContent = on ? 'OUI' : 'NON'; }
function pickRank(r) { selectedRank = r; document.querySelectorAll('.rp').forEach((x) => x.classList.toggle('on', x.dataset.r === r)); }

function openForm(b = null) {
  $('formTitle').textContent = b ? '✏ Modifier la fiche' : '📋 Nouvelle fiche';
  $('fEditId').value = b?.id || '';
  $('fName').value = b?.name || '';
  $('fTag').value = b?.tag || '';
  $('fCrimes').value = b?.crimes || '';
  $('fNotes').value = b?.notes || '';
  $('fBounty').value = b?.bounty || '';
  $('fStatus').value = b?.status || 'active';
  $('fPhoto').value = '';
  photoB64 = safeImg(b?.photo) || null;
  $('photoPreview').src = photoB64 || '';
  $('photoPreview').style.display = photoB64 ? 'block' : 'none';
  pickRank(b?.rank || 'S');
  formHidden = { ...(b?.hidden || {}) };
  document.querySelectorAll('[data-hide]').forEach((btn) => setHideBtn(btn, !!formHidden[btn.dataset.hide]));
  formDraft = !!b?.draft;
  setDraftBtn(formDraft);
  $('formOverlay').classList.add('open');
}
const closeForm = () => $('formOverlay').classList.remove('open');

document.querySelectorAll('.rp').forEach((el) => el.addEventListener('click', () => pickRank(el.dataset.r)));
document.querySelectorAll('[data-hide]').forEach((btn) => btn.addEventListener('click', () => {
  const f = btn.dataset.hide; formHidden[f] = !formHidden[f]; setHideBtn(btn, formHidden[f]);
}));
$('draftToggleBtn').addEventListener('click', () => { formDraft = !formDraft; setDraftBtn(formDraft); });
$('formOverlay').addEventListener('click', (e) => { if (e.target === $('formOverlay') || e.target.closest('[data-close]')) closeForm(); });
$('addBtn').addEventListener('click', () => openForm());

$('fPhoto').addEventListener('change', (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const MAX = 250;
      let w = img.width, h = img.height;
      if (w > h) { if (w > MAX) { h = Math.round(h * MAX / w); w = MAX; } }
      else if (h > MAX) { w = Math.round(w * MAX / h); h = MAX; }
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      photoB64 = c.toDataURL('image/jpeg', 0.6);
      $('photoPreview').src = photoB64;
      $('photoPreview').style.display = 'block';
    };
    img.src = e.target.result;
  };
  r.readAsDataURL(f);
});

$('saveBtn').addEventListener('click', async () => {
  const name = $('fName').value.trim();
  if (!name) { toast('⚠ Pseudo requis'); return; }
  const editId = $('fEditId').value;
  const existing = entries.find((x) => x.id === editId);
  const b = {
    id: editId || Date.now().toString(),
    name, tag: $('fTag').value.trim(), crimes: $('fCrimes').value.trim(), notes: $('fNotes').value.trim(),
    bounty: $('fBounty').value.trim(), status: $('fStatus').value, rank: selectedRank,
    photo: photoB64 || null, date: existing?.date || new Date().toLocaleDateString('fr-FR'),
    hidden: { ...formHidden }, draft: formDraft,
  };
  try {
    await persist(b);
    toast(editId ? '✔ Fiche mise à jour' : (formDraft ? '📝 Brouillon enregistré' : '✔ Fiche ajoutée'));
    closeForm();
  } catch (err) { console.error(err); toast('⚠ Enregistrement refusé (' + (err.code || 'erreur') + ')'); }
});

// Import depuis l'ancien site (collection bandits_skyfall)
$('importBtn').addEventListener('click', async () => {
  if (!confirm("Copier toutes les fiches de l'ancien Bingo Book Skyfall dans le nouveau format ? Les fiches déjà présentes avec le même identifiant seront remplacées.")) return;
  try {
    const snap = await getDocs(collection(db, OLD));
    let n = 0;
    for (const d of snap.docs) {
      const o = d.data();
      const b = { id: String(o.id || d.id), date: o.date || '', hidden: o.hidden || {}, draft: !!o.draft };
      FIELDS.forEach((f) => { if (o[f] != null) b[f] = f === 'photo' ? (safeImg(o[f]) || null) : String(o[f]); });
      if (!b.name) continue;
      await persist(b);
      n++;
    }
    toast(`✔ ${n} fiche(s) importée(s)`);
  } catch (err) { console.error(err); toast('⚠ Import impossible (' + (err.code || 'erreur') + ')'); }
});
