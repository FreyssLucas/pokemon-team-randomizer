const { pokemon, types, themes } = window.PokeTeamData;
const { filterPokemon, drawTeam, replacePokemon, createSavedTeam, normalizeText } = window.PokeTeamUtils;

const STORAGE_KEY = "poketeam-lab-saved-v1";
const defaultFilters = () => ({ query: "", types: [], generation: "all", theme: "all", legendaryOnly: false });

const state = {
  team: [],
  size: 4,
  filters: defaultFilters(),
  saved: loadSaved(),
  replacementIndex: null,
  replacementQuery: "",
  replacementGeneration: "all"
};

const elements = {
  poolCount: document.querySelector("#pool-count"),
  teamSize: document.querySelector("#team-size"),
  teamSizeOutput: document.querySelector("#team-size-output"),
  drawTeam: document.querySelector("#draw-team"),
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
  savedList: document.querySelector("#saved-list"),
  savedEmpty: document.querySelector("#saved-empty"),
  savedCount: document.querySelector("#saved-count"),
  toast: document.querySelector("#toast"),
  saveDialog: document.querySelector("#save-dialog"),
  saveForm: document.querySelector("#save-form"),
  saveName: document.querySelector("#save-name"),
  cancelSave: document.querySelector("#cancel-save"),
  replacementDialog: document.querySelector("#replacement-dialog"),
  replacementTitle: document.querySelector("#replacement-title"),
  replacementCurrent: document.querySelector("#replacement-current"),
  replacementSearch: document.querySelector("#replacement-search"),
  replacementGeneration: document.querySelector("#replacement-generation"),
  replacementCount: document.querySelector("#replacement-count"),
  replacementResults: document.querySelector("#replacement-results"),
  cancelReplacement: document.querySelector("#cancel-replacement")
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

function openDialog(dialog) {
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function closeDialog(dialog) {
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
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
  return `
    <article class="pokemon-card accent-${pokemonItem.types[0]}">
      <button class="pokemon-select" type="button" data-replace-index="${index}" aria-label="Remplacer ${escapeHtml(pokemonItem.name)} manuellement">
        <span class="pokemon-number">#${String(pokemonItem.id).padStart(3, "0")}</span>
        <span class="pokemon-image-wrap">
          <img data-pokemon-image src="${spriteUrl(pokemonItem)}" alt="" loading="lazy">
          <span class="pokemon-fallback" hidden>${escapeHtml(pokemonInitial(pokemonItem))}</span>
        </span>
        <strong class="pokemon-name">${escapeHtml(pokemonItem.name)}</strong>
        <span class="type-list">${typeBadges(pokemonItem)}</span>
        <span class="pokemon-meta">Génération ${pokemonItem.generation}${pokemonItem.legendary ? " · Légendaire" : ""}</span>
        <span class="select-indicator">⇄ Remplacer manuellement</span>
      </button>
      <button class="remove-button" type="button" data-remove-index="${index}" aria-label="Retirer ${escapeHtml(pokemonItem.name)} de l'équipe">×</button>
    </article>`;
}

function renderTeam() {
  const hasTeam = state.team.length > 0;
  elements.teamCount.textContent = `${state.team.length}/6`;
  elements.teamGrid.innerHTML = state.team.map((pokemonItem, index) => pokemonCard(pokemonItem, index)).join("");
  elements.teamGrid.hidden = !hasTeam;
  elements.teamEmpty.hidden = hasTeam;
  elements.saveTeam.disabled = !hasTeam;
  elements.clearTeam.disabled = !hasTeam;
  bindImageFallbacks(elements.teamGrid);
}

function replacementPokemon(pokemonItem) {
  return `
    <button class="replacement-pokemon accent-${pokemonItem.types[0]}" type="button" data-replacement-id="${pokemonItem.id}" aria-label="Remplacer par ${escapeHtml(pokemonItem.name)}">
      <span class="replacement-avatar">${escapeHtml(pokemonInitial(pokemonItem))}</span>
      <span class="replacement-copy"><strong>${escapeHtml(pokemonItem.name)}</strong><small>${pokemonItem.types.map(typeLabel).map(escapeHtml).join(" · ")} · Génération ${pokemonItem.generation}</small></span>
      <span class="replacement-add" aria-hidden="true">+</span>
    </button>`;
}

function renderReplacementDialog() {
  const current = state.team[state.replacementIndex];
  if (!current) return;
  const query = normalizeText(state.replacementQuery);
  const available = pokemon.filter((item) => {
    if (item.id === current.id) return false;
    if (state.team.some((member, index) => index !== state.replacementIndex && member.id === item.id)) return false;
    if (state.replacementGeneration !== "all" && item.generation !== Number(state.replacementGeneration)) return false;
    return !query || normalizeText(item.name).includes(query);
  });
  const visible = available.slice(0, 40);
  elements.replacementTitle.textContent = `Remplacer ${current.name}`;
  elements.replacementCurrent.textContent = "Choisis manuellement le Pokémon qui prendra sa place. Les Pokémon déjà dans ta team sont masqués.";
  elements.replacementCount.textContent = `${available.length} Pokémon disponible${available.length > 1 ? "s" : ""}${available.length > 40 ? " · 40 affichés" : ""}`;
  elements.replacementResults.innerHTML = visible.length
    ? visible.map(replacementPokemon).join("")
    : `<div class="replacement-empty">Aucun Pokémon ne correspond à cette recherche.</div>`;
}

function openReplacementDialog(index) {
  if (!state.team[index]) return;
  state.replacementIndex = index;
  state.replacementQuery = "";
  state.replacementGeneration = "all";
  elements.replacementSearch.value = "";
  elements.replacementGeneration.value = "all";
  renderReplacementDialog();
  openDialog(elements.replacementDialog);
  elements.replacementSearch.focus();
}

function closeReplacementDialog() {
  closeDialog(elements.replacementDialog);
  state.replacementIndex = null;
}

function replaceSelectedPokemon(id) {
  const index = state.replacementIndex;
  const current = state.team[index];
  const replacement = pokemon.find((item) => item.id === Number(id));
  if (!current || !replacement) return;
  state.team = replacePokemon(state.team, index, replacement);
  state.replacementIndex = null;
  closeDialog(elements.replacementDialog);
  renderAll();
  showToast(`${current.name} a été remplacé par ${replacement.name}.`);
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
  renderSaved();
}

function drawRandomTeam(announce = true) {
  const pool = currentPool();
  if (!pool.length) {
    showToast("Aucun Pokémon ne correspond à ces filtres.");
    return;
  }
  state.team = drawTeam(pool, state.size);
  state.replacementIndex = null;
  renderAll();
  if (announce) showToast(state.team.length < state.size ? `Tirage terminé avec les ${state.team.length} Pokémon disponibles.` : `Votre nouvelle équipe de ${state.team.length} Pokémon est prête !`);
}

function removePokemon(index) {
  const removed = state.team[index];
  if (!removed) return;
  state.team.splice(index, 1);
  state.replacementIndex = null;
  renderAll();
  showToast(`${removed.name} a été retiré de votre équipe.`);
}

function resetFilters() {
  state.filters = defaultFilters();
  syncControls();
  showToast("Les filtres ont été réinitialisés.");
}

function openSaveDialog() {
  if (!state.team.length) return;
  const today = new Date().toLocaleDateString("fr-FR");
  elements.saveName.value = `${currentTheme().label} · ${today}`;
  openDialog(elements.saveDialog);
  elements.saveName.focus();
}

function closeSaveDialog() {
  closeDialog(elements.saveDialog);
}

elements.teamSize.addEventListener("input", (event) => {
  state.size = Number(event.target.value);
  elements.teamSizeOutput.textContent = `${state.size} Pokémon`;
  updatePoolCount();
});

elements.drawTeam.addEventListener("click", () => drawRandomTeam());
elements.emptyDraw.addEventListener("click", () => drawRandomTeam());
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
  drawRandomTeam(false);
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
  const removeButton = event.target.closest("[data-remove-index]");
  if (removeButton) {
    removePokemon(Number(removeButton.dataset.index));
    return;
  }
  const replaceButton = event.target.closest("[data-replace-index]");
  if (replaceButton) openReplacementDialog(Number(replaceButton.dataset.replaceIndex));
});

elements.replacementSearch.addEventListener("input", (event) => {
  state.replacementQuery = event.target.value;
  renderReplacementDialog();
});

elements.replacementGeneration.addEventListener("change", (event) => {
  state.replacementGeneration = event.target.value;
  renderReplacementDialog();
});

elements.replacementResults.addEventListener("click", (event) => {
  const button = event.target.closest("[data-replacement-id]");
  if (button) replaceSelectedPokemon(button.dataset.replacementId);
});

elements.cancelReplacement.addEventListener("click", closeReplacementDialog);
elements.replacementDialog.addEventListener("close", () => {
  state.replacementIndex = null;
});

elements.clearTeam.addEventListener("click", () => {
  if (!state.team.length || !window.confirm("Effacer les Pokémon de votre équipe actuelle ?")) return;
  state.team = [];
  state.replacementIndex = null;
  renderAll();
  showToast("Votre équipe actuelle a été effacée.");
});

elements.saveTeam.addEventListener("click", openSaveDialog);
elements.cancelSave.addEventListener("click", closeSaveDialog);
elements.saveForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!state.team.length) return;
  const savedTeam = createSavedTeam(state.team, elements.saveName.value);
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
    state.team = savedTeam.pokemonIds.map((id) => pokemon.find((item) => item.id === id)).filter(Boolean);
    state.replacementIndex = null;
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
state.team = drawTeam(currentPool(), state.size);
renderAll();
