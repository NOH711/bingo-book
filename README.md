# Skyfall

Site officiel de **Skyfall**, serveur Discord communautaire avec plusieurs univers : Fortnite, Roblox, RP et jeux de discussion.

## Pages
| Fichier | Contenu |
| --- | --- |
| `index.html` | Accueil, lien Discord, prochains événements |
| `univers.html` | Les univers Skyfall (RP, Fortnite, Roblox, Discussion), une page chacun |
| `evenements.html` | Agenda (le staff ajoute et modifie les événements depuis le site) |
| `bingo-book.html` | Le Bingo Book (registre des fauteurs de trouble) |
| `equipe.html` | L'équipe du serveur |
| `reglement.html` | Le règlement |

## Modifier le contenu
- Lien Discord, nombre de membres, phrase d'accroche et équipe : `js/config.js`.
- Univers (ajouter, renommer, textes) : `UNIVERS` dans `js/config.js`.
- Règlement : directement dans `reglement.html`.
- Événements et Bingo Book : depuis le site, connecté en **Staff**.

Adresse : https://skyfall-officiel.netlify.app (hébergé sur Netlify).

## Technique
Site statique (HTML, CSS, JavaScript), sans étape de build : il peut être
hébergé tel quel sur GitHub Pages, Netlify, Vercel ou Firebase Hosting.
Les données sont dans Firebase Firestore, et l'accès staff passe par la
connexion Google de Firebase.

**Avant la mise en ligne, suis [SECURITE.md](SECURITE.md).**
