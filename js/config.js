// ─────────────────────────────────────────────────────────────
//  CONFIGURATION DU SITE SKYFALL
//  C'est ici que tu modifies les infos qui changent souvent.
// ─────────────────────────────────────────────────────────────

export const SITE = {
  name: 'Skyfall',
  // Lien d'invitation Discord (mets ton vrai lien ici)
  discordUrl: 'https://discord.gg/p52kM2CgrD',
  // Chiffres affichés sur l'accueil
  members: '100+',
  tagline: 'Le serveur communautaire pour jouer ensemble et discuter : Fortnite, Roblox, soirées RP et jeux de discussion.',
};

// Les « sous-Skyfall » : chaque univers a sa page (univers.html?u=id).
// Pour en ajouter un, copie un bloc et change les textes.
// id : court, sans espace ni accent (sert dans l'adresse de la page)
export const UNIVERS = [
  {
    id: 'rp', name: 'Skyfall RP', icon: '🎭',
    short: 'Le roleplay principal de Skyfall : incarne un personnage et vis des histoires avec la communauté.',
    desc: "Skyfall RP est l'univers principal du serveur. Crée ton personnage, rejoins les scénarios et fais avancer l'histoire avec les autres joueurs.",
    points: ['Salons RP avec leurs propres règles', 'Scénarios et événements menés par le staff', 'Le Bingo Book garde la trace des fauteurs de trouble'],
  },
  {
    id: 'fortnite', name: 'Skyfall Fortnite', icon: '🎯',
    short: 'Parties en équipe, créatif et soirées customs entre membres.',
    desc: 'Des sessions en duo, trio ou escouade, des cartes créatives et des parties personnalisées réservées aux membres.',
    points: ['Annonce ta session dans le salon Fortnite', 'Parties customs pendant les événements', 'Partage tes codes de cartes créatives'],
  },
  {
    id: 'roblox', name: 'Skyfall Roblox', icon: '🧱',
    short: 'Expériences à plusieurs, bac à sable et défis communautaires.',
    desc: "Des expériences à plusieurs, du bac à sable, du jeu de rôle et des défis organisés par l'équipe.",
    points: ['Rejoins les autres membres via le salon Roblox', 'Propose une expérience pour la prochaine soirée'],
  },
  {
    id: 'discussion', name: 'Skyfall Discussion', icon: '💬',
    short: 'Jeux de discussion et salons pour simplement parler.',
    desc: 'Pour ceux qui préfèrent parler : jeux de discussion pendant les soirées vocales et salons tranquilles ouverts à tous.',
    points: ['Jeux de discussion en vocal', 'Salons tranquilles pour discuter'],
  },
];

// Équipe affichée sur la page « Équipe ».
// role : Fondateur, Admin, Modérateur, Animateur...
// avatar : lien vers une image (facultatif)
export const TEAM = [
  { name: 'Onisuka', role: 'Fondateur', desc: 'Co-créateur de Skyfall. Mason sur les réseaux.', avatar: '' },
  { name: 'Shoku', role: 'Fondateur', desc: 'Co-créateur de Skyfall.', avatar: '' },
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
