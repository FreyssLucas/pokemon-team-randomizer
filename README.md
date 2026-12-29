# PokéTeam lab

Page web autonome pour tirer au sort une équipe de 1 à 6 Pokémon.

## Fonctionnalités

- Tirage aléatoire sans doublon, avec une taille d'équipe réglable de 1 à 6.
- Filtres par nom, type, génération et statut légendaire.
- Huit ambiances à thème : Kanto, légendaires, feu & foudre, eau & glace, nature & insecte, dragon & fée et starters.
- Deux équipes pour sélectionner un Pokémon de chaque côté et confirmer un échange.
- Sauvegarde des teams favorites dans le `localStorage` du navigateur, avec rechargement et suppression.
- Images Pokémon avec repli visuel si la connexion aux sprites est indisponible.

## Lancer la page

Ouvrez `index.html` dans un navigateur, ou lancez un petit serveur local :

```bash
npm start
```

Puis ouvrez `http://localhost:8000`.

## Tests

```bash
npm test
```

Les tests couvrent le tirage, les filtres, les thèmes, les échanges et la structure des teams sauvegardées. Aucune dépendance externe n'est nécessaire pour l'application ou les tests.
