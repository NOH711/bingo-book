# Sécuriser le site Skyfall (à faire une seule fois)

L'ancien site contenait le mot de passe admin et les codes d'accès directement
dans le code, et le dépôt GitHub est public : n'importe qui pouvait les lire.
La base Firebase était aussi ouverte en écriture à tout le monde.

Le nouveau site n'a plus **aucun mot de passe dans le code**. Le staff se
connecte avec son compte Google, et c'est Firebase (côté serveur) qui vérifie
les droits. Il faut faire ces réglages dans la console Firebase pour que ça marche.

Console : https://console.firebase.google.com/project/bingo-97d41

## 1. Activer la connexion Google
Authentication > Sign-in method > Ajouter un fournisseur > **Google** > Activer > Enregistrer.

## 2. Autoriser le domaine du site
Authentication > Settings > **Authorized domains** > Ajouter le domaine où le
site est hébergé (par exemple `noh711.github.io` ou `skyfall.vercel.app`).
`localhost` est déjà autorisé pour les tests.

## 3. Te déclarer admin
1. Ouvre le site, clique sur **Staff** en haut à droite et connecte-toi avec Google.
2. Une fenêtre « Compte non autorisé » affiche ton **identifiant (UID)**. Copie-le.
3. Dans la console : Firestore Database > Démarrer une collection > nom `admins`.
4. ID du document : colle ton UID. Ajoute un champ `role` = `fondateur`. Enregistre.
5. Recharge le site : le bouton affiche « ● Staff connecté ».

Fais pareil pour ton pote (ou toute personne du staff) avec son propre UID.
Pour retirer quelqu'un du staff, supprime son document dans `admins`.

## 4. Publier les règles de sécurité
Firestore Database > **Règles** > remplace tout par le contenu du fichier
[`firestore.rules`](firestore.rules) > **Publier**.

À partir de là, plus personne ne peut écrire dans la base sans être dans `admins`.

## 5. Récupérer l'ancien Bingo Book
Sur la page Bingo Book, connecté en staff, clique sur **Importer l'ancien Bingo Book**.
Les fiches de l'ancienne collection `bandits_skyfall` sont recopiées dans le
nouveau format. Les champs « cachés » ne sont alors plus envoyés aux visiteurs.

## 6. Recommandé
- Si l'ancien mot de passe admin est utilisé ailleurs (Discord, mail…), change-le :
  il reste visible dans l'historique GitHub.
- Google Cloud Console > API et services > Identifiants > la clé API du projet >
  Restrictions de sites web : n'autorise que le domaine du site.
