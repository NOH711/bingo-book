// Événements : lecture publique, création / modification par le staff.
import { db, onSession } from './firebase.js';
import { collection, doc, onSnapshot, setDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { esc, safeUrl, toast } from './util.js';
import { UNIVERS } from './config.js';

const GAMES = ['Tout Skyfall', ...UNIVERS.map((u) => u.name)];
const col = collection(db, 'events');
let all = [];

const MONTHS = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];
function parts(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return { day: '?', month: '', time: '' };
  return {
    day: d.getDate(),
    month: MONTHS[d.getMonth()],
    time: d.toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' }),
  };
}

function card(e) {
  const p = parts(e.date);
  const past = new Date(e.date) < new Date(Date.now() - 3 * 3600e3);
  const link = safeUrl(e.link);
  return `<article class="card event${past ? ' past' : ''}">
    <div class="event-date"><b>${esc(p.day)}</b><span>${esc(p.month)}</span></div>
    <div>
      <span class="tag">${esc(e.game || 'Tout Skyfall')}</span>
      <h3>${esc(e.title)}</h3>
      <div class="meta">${esc(p.time)}${past ? ' · terminé' : ''}</div>
      ${e.description ? `<p>${esc(e.description)}</p>` : ''}
      ${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener">Plus d'infos →</a></p>` : ''}
    </div>
    <div class="admin-tools admin-only">
      <button class="btn small" data-edit="${esc(e.id)}">Modifier</button>
      <button class="btn small danger" data-del="${esc(e.id)}">Supprimer</button>
    </div>
  </article>`;
}

export function mountEvents(el, { limit = 0, upcomingOnly = false, onCount, game } = {}) {
  const draw = () => {
    const now = Date.now() - 3 * 3600e3;
    const pool = game ? all.filter((e) => e.game === game || e.game === 'Tout Skyfall') : all;
    const upcoming = pool.filter((e) => new Date(e.date) >= now).sort((a, b) => a.date.localeCompare(b.date));
    const past = pool.filter((e) => !(new Date(e.date) >= now)).sort((a, b) => b.date.localeCompare(a.date));
    let list = upcomingOnly ? upcoming : [...upcoming, ...past];
    if (limit) list = list.slice(0, limit);
    onCount?.(upcoming.length);
    el.innerHTML = list.length ? list.map(card).join('')
      : `<div class="empty">Aucun événement prévu pour l'instant. Reste connecté sur le Discord !</div>`;
  };
  onSnapshot(col, (snap) => {
    all = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((e) => e.title && e.date);
    draw();
  }, (err) => {
    console.error(err);
    el.innerHTML = `<div class="empty">Impossible de charger les événements.</div>`;
  });
  el.addEventListener('click', async (ev) => {
    const edit = ev.target.closest('[data-edit]');
    const del = ev.target.closest('[data-del]');
    if (edit) openEventForm(all.find((e) => e.id === edit.dataset.edit));
    if (del && confirm('Supprimer cet événement ?')) {
      try { await deleteDoc(doc(col, del.dataset.del)); toast('Événement supprimé'); }
      catch { toast('⚠ Action refusée'); }
    }
  });
}

let isAdmin = false;
onSession((s) => { isAdmin = s.admin; });

export function openEventForm(e = {}) {
  if (!isAdmin) return;
  const o = document.createElement('div');
  o.className = 'modal-bg open';
  o.innerHTML = `<form class="dialog">
    <h3>${e.id ? 'Modifier' : 'Nouvel'} événement</h3>
    <label>Titre</label><input name="title" required maxlength="100" value="${esc(e.title)}"/>
    <label>Jeu</label><select name="game">${GAMES.map((g) => `<option${g === e.game ? ' selected' : ''}>${g}</option>`).join('')}</select>
    <label>Date et heure</label><input name="date" type="datetime-local" required value="${esc(e.date)}"/>
    <label>Description</label><textarea name="description" maxlength="1500">${esc(e.description)}</textarea>
    <label>Lien (facultatif, https://…)</label><input name="link" type="url" value="${esc(e.link)}"/>
    <div class="dialog-actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary">Enregistrer</button></div>
  </form>`;
  o.addEventListener('click', (ev) => { if (ev.target === o || ev.target.hasAttribute('data-close')) o.remove(); });
  o.querySelector('form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    const data = {
      title: f.get('title').trim(), game: f.get('game'), date: f.get('date'),
      description: f.get('description').trim(), link: safeUrl(f.get('link')),
    };
    const id = e.id || Date.now().toString();
    try { await setDoc(doc(col, id), data); toast('✔ Événement enregistré'); o.remove(); }
    catch (err) { console.error(err); toast('⚠ Enregistrement refusé'); }
  });
  document.body.append(o);
}
