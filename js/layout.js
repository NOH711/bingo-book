// En-tête, menu, pied de page, neige et bouton « Staff » communs à toutes les pages.
import { SITE } from './config.js';
import { onSession, login, logout, isStaff } from './firebase.js';
import { esc, toast } from './util.js';

const PAGES = [
  ['index.html', 'accueil', 'Accueil'],
  ['univers.html', 'univers', 'Univers'],
  ['evenements.html', 'evenements', 'Événements'],
  ['bingo-book.html', 'bingo', 'Bingo Book'],
  ['equipe.html', 'equipe', 'Équipe'],
  ['reglement.html', 'reglement', 'Règlement'],
];

const current = document.body.dataset.page;

const header = document.createElement('header');
header.className = 'site-header';
header.innerHTML = `
  <a class="brand" href="index.html">
    <img src="assets/skyfall-logo.jpg" alt="" width="36" height="36"/>
    <span>${esc(SITE.name)}</span>
  </a>
  <button class="burger" aria-label="Menu" aria-expanded="false">☰</button>
  <nav class="site-nav">
    ${PAGES.map(([href, key, label]) => `<a href="${href}"${key === current ? ' class="on" aria-current="page"' : ''}>${label}</a>`).join('')}
    <a class="nav-discord" href="${esc(SITE.discordUrl)}" target="_blank" rel="noopener">Rejoindre le Discord</a>
    <button class="staff-btn" id="staffBtn">Staff</button>
  </nav>`;
document.body.prepend(header);

const burger = header.querySelector('.burger');
const setMenu = (open) => {
  header.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
};
burger.addEventListener('click', () => setMenu(!header.classList.contains('open')));

const footer = document.createElement('footer');
footer.className = 'site-footer';
footer.innerHTML = `<span>© ${new Date().getFullYear()} ${esc(SITE.name)} · Serveur communautaire</span>
  <a href="${esc(SITE.discordUrl)}" target="_blank" rel="noopener">Discord</a>`;
document.body.append(footer);

// Ciel : étoiles sur Univers et Bingo Book, neige (« Skyfall ») sur les autres pages
const starry = ['univers', 'bingo'].includes(current);
const sky = document.createElement('div');
sky.className = starry ? 'stars' : 'snow';
sky.setAttribute('aria-hidden', 'true');
for (let i = 0; i < (starry ? 55 : 40); i++) {
  const f = document.createElement('i');
  const size = 1 + Math.random() * 2.5;
  f.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;` + (starry
    ? `top:${Math.random() * 100}%;animation-duration:${4 + Math.random() * 5}s;animation-delay:-${Math.random() * 9}s`
    : `animation-duration:${9 + Math.random() * 14}s;animation-delay:-${Math.random() * 20}s;opacity:${0.25 + Math.random() * 0.5}`);
  sky.appendChild(f);
}
document.body.prepend(sky);

// Bouton Staff : connexion Google, puis vérification côté Firestore
const btn = document.getElementById('staffBtn');
let sess = { user: null, admin: false };
onSession((s) => {
  sess = s;
  document.body.classList.toggle('is-admin', s.admin);
  if (!s.user) { btn.textContent = 'Staff'; btn.title = 'Connexion staff'; }
  else if (s.admin) { btn.textContent = '● Staff connecté'; btn.title = 'Se déconnecter'; }
  else { btn.textContent = 'Déconnexion'; btn.title = 'Ce compte n\'est pas staff'; }
});

const LOGIN_ERRORS = {
  'auth/unauthorized-domain': "La connexion staff n'est pas activée sur cette adresse. Utilise le site officiel, ou ajoute l'adresse aux domaines autorisés de Firebase.",
  'auth/popup-blocked': 'Ton navigateur a bloqué la fenêtre de connexion. Autorise les pop-ups pour ce site, puis réessaie.',
  'auth/network-request-failed': 'Pas de réponse de Google. Vérifie ta connexion internet, puis réessaie.',
  unavailable: 'Pas de réponse de Firebase. Vérifie ta connexion internet, puis recharge la page.',
};
const CLOSED_BY_USER = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

btn.addEventListener('click', async () => {
  setMenu(false);
  if (sess.user) { await logout(); toast('Déconnecté'); return; }
  try {
    const { user } = await login();
    if (await isStaff(user)) toast('Connecté en tant que staff');
    else showNotStaff(user);
  } catch (e) {
    if (CLOSED_BY_USER.includes(e?.code)) return;
    console.error(e);
    toast(LOGIN_ERRORS[e?.code] || `Connexion impossible. Réessaie dans un instant (${e?.code || 'erreur'}).`);
  }
});

function showNotStaff(user) {
  const o = document.createElement('div');
  o.className = 'modal-bg open';
  o.innerHTML = `<div class="dialog">
    <h3>Compte non autorisé</h3>
    <p>Ce compte Google n'a pas les droits staff. Si c'est ton compte, ajoute cet identifiant dans Firestore, collection <code>admins</code> (voir SECURITE.md) :</p>
    <input readonly value="${esc(user.uid)}" onclick="this.select()"/>
    <div class="dialog-actions"><button class="btn">Fermer</button></div>
  </div>`;
  o.addEventListener('click', (e) => { if (e.target === o || e.target.tagName === 'BUTTON') o.remove(); });
  document.body.append(o);
}
