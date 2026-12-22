// ─────────────────────────────────────────────────────────────
//  CONFIGURATION DU SITE SKYFALL
//  C'est ici que tu modifies les infos qui changent souvent.
// ─────────────────────────────────────────────────────────────

export const SITE = {
  name: 'Skyfall',
  // Lien d'invitation Discord (mets ton vrai lien ici)
  discordUrl: 'https://discord.gg/TON-INVITATION',
  // Chiffres affichés sur l'accueil
  members: '100+',
  tagline: 'Le serveur communautaire pour jouer ensemble et discuter : Fortnite, Roblox, soirées RP et jeux de discussion.',
};

// Équipe affichée sur la page « Équipe ».
// role : Fondateur, Admin, Modérateur, Animateur...
// avatar : lien vers une image (facultatif)
export const TEAM = [
  { name: 'Fondateur 1', role: 'Fondateur', desc: 'Co-créateur de Skyfall.', avatar: '' },
  { name: 'Fondateur 2', role: 'Fondateur', desc: 'Co-créateur de Skyfall.', avatar: '' },
  { name: 'À recruter', role: 'Modérateur', desc: 'Tu veux aider le serveur ? Postule sur le Discord.', avatar: '' },
];

// Configuration Firebase du projet Skyfall (ces valeurs sont publiques par nature :
// la sécurité vient de la connexion Google + des règles Firestore).
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBoUWnmxaM-CTrlfkHV61LxAYONAAy9FuM',
  authDomain: 'skyfall-f8a00.firebaseapp.com',
  projectId: 'skyfall-f8a00',
  storageBucket: 'skyfall-f8a00.firebasestorage.app',
  messagingSenderId: '645936721574',
  appId: '1:645936721574:web:320c18d78869ceab9a8e67',
};
