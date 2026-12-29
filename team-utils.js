(function (root, factory) {
  const utils = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = utils;
  } else {
    root.PokeTeamUtils = utils;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function normalizeText(value) {
    return String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function filterPokemon(pokemon, filters = {}, themes = []) {
    const query = normalizeText(filters.query);
    const selectedTypes = Array.isArray(filters.types) ? filters.types : [];
    const theme = themes.find((item) => item.id === (filters.theme || "all"));

    return pokemon.filter((item) => {
      if (query && !normalizeText(item.name).includes(query)) return false;
      if (selectedTypes.length && !selectedTypes.some((type) => item.types.includes(type))) return false;
      if (filters.generation && filters.generation !== "all" && item.generation !== Number(filters.generation)) return false;
      if (filters.legendaryOnly && !item.legendary) return false;
      if (!theme || theme.id === "all") return true;
      if (theme.generation && item.generation !== theme.generation) return false;
      if (theme.legendaries && !item.legendary) return false;
      if (theme.types?.length && !theme.types.some((type) => item.types.includes(type))) return false;
      if (theme.tags?.length && !theme.tags.some((tag) => item.tags.includes(tag))) return false;
      return true;
    });
  }

  function drawTeam(pool, size = 1, rng = Math.random) {
    const requested = Math.max(1, Math.min(6, Math.floor(Number(size) || 1)));
    const shuffled = [...pool];
    const random = typeof rng === "function" ? rng : Math.random;

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const target = Math.min(index, Math.floor(random() * (index + 1)));
      [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
    }

    return shuffled.slice(0, Math.min(requested, shuffled.length));
  }

  function spriteUrl(pokemonItem) {
    if (!pokemonItem || !Number.isInteger(pokemonItem.id) || pokemonItem.id <= 0) {
      throw new TypeError("Pokémon invalide pour construire l'URL du sprite");
    }
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemonItem.id}.png`;
  }

  function replacePokemon(team, index, replacement) {
    if (!Number.isInteger(index) || index < 0 || index >= team.length) throw new RangeError("Remplacement invalide");
    if (!replacement || !Number.isInteger(replacement.id)) throw new TypeError("Pokémon de remplacement invalide");
    if (team.some((item, itemIndex) => itemIndex !== index && item.id === replacement.id)) throw new Error("Ce Pokémon est déjà dans l'équipe");
    const nextTeam = [...team];
    nextTeam[index] = replacement;
    return nextTeam;
  }

  function createSavedTeam(team, name, id, createdAt) {
    const trimmedName = String(name || "").trim();
    return {
      id: id || `team-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: trimmedName || "Équipe sans nom",
      pokemonIds: team.map((pokemon) => pokemon.id),
      createdAt: createdAt || new Date().toISOString()
    };
  }

  return { normalizeText, filterPokemon, drawTeam, spriteUrl, replacePokemon, createSavedTeam };
});
