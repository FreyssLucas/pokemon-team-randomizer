const test = require("node:test");
const assert = require("node:assert/strict");
const { pokemon, types } = require("../data.js");
const { drawTeam, spriteUrl } = require("../team-utils.js");
const reference = require("./fixtures/pokemon-reference.json");

test("chaque fiche correspond au nom, aux types, à la génération et au statut PokeAPI de son identifiant", () => {
  const expectedIds = Object.keys(reference.pokemon).map(Number).sort((a, b) => a - b);
  const actualIds = pokemon.map((item) => item.id).sort((a, b) => a - b);
  assert.deepEqual(actualIds, expectedIds);

  for (const item of pokemon) {
    const expected = reference.pokemon[item.id];
    assert.ok(expected, `Identifiant absent de la référence : ${item.id}`);
    assert.deepEqual(
      {
        name: item.name,
        types: item.types,
        generation: item.generation,
        legendary: item.legendary
      },
      expected,
      `Fiche incohérente pour #${item.id}`
    );
    assert.ok(item.types.every((type) => Boolean(types[type])), `Type inconnu pour #${item.id}`);
  }
});

test("les identifiants et les noms de la base sont uniques", () => {
  assert.equal(new Set(pokemon.map((item) => item.id)).size, pokemon.length);
  assert.equal(new Set(pokemon.map((item) => item.name)).size, pokemon.length);
});

test("chaque sprite utilise le même identifiant que la fiche Pokémon", () => {
  for (const item of pokemon) {
    assert.equal(
      spriteUrl(item),
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${item.id}.png`
    );
  }
  assert.throws(() => spriteUrl(null), TypeError);
  assert.throws(() => spriteUrl({ id: "25" }), TypeError);
});

test("seuls les vrais starters portent le tag starter", () => {
  const starterIds = new Set([
    1, 4, 7, 152, 155, 158, 252, 255, 258, 387, 390, 393,
    495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816,
    906, 909, 912
  ]);

  for (const item of pokemon) {
    assert.equal(
      item.tags.includes("starter"),
      starterIds.has(item.id),
      `Tag starter incorrect pour #${item.id} ${item.name}`
    );
  }
});

test("les tirages répétés ne modifient ni le pool ni les fiches", () => {
  const originalPool = structuredClone(pokemon);
  const firstDraw = drawTeam(pokemon, 6, () => 0.42);
  const firstSnapshot = structuredClone(firstDraw);
  const secondDraw = drawTeam(pokemon, 6, () => 0.84);

  assert.deepEqual(pokemon, originalPool);
  assert.deepEqual(firstDraw, firstSnapshot);
  assert.equal(new Set(secondDraw.map((item) => item.id)).size, secondDraw.length);
  for (const item of [...firstDraw, ...secondDraw]) {
    assert.deepEqual(
      { name: item.name, types: item.types, generation: item.generation, legendary: item.legendary },
      reference.pokemon[item.id]
    );
  }
});
