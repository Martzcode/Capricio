# Changelog — Capricio

Entrées écrites manuellement à chaque release (version `YYYY.MM.xx`, tri décroissant).

## [2026.12.05]

- Application installée (Microsoft Store et installateur Windows) : l'interface retrouve tous ses styles. Les styles des écrans étaient bloqués par la politique de sécurité du contenu dans les versions empaquetées.
- Outillage : la CI vérifie que cette politique ne peut plus bloquer les styles.

## [2026.12.02]

- Tirage au sort : Entrée (ou Ctrl + Entrée dans la liste) lance le tirage.
- Pile ou face : compteur de séries (« 3 fois de suite »).
- Historique : recherche, filtre par outil, pagination, export JSON/texte, réouverture d'une décision dans son outil.
- Réglages (thème, langue, tutoriel) enregistrés dans la base locale ; la taille et la position de la fenêtre sont mémorisées.
- Dialogues : focus piégé, focus initial sur « Annuler », retour du focus à la fermeture.
- Liens externes limités au dépôt GitHub du projet.
- Outillage : ESLint, Prettier, rustfmt et clippy, avec une CI de vérification.

## [2026.12.01]

- Thème « auto » : suit désormais le changement de thème du système.
- Échap ferme d'abord le dialogue ou le menu ouvert au lieu de revenir à l'accueil ; il ne quitte plus un champ de saisie.
- Nombre aléatoire : « sans répétition » ne renvoie plus de doublon ; saisies invalides signalées au tirage ; mémoire réinitialisée au changement de bornes.
- Tirage au sort : erreur explicite au-delà de 500 options ou 200 caractères (plus de perte silencieuse).
- Historique : outil, titre, verdict et date suivent la langue courante.
- Pile ou face : l'entrée d'historique n'est plus perdue si on quitte pendant l'animation.
- Barre de titre : l'icône agrandir/restaurer reste synchronisée.
- Content Security Policy activée.

## [2026.10.02]

- Pile ou face : suppression de la mention « Côté 1 = logo · Côté 2 = nom ».
- Tirage de nombre : suppression de la mention « Cliquez sur Tirer ».

