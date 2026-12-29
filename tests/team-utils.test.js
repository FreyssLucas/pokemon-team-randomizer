const test = require("node:test");
const assert = require("node:assert/strict");
const { pokemon, themes } = require("../data.js");
const { normalizeText, filterPokemon, drawTeam, swapPokemon, createSavedTeam } = require("../team-utils.js");

test("normalizeText ignore les accents et la casse", () => {
  assert.equal(normalizeText("  Électhor  "), "electhor");
});

test("drawTeam returns the requested number of unique Pokémon", () => {
  const result = drawTeam(pokemon, 6, () => 0.42);
  assert.equal(result.length, 6);
  assert.equal(new Set(result.map((item) => item.id)).size, 6);
});

test("drawTeam respects small pools and the six-Pokémon limit", () => {
  assert.equal(drawTeam(pokemon.slice(0, 2), 6).length, 2);
  assert.equal(drawTeam(pokemon, 99).length, 6);
  assert.deepEqual(drawTeam([], 4), []);
});

test("filters combine search, type, generation and legendary status", () => {
  const firePokémon = filterPokemon(pokemon, { types: ["fire"] }, themes);
  assert.ok(firePokémon.length > 0);
  assert.ok(firePokémon.every((item) => item.types.includes("fire")));

  const generationOne = filterPokemon(pokemon, { generation: "1" }, themes);
  assert.ok(generationOne.length > 0);
  assert.ok(generationOne.every((item) => item.generation === 1));

  const accentSearch = filterPokemon(pokemon, { query: "electhor" }, themes);
  assert.ok(accentSearch.some((item) => item.name === "Électhor"));

  const legendary = filterPokemon(pokemon, { legendaryOnly: true }, themes);
  assert.ok(legendary.length > 0);
  assert.ok(legendary.every((item) => item.legendary));
});

test("every theme has enough Pokémon for a full team", () => {
  for (const theme of themes) {
    const pool = filterPokemon(pokemon, { theme: theme.id }, themes);
    assert.ok(pool.length >= 6, `${theme.id} has only ${pool.length} Pokémon`);
  }
});

test("swapPokemon exchanges both teams without mutating the inputs", () => {
  const teamA = [pokemon[0], pokemon[1]];
  const teamB = [pokemon[2], pokemon[3]];
  const originalA = [...teamA];
  const originalB = [...teamB];
  const result = swapPokemon(teamA, teamB, 0, 1);
  assert.deepEqual(teamA, originalA);
  assert.deepEqual(teamB, originalB);
  assert.equal(result.teamA[0], teamB[1]);
  assert.equal(result.teamB[1], teamA[0]);
  assert.throws(() => swapPokemon(teamA, teamB, 99, 0), RangeError);
});

test("createSavedTeam stores only the information needed to restore a team", () => {
  const saved = createSavedTeam(pokemon.slice(0, 3), "  Ma team  ", "saved-id", "2025-01-01T00:00:00.000Z");
  assert.deepEqual(saved, {
    id: "saved-id",
    name: "Ma team",
    pokemonIds: pokemon.slice(0, 3).map((item) => item.id),
    createdAt: "2025-01-01T00:00:00.000Z"
  });
});
