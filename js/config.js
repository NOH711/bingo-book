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

// Configuration Firebase : À REMPLACER par celle du nouveau projet Skyfall
// (voir SECURITE.md, étape 2). Ces valeurs sont publiques par nature :
// la sécurité vient de la connexion Google + des règles Firestore).
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyA3uzwoW09DCM4A45vxTAUDeVKWS_Vxsek',
  authDomain: 'bingo-97d41.firebaseapp.com',
  projectId: 'bingo-97d41',
  storageBucket: 'bingo-97d41.firebasestorage.app',
  messagingSenderId: '943407990336',
  appId: '1:943407990336:web:225ddb37b7b20568aa41a5',
};
