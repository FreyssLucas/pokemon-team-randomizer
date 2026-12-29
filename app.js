const { pokemon, types, themes } = window.PokeTeamData;
const { filterPokemon, drawTeam, swapPokemon, createSavedTeam } = window.PokeTeamUtils;

const STORAGE_KEY = "poketeam-lab-saved-v1";
const defaultFilters = () => ({ query: "", types: [], generation: "all", theme: "all", legendaryOnly: false });

const state = {
  teamA: [],
  teamB: [],
  size: 4,
  filters: defaultFilters(),
  selected: { a: null, b: null },
  saved: loadSaved()
};

const elements = {
  poolCount: document.querySelector("#pool-count"),
  teamSize: document.querySelector("#team-size"),
  teamSizeOutput: document.querySelector("#team-size-output"),
  drawTeam: document.querySelector("#draw-team"),
  drawTeamB: document.querySelector("#draw-team-b"),
  emptyDraw: document.querySelector("#empty-draw"),
  resetFilters: document.querySelector("#reset-filters"),
  searchInput: document.querySelector("#search-input"),
  generationFilter: document.querySelector("#generation-filter"),
  legendaryFilter: document.querySelector("#legendary-filter"),
  typeFilters: document.querySelector("#type-filters"),
  themeGrid: document.querySelector("#theme-grid"),
  toggleFilters: document.querySelector("#toggle-filters"),
  filtersContent: document.querySelector("#filters-content"),
  drawHint: document.querySelector("#draw-hint"),
  teamGrid: document.querySelector("#team-grid"),
  teamEmpty: document.querySelector("#team-empty"),
  teamCount: document.querySelector("#team-count"),
  activeThemeLabel: document.querySelector("#active-theme-label"),
  saveTeam: document.querySelector("#save-team"),
  clearTeam: document.querySelector("#clear-team"),
  tradeAList: document.querySelector("#trade-a-list"),
  tradeBList: document.querySelector("#trade-b-list"),
  tradeACount: document.querySelector("#trade-a-count"),
  tradeBCount: document.querySelector("#trade-b-count"),
  tradeSelection: document.querySelector("#trade-selection"),
  confirmTrade: document.querySelector("#confirm-trade"),
  savedList: document.querySelector("#saved-list"),
  savedEmpty: document.querySelector("#saved-empty"),
  savedCount: document.querySelector("#saved-count"),
  toast: document.querySelector("#toast"),
  saveDialog: document.querySelector("#save-dialog"),
  saveForm: document.querySelector("#save-form"),
  saveName: document.querySelector("#save-name"),
  cancelSave: document.querySelector("#cancel-save")
};

let toastTimeout;

function loadSaved() {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item) => item && typeof item.id === "string" && typeof item.name === "string" && Array.isArray(item.pokemonIds));
  } catch {
    return [];
  }
}

function persistSaved() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.saved));
  } catch {
    showToast("Le stockage local est indisponible, la team sera conservée pour cette session.");
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[character]);
}

function typeLabel(type) {
  return types[type]?.label || type;
}

function typeBadges(pokemonItem) {
  return pokemonItem.types.map((type) => `<span class="type-badge type-${type}">${escapeHtml(typeLabel(type))}</span>`).join("");
}

function spriteUrl(pokemonItem) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemonItem.id}.png`;
}

function pokemonInitial(pokemonItem) {
  return pokemonItem.name.charAt(0).toUpperCase();
}

function showToast(message) {
  window.clearTimeout(toastTimeout);
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  toastTimeout = window.setTimeout(() => elements.toast.classList.remove("visible"), 3600);
}

function currentPool() {
  return filterPokemon(pokemon, state.filters, themes);
}

function currentTheme() {
  return themes.find((theme) => theme.id === state.filters.theme) || themes[0];
}

function bindImageFallbacks(container) {
  container.querySelectorAll("img[data-pokemon-image]").forEach((image) => {
    const showFallback = () => {
      image.hidden = true;
      const fallback = image.parentElement.querySelector(".pokemon-fallback");
      if (fallback) fallback.hidden = false;
    };
    image.addEventListener("error", showFallback, { once: true });
    if (image.complete && image.naturalWidth === 0) showFallback();
  });
}

function pokemonCard(pokemonItem, index) {
  const selected = state.selected.a === index;
  return `
    <article class="pokemon-card accent-${pokemonItem.types[0]} ${selected ? "selected" : ""}">
      <button class="pokemon-select" type="button" data-select-side="a" data-index="${index}" aria-pressed="${selected}" aria-label="Sélectionner ${escapeHtml(pokemonItem.name)} pour l'échange">
        <span class="pokemon-number">#${String(pokemonItem.id).padStart(3, "0")}</span>
        <span class="pokemon-image-wrap">
          <img data-pokemon-image src="${spriteUrl(pokemonItem)}" alt="" loading="lazy">
          <span class="pokemon-fallback" hidden>${escapeHtml(pokemonInitial(pokemonItem))}</span>
        </span>
        <strong class="pokemon-name">${escapeHtml(pokemonItem.name)}</strong>
        <span class="type-list">${typeBadges(pokemonItem)}</span>
        <span class="pokemon-meta">Génération ${pokemonItem.generation}${pokemonItem.legendary ? " · Légendaire" : ""}</span>
        <span class="select-indicator">${selected ? "✓ Sélectionné" : "+ Pour l'échange"}</span>
      </button>
      <button class="remove-button" type="button" data-remove-side="a" data-index="${index}" aria-label="Retirer ${escapeHtml(pokemonItem.name)} de l'équipe">×</button>
    </article>`;
}

function renderTeam() {
  const hasTeam = state.teamA.length > 0;
  elements.teamCount.textContent = `${state.teamA.length}/6`;
  elements.teamGrid.innerHTML = state.teamA.map((pokemonItem, index) => pokemonCard(pokemonItem, index)).join("");
  elements.teamGrid.hidden = !hasTeam;
  elements.teamEmpty.hidden = hasTeam;
  elements.saveTeam.disabled = !hasTeam;
  elements.clearTeam.disabled = !hasTeam;
  bindImageFallbacks(elements.teamGrid);
}

function tradePokemon(pokemonItem, side, index) {
  const selected = state.selected[side] === index;
  return `
    <button class="trade-pokemon ${selected ? "selected" : ""}" type="button" data-trade-side="${side}" data-index="${index}" aria-pressed="${selected}">
      <span class="trade-avatar accent-${pokemonItem.types[0]}">${escapeHtml(pokemonInitial(pokemonItem))}</span>
      <span class="trade-pokemon-copy"><strong>${escapeHtml(pokemonItem.name)}</strong><small>${pokemonItem.types.map(typeLabel).map(escapeHtml).join(" · ")}</small></span>
      <span class="trade-check" aria-hidden="true">${selected ? "✓" : "+"}</span>
    </button>`;
}

function renderTradeList(side) {
  const team = side === "a" ? state.teamA : state.teamB;
  const container = side === "a" ? elements.tradeAList : elements.tradeBList;
  const count = side === "a" ? elements.tradeACount : elements.tradeBCount;
  count.textContent = `${team.length} Pokémon`;
  container.innerHTML = team.length
    ? team.map((pokemonItem, index) => tradePokemon(pokemonItem, side, index)).join("")
    : `<div class="trade-empty">${side === "a" ? "Tirez votre équipe pour commencer." : "Créez une équipe B pour troquer."}</div>`;
}

function updateTradeSelection() {
  const indexA = state.selected.a;
  const indexB = state.selected.b;
  const validA = Number.isInteger(indexA) && state.teamA[indexA];
  const validB = Number.isInteger(indexB) && state.teamB[indexB];
  elements.confirmTrade.disabled = !validA || !validB;

  if (validA && validB) {
    elements.tradeSelection.textContent = `${state.teamA[indexA].name} ⇄ ${state.teamB[indexB].name}`;
  } else if (validA) {
    elements.tradeSelection.textContent = `${state.teamA[indexA].name} sélectionné. Choisissez maintenant un Pokémon dans l'équipe B.`;
  } else if (validB) {
    elements.tradeSelection.textContent = `${state.teamB[indexB].name} sélectionné. Choisissez maintenant un Pokémon dans votre team.`;
  } else {
    elements.tradeSelection.textContent = "Les sélections apparaîtront ici.";
  }
}

function renderTrade() {
  if (!Number.isInteger(state.selected.a) || !state.teamA[state.selected.a]) state.selected.a = null;
  if (!Number.isInteger(state.selected.b) || !state.teamB[state.selected.b]) state.selected.b = null;
  renderTradeList("a");
  renderTradeList("b");
  updateTradeSelection();
}

function renderThemes() {
  elements.themeGrid.innerHTML = themes.map((theme) => `
    <button class="theme-card ${state.filters.theme === theme.id ? "active" : ""}" type="button" data-theme="${theme.id}" aria-pressed="${state.filters.theme === theme.id}">
      <span class="theme-icon" aria-hidden="true">${theme.icon}</span>
      <span class="theme-copy"><strong>${escapeHtml(theme.label)}</strong><small>${escapeHtml(theme.description)}</small></span>
      <span class="theme-arrow" aria-hidden="true">↗</span>
    </button>`).join("");
  elements.activeThemeLabel.textContent = currentTheme().label;
}

function renderTypeFilters() {
  elements.typeFilters.innerHTML = Object.entries(types).map(([type, meta]) => `
    <button class="type-chip type-${type} ${state.filters.types.includes(type) ? "selected" : ""}" type="button" data-type="${type}" aria-pressed="${state.filters.types.includes(type)}">${escapeHtml(meta.label)}</button>`).join("");
}

function updatePoolCount() {
  const count = currentPool().length;
  elements.poolCount.textContent = count;
  elements.drawTeam.disabled = count === 0;
  elements.drawTeamB.disabled = count === 0;
  elements.emptyDraw.disabled = count === 0;
  elements.drawHint.textContent = count === 0
    ? "Aucun Pokémon ne correspond à ces filtres. Élargissez votre recherche."
    : count < state.size
      ? `Seulement ${count} Pokémon correspondent : le tirage utilisera tout le pool disponible.`
      : `${count} Pokémon correspondent à votre sélection. Le tirage ne donne jamais deux fois le même Pokémon.`;
}

function syncControls() {
  elements.teamSize.value = state.size;
  elements.teamSizeOutput.textContent = `${state.size} Pokémon`;
  elements.searchInput.value = state.filters.query;
  elements.generationFilter.value = state.filters.generation;
  elements.legendaryFilter.checked = state.filters.legendaryOnly;
  renderTypeFilters();
  renderThemes();
  updatePoolCount();
}

function renderSaved() {
  elements.savedCount.textContent = state.saved.length;
  elements.savedEmpty.hidden = state.saved.length > 0;
  elements.savedList.hidden = state.saved.length === 0;
  elements.savedList.innerHTML = state.saved.map((savedTeam) => {
    const members = savedTeam.pokemonIds.map((id) => pokemon.find((item) => item.id === id)).filter(Boolean);
    const date = new Date(savedTeam.createdAt);
    const formattedDate = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
    return `
      <article class="saved-card">
        <div class="saved-card-heading"><span class="saved-star" aria-hidden="true">☆</span><div><h3>${escapeHtml(savedTeam.name)}</h3><p>${members.length} Pokémon${formattedDate ? ` · ${escapeHtml(formattedDate)}` : ""}</p></div></div>
        <div class="saved-members">${members.map((member) => `<span class="saved-member">${escapeHtml(member.name)}</span>`).join("")}</div>
        <div class="saved-card-actions"><button class="button button-small button-secondary" type="button" data-load-saved="${escapeHtml(savedTeam.id)}">Charger la team</button><button class="text-button danger" type="button" data-delete-saved="${escapeHtml(savedTeam.id)}">Supprimer</button></div>
      </article>`;
  }).join("");
}

function renderAll() {
  renderTeam();
  renderTrade();
  renderSaved();
}

function drawA(announce = true) {
  const pool = currentPool();
  if (!pool.length) {
    showToast("Aucun Pokémon ne correspond à ces filtres.");
    return;
  }
  state.teamA = drawTeam(pool, state.size);
  state.selected.a = null;
  renderAll();
  if (announce) showToast(state.teamA.length < state.size ? `Tirage terminé avec les ${state.teamA.length} Pokémon disponibles.` : `Votre nouvelle équipe de ${state.teamA.length} Pokémon est prête !`);
}

function drawB(announce = true) {
  const pool = currentPool();
  if (!pool.length) {
    showToast("Aucun Pokémon ne correspond à ces filtres.");
    return;
  }
  state.teamB = drawTeam(pool, state.size);
  state.selected.b = null;
  renderTrade();
  if (announce) showToast("Une nouvelle équipe B est prête à troquer.");
}

function selectPokemon(side, index) {
  state.selected[side] = state.selected[side] === index ? null : index;
  renderTeam();
  renderTrade();
}

function removePokemon(index) {
  const removed = state.teamA[index];
  if (!removed) return;
  state.teamA.splice(index, 1);
  state.selected.a = null;
  renderAll();
  showToast(`${removed.name} a été retiré de votre équipe.`);
}

function resetFilters() {
  state.filters = defaultFilters();
  syncControls();
  showToast("Les filtres ont été réinitialisés.");
}

function openSaveDialog() {
  if (!state.teamA.length) return;
  const today = new Date().toLocaleDateString("fr-FR");
  elements.saveName.value = `${currentTheme().label} · ${today}`;
  if (typeof elements.saveDialog.showModal === "function") elements.saveDialog.showModal();
  else elements.saveDialog.setAttribute("open", "");
  elements.saveName.focus();
}

function closeSaveDialog() {
  if (typeof elements.saveDialog.close === "function") elements.saveDialog.close();
  else elements.saveDialog.removeAttribute("open");
}

elements.teamSize.addEventListener("input", (event) => {
  state.size = Number(event.target.value);
  elements.teamSizeOutput.textContent = `${state.size} Pokémon`;
  updatePoolCount();
});

elements.drawTeam.addEventListener("click", () => drawA());
elements.emptyDraw.addEventListener("click", () => drawA());
elements.drawTeamB.addEventListener("click", () => drawB());
elements.resetFilters.addEventListener("click", resetFilters);

elements.searchInput.addEventListener("input", (event) => {
  state.filters.query = event.target.value;
  updatePoolCount();
});

elements.generationFilter.addEventListener("change", (event) => {
  state.filters.generation = event.target.value;
  updatePoolCount();
});

elements.legendaryFilter.addEventListener("change", (event) => {
  state.filters.legendaryOnly = event.target.checked;
  updatePoolCount();
});

elements.typeFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-type]");
  if (!button) return;
  const type = button.dataset.type;
  state.filters.types = state.filters.types.includes(type)
    ? state.filters.types.filter((item) => item !== type)
    : [...state.filters.types, type];
  renderTypeFilters();
  updatePoolCount();
});

elements.themeGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-theme]");
  if (!button) return;
  const theme = themes.find((item) => item.id === button.dataset.theme);
  if (!theme) return;
  state.filters = { ...defaultFilters(), theme: theme.id };
  syncControls();
  drawA(false);
  showToast(`Thème « ${theme.label} » appliqué. Bonne team !`);
});

elements.toggleFilters.addEventListener("click", () => {
  const willHide = !elements.filtersContent.hidden;
  elements.filtersContent.hidden = willHide;
  elements.toggleFilters.setAttribute("aria-expanded", String(!willHide));
  elements.toggleFilters.setAttribute("aria-label", willHide ? "Afficher les filtres" : "Masquer les filtres");
  elements.toggleFilters.textContent = willHide ? "+" : "−";
});

elements.teamGrid.addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove-side]");
  if (removeButton) {
    removePokemon(Number(removeButton.dataset.index));
    return;
  }
  const selectButton = event.target.closest("[data-select-side]");
  if (selectButton) selectPokemon("a", Number(selectButton.dataset.index));
});

[elements.tradeAList, elements.tradeBList].forEach((container) => {
  container.addEventListener("click", (event) => {
    const button = event.target.closest("[data-trade-side]");
    if (!button) return;
    selectPokemon(button.dataset.tradeSide, Number(button.dataset.index));
  });
});

elements.confirmTrade.addEventListener("click", () => {
  const indexA = state.selected.a;
  const indexB = state.selected.b;
  if (!Number.isInteger(indexA) || !Number.isInteger(indexB) || !state.teamA[indexA] || !state.teamB[indexB]) return;
  const names = [state.teamA[indexA].name, state.teamB[indexB].name];
  const result = swapPokemon(state.teamA, state.teamB, indexA, indexB);
  state.teamA = result.teamA;
  state.teamB = result.teamB;
  state.selected = { a: null, b: null };
  renderAll();
  showToast(`Échange réussi : ${names[0]} ⇄ ${names[1]}`);
});

elements.clearTeam.addEventListener("click", () => {
  if (!state.teamA.length || !window.confirm("Effacer les Pokémon de votre équipe actuelle ?")) return;
  state.teamA = [];
  state.selected.a = null;
  renderAll();
  showToast("Votre équipe actuelle a été effacée.");
});

elements.saveTeam.addEventListener("click", openSaveDialog);
elements.cancelSave.addEventListener("click", closeSaveDialog);
elements.saveForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!state.teamA.length) return;
  const savedTeam = createSavedTeam(state.teamA, elements.saveName.value);
  state.saved.unshift(savedTeam);
  persistSaved();
  renderSaved();
  closeSaveDialog();
  showToast(`« ${savedTeam.name} » a été ajoutée à votre collection.`);
});

elements.savedList.addEventListener("click", (event) => {
  const loadButton = event.target.closest("[data-load-saved]");
  const deleteButton = event.target.closest("[data-delete-saved]");
  if (loadButton) {
    const savedTeam = state.saved.find((item) => item.id === loadButton.dataset.loadSaved);
    if (!savedTeam) return;
    state.teamA = savedTeam.pokemonIds.map((id) => pokemon.find((item) => item.id === id)).filter(Boolean);
    state.selected.a = null;
    renderAll();
    document.querySelector("#current-team-section").scrollIntoView({ behavior: "smooth", block: "start" });
    showToast(`« ${savedTeam.name} » est chargée.`);
  }
  if (deleteButton) {
    const savedTeam = state.saved.find((item) => item.id === deleteButton.dataset.deleteSaved);
    if (!savedTeam || !window.confirm(`Supprimer « ${savedTeam.name} » de votre collection ?`)) return;
    state.saved = state.saved.filter((item) => item.id !== savedTeam.id);
    persistSaved();
    renderSaved();
    showToast("La team a été supprimée de votre collection.");
  }
});

syncControls();
state.teamA = drawTeam(currentPool(), state.size);
state.teamB = drawTeam(currentPool(), state.size);
renderAll();
