// Connexion Firebase partagée par toutes les pages.
// Aucun mot de passe ici : un compte est « staff » seulement si son
// identifiant (UID) existe dans la collection Firestore `admins`,
// et les règles Firestore (firestore.rules) l'imposent côté serveur.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, doc, getDoc } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import { FIREBASE_CONFIG } from './config.js';

export const app = initializeApp(FIREBASE_CONFIG);
export const db = getFirestore(app);
export const auth = getAuth(app);

let state = { user: null, admin: false, ready: false };
const listeners = new Set();

/** Vrai si ce compte est dans `admins`. Lève une erreur si Firebase ne répond pas. */
export const isStaff = async (user) => (await getDoc(doc(db, 'admins', user.uid))).exists();

onAuthStateChanged(auth, async (user) => {
  let admin = false;
  if (user) {
    try { admin = await isStaff(user); }
    catch (e) { console.error(e); }
  }
  state = { user, admin, ready: true };
  listeners.forEach((cb) => cb(state));
});

/** Appelle cb({user, admin, ready}) maintenant (si prêt) et à chaque changement. */
export function onSession(cb) {
  listeners.add(cb);
  if (state.ready) cb(state);
  return () => listeners.delete(cb);
}
export const session = () => state;

export async function login() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}
export const logout = () => signOut(auth);
