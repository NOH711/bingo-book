// Données du Bingo Book.
//  - bingo_public/{id} : ce que tout le monde peut lire. Les informations cachées
//    n'y sont PAS écrites, et les brouillons ou fiches rejetées n'y sont pas.
//  - bingo_full/{id}   : la fiche complète, lisible seulement par le staff
//    (imposé par firestore.rules, pas par l'affichage).
import { db } from './firebase.js';
import { collection, doc, onSnapshot, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { safeImg } from './util.js';

const PUBLIC = 'bingo_public';
const FULL = 'bingo_full';
const PUBLIC_FIELDS = ['id', 'name', 'rank', 'status', 'bounty', 'crimes', 'photo', 'date'];

export const RANKS = {
  S: 'Menace extrême', A: 'Très dangereux', B: 'Dangereux', C: 'Nuisible', D: 'Méfiant',
};
export const STATUS = { renegat: 'RENÉGAT', active: 'RECHERCHÉ', watch: 'SURVEILLÉ', ban: 'BANNI' };

/** Lit une fiche, y compris au format de la première version du site. */
export function normalize(d) {
  const old = d.hidden || {}; // ancien format : { champ: true } pour les champs cachés
  const secret = Array.isArray(d.hiddenFields) ? d.hiddenFields.map((h) => ({ label: String(h?.label ?? ''), value: String(h?.value ?? '') })) : [];
  const text = [];
  const move = (field, label) => {
    if (d[field] == null || d[field] === '') return '';
    if (!old[field]) return d[field];
    secret.push({ label, value: field === 'photo' ? 'Photo retirée de la fiche publique' : String(d[field]) });
    return '';
  };
  const name = move('name', 'Pseudo réel');
  const rank = move('rank', 'Rang réel');
  const status = move('status', 'Statut réel');
  const bounty = move('bounty', 'Prime réelle');
  const photo = move('photo', 'Photo');
  const tag = move('tag', 'Surnom');
  const crimes = move('crimes', 'Méfaits');
  const notes = move('notes', 'Notes du staff');
  if (tag) text.push(`Surnom : ${tag}`);
  if (crimes) text.push(crimes);
  if (notes) text.push(`Notes : ${notes}`);
  return {
    id: String(d.id), name: String(name || 'Classifié'),
    rank: Object.hasOwn(RANKS, rank) ? rank : 'D',
    status: Object.hasOwn(STATUS, status) ? status : 'watch',
    bounty: Number(String(bounty).replace(/\D/g, '').slice(0, 9)) || 0,
    crimes: text.join('\n\n'), photo: safeImg(photo), date: String(d.date || ''),
    hiddenFields: secret, rev: d.rev || 0,
    state: ['draft', 'published', 'rejected'].includes(d.state) ? d.state : d.draft ? 'draft' : 'published',
  };
}

export const toPublic = (f) => Object.fromEntries(PUBLIC_FIELDS.map((k) => [k, f[k]]));

export const firestoreStore = {
  listen(admin, onData, onError) {
    return onSnapshot(collection(db, admin ? FULL : PUBLIC),
      (snap) => onData(snap.docs.map((d) => normalize({ ...d.data(), id: d.id }))), onError);
  },
  async save(f) {
    const batch = writeBatch(db);
    batch.set(doc(db, FULL, f.id), { ...f, draft: f.state !== 'published', rev: Date.now() });
    if (f.state === 'published') batch.set(doc(db, PUBLIC, f.id), toPublic(f));
    else batch.delete(doc(db, PUBLIC, f.id));
    await batch.commit();
  },
  async remove(id) {
    const batch = writeBatch(db);
    batch.delete(doc(db, FULL, id));
    batch.delete(doc(db, PUBLIC, id));
    await batch.commit();
  },
};
