# PokéTeam lab

Page web autonome pour tirer au sort une équipe de 1 à 6 Pokémon.

## Fonctionnalités

- Tirage aléatoire sans doublon, avec une taille d'équipe réglable de 1 à 6.
- Filtres par nom, type, génération et statut légendaire.
- Huit ambiances à thème : Kanto, légendaires, feu & foudre, eau & glace, nature & insecte, dragon & fée et starters.
- Remplacement manuel : clique sur un Pokémon de ta team, puis choisis son remplaçant dans le Pokédex avec une recherche et un filtre de génération.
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

Les tests couvrent le tirage sans doublon et sans mutation, les filtres, les thèmes, le remplacement manuel et la structure des teams sauvegardées. Ils comparent aussi chaque fiche à un instantané de référence PokeAPI (noms français, types, génération et statut), vérifient que le sprite utilise le même identifiant et contrôlent les tags des starters. Aucune dépendance externe n'est nécessaire pour l'application ou les tests.

La référence de test est figée dans `tests/fixtures/pokemon-reference.json` à partir du commit PokeAPI `acf7a9d3a061c6865648e8dc6ce970ae664962fc`. L'identifiant reste la clé commune entre le nom, les types et l'image : toute incohérence fait échouer les tests.
