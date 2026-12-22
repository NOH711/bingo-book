# Créer le Firebase du site Skyfall (à faire une seule fois)

Le site n'a **aucun mot de passe dans le code**. Le staff se connecte avec
Google, et c'est Firebase qui vérifie les droits grâce aux règles de
`firestore.rules`.

## 1. Créer le projet
1. Va sur https://console.firebase.google.com et clique sur **Créer un projet**.
2. Nom : `skyfall` (ou ce que tu veux). Google Analytics : pas nécessaire.

## 2. Créer l'application web et récupérer la config
1. Dans le projet, clique sur l'icône **Web `</>`** (« Ajouter une application »).
2. Nom : `site-skyfall`. Ne coche pas Firebase Hosting. Clique sur **Enregistrer**.
3. Firebase affiche un bloc `const firebaseConfig = { apiKey: ..., ... }`.
   Copie ce bloc : il va dans `js/config.js` (`FIREBASE_CONFIG`).
   Ces valeurs ne sont pas secrètes, tu peux les envoyer à Claude.

## 3. Activer la base de données
1. Menu **Build > Firestore Database > Créer une base de données**.
2. Emplacement : `eur3 (europe-west)`. Mode : **production**.
3. Onglet **Règles** : remplace tout par le contenu de [`firestore.rules`](firestore.rules), puis **Publier**.

## 4. Activer la connexion Google
1. Menu **Build > Authentication > Commencer**.
2. Onglet **Sign-in method** > **Google** > Activer > choisis ton e-mail d'assistance > Enregistrer.
3. Onglet **Settings > Authorized domains** > **Ajouter un domaine** :
   - `bingo-book-renegate.netlify.app` (le site)
   - `deploy-preview-2--bingo-book-renegate.netlify.app` (l'aperçu, pour tester)

## 5. Te déclarer admin
1. Une fois la nouvelle config en place, ouvre le site, clique sur **Staff** et connecte-toi avec Google.
2. Une fenêtre « Compte non autorisé » affiche ton **identifiant (UID)**. Copie-le.
3. Dans Firestore : **Démarrer une collection** > nom `admins`.
4. ID du document : colle ton UID. Ajoute un champ `role` = `fondateur`. Enregistre.
5. Recharge le site : le bouton affiche « ● Staff connecté ».

Fais pareil pour ton pote avec son propre UID. Pour retirer quelqu'un du staff,
supprime son document dans `admins`.

## 6. Recommandé
- Google Cloud Console > API et services > Identifiants > la clé API du projet >
  Restrictions de sites web : n'autorise que les domaines du site.
- L'ancien projet Firebase (`bingo-97d41`) est ouvert à tout le monde et vide :
  supprime-le (Paramètres du projet > Supprimer le projet).
- Si l'ancien mot de passe admin est utilisé ailleurs (Discord, mail…), change-le :
  il reste visible dans l'historique GitHub.
