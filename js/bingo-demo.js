// Fiches d'exemple pour regarder la page sans base de données.
// Ne marche que sur les aperçus Netlify et en local (voir js/bingo.js).
import { normalize, toPublic } from './bingo-data.js';

let fiches = [
  { id: '4', name: 'Kurokage', rank: 'S', status: 'renegat', bounty: 1200000, date: '24/12/2026', state: 'published', crimes: 'Individu classé haut risque suite à plusieurs infiltrations nocturnes non autorisées. Ne jamais engager seul.', hiddenFields: [{ label: 'Note interne staff', value: 'Suspecté de complicité avec une faction extérieure. Surveillance discrète prioritaire.' }] },
  { id: '3', name: 'Raiden_X', rank: 'A', status: 'active', bounty: 450000, date: '24/12/2026', state: 'published', crimes: 'Signalé à plusieurs reprises en bordure de zone neutre. Toute information vérifiée doit être transmise au staff.' },
  { id: '1', name: 'Sora_V', rank: 'B', status: 'watch', bounty: 120000, date: '23/12/2026', state: 'published', crimes: 'Profil placé sous observation préventive après deux altercations mineures en session RP.' },
  { id: '2', name: 'Vex_09', rank: 'C', status: 'ban', bounty: 40000, date: '23/12/2026', state: 'draft', crimes: 'Brouillon de fiche en attente de vérification avant publication officielle.' },
];
let send = () => {};
export const demoStore = {
  listen(admin, onData) {
    send = () => onData(fiches.filter((f) => admin || f.state === 'published').map((f) => normalize(admin ? f : toPublic(f))));
    send();
    return () => {};
  },
  async save(f) { fiches = [{ ...f, rev: Date.now() }, ...fiches.filter((x) => x.id !== f.id)]; send(); },
  async remove(id) { fiches = fiches.filter((x) => x.id !== id); send(); },
};
