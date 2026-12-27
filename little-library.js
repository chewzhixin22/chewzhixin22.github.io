const notes = [
  { title: "Rainy window club", text: "Rain makes the whole world sound like it is whispering. Best enjoyed with a warm drink.", shelf: "Soft days", emoji: "🌧️", tone: "lilac", tags: ["rain", "cozy", "tea"] },
  { title: "A very small victory", text: "You did the thing you were putting off. That counts, even if nobody else saw it.", shelf: "Tiny joys", emoji: "🌱", tone: "mint", tags: ["tiny win", "brave", "today"] },
  { title: "The cat loaf theorem", text: "If a cat fits in the box, the box is now exactly the right size.", shelf: "Curious things", emoji: "🐈", tone: "yellow", tags: ["cat", "science", "boxes"] },
  { title: "Clouds have backstage names", text: "The fluffy ones are cumulus. It sounds like a name for a very gentle wizard.", shelf: "Curious things", emoji: "☁️", tone: "lilac", tags: ["clouds", "sky", "words"] },
  { title: "Snack o’clock", text: "An apple tastes extra crisp when you eat it beside an open window.", shelf: "Tiny joys", emoji: "🍎", tone: "pink", tags: ["snack", "apple", "little things"] },
  { title: "For the slow mornings", text: "You are allowed to start softly. The day will still be there after breakfast.", shelf: "Soft days", emoji: "🍞", tone: "yellow", tags: ["morning", "breakfast", "gentle"] },
  { title: "A pocket-sized garden", text: "Basil cuttings can grow roots in a glass of water. Tiny jungle, incoming.", shelf: "Curious things", emoji: "🌿", tone: "mint", tags: ["plants", "garden", "basil"] },
  { title: "The nice socks rule", text: "Wear the socks with the little stars on an ordinary day. Ordinary days are real days.", shelf: "Tiny joys", emoji: "🧦", tone: "pink", tags: ["stars", "socks", "today"] },
  { title: "Moon mail", text: "The moon is reflecting sunlight back to us, like a very slow note from the sun.", shelf: "Curious things", emoji: "🌙", tone: "lilac", tags: ["moon", "space", "sun"] },
  { title: "A blanket fort is architecture", text: "Every chair becomes a pillar when a blanket roof is involved. Please respect the blueprints.", shelf: "Tiny joys", emoji: "⛺", tone: "yellow", tags: ["fort", "cozy", "build"] },
  { title: "When the day feels loud", text: "Find one quiet thing: a leaf, a mug, a slow breath. Start there.", shelf: "Soft days", emoji: "🍃", tone: "mint", tags: ["quiet", "breathe", "gentle"] },
  { title: "The old tree's tiny neighbors", text: "Moss holds little pockets of water, like a green neighborhood for very small creatures.", shelf: "Curious things", emoji: "🌳", tone: "mint", tags: ["moss", "forest", "tiny"] }
];

const searchForm = document.querySelector(".search-form");
const searchInput = document.querySelector("#note-search");
const noteGrid = document.querySelector("#note-grid");
const resultCount = document.querySelector("#result-count");
const emptyState = document.querySelector("#empty-state");
const filters = [...document.querySelectorAll(".filter-chip")];
const searchTerms = (value) => value.toLocaleLowerCase().match(/[a-z0-9]+/g) || [];
const tokens = (value) => searchTerms(value);

function termFrequency(words, term) {
  return words.reduce((count, word) => count + (word === term ? 1 : 0), 0);
}

function rankNotes(query, shelf) {
  const terms = [...new Set(searchTerms(query))];
  const candidates = notes.map((note, index) => {
    const title = tokens(note.title);
    const body = tokens(note.text);
    const tags = tokens(note.tags.join(" "));
    return { note, index, title, body, tags, length: title.length * 2.5 + tags.length * 1.5 + body.length };
  }).filter((item) => shelf === "All" || item.note.shelf === shelf);

  if (!terms.length) return candidates;
  const averageLength = candidates.reduce((sum, item) => sum + item.length, 0) / Math.max(candidates.length, 1);
  const totalDocs = candidates.length;

  return candidates.map((item) => {
    let score = 0;
    for (const term of terms) {
      const documentFrequency = candidates.filter((candidate) =>
        candidate.title.includes(term) || candidate.tags.includes(term) || candidate.body.includes(term)
      ).length;
      const inverseFrequency = Math.log(1 + (totalDocs - documentFrequency + 0.5) / (documentFrequency + 0.5));
      const weightedFrequency =
        termFrequency(item.title, term) * 2.5 +
        termFrequency(item.tags, term) * 1.5 +
        termFrequency(item.body, term);
      const lengthNorm = weightedFrequency + 1.2 * (0.25 + 0.75 * item.length / Math.max(averageLength, 1));
      score += inverseFrequency * weightedFrequency * 2.2 / lengthNorm;
    }
    return { ...item, score };
  }).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
}

function appendHighlightedText(element, text, terms) {
  if (!terms.length) {
    element.textContent = text;
    return;
  }
  const escapedTerms = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const matcher = new RegExp(`(${escapedTerms.join("|")})`, "gi");
  const fragment = document.createDocumentFragment();
  for (const part of text.split(matcher)) {
    if (terms.includes(part.toLocaleLowerCase())) {
      const mark = document.createElement("mark");
      mark.textContent = part;
      fragment.append(mark);
    } else {
      fragment.append(document.createTextNode(part));
    }
  }
  element.append(fragment);
}

function createNoteCard(note, terms, index) {
  const card = document.createElement("article");
  card.className = `note-card tone-${note.tone}`;
  card.style.animationDelay = `${Math.min(index, 8) * 25}ms`;

  const top = document.createElement("div");
  top.className = "note-top";
  const emoji = document.createElement("span");
  emoji.className = "note-emoji";
  emoji.setAttribute("aria-hidden", "true");
  emoji.textContent = note.emoji;
  const shelf = document.createElement("span");
  shelf.className = "note-shelf";
  shelf.textContent = note.shelf;
  top.append(emoji, shelf);

  const title = document.createElement("h3");
  appendHighlightedText(title, note.title, terms);
  const text = document.createElement("p");
  appendHighlightedText(text, note.text, terms);

  const tags = document.createElement("div");
  tags.className = "note-tags";
  for (const tag of note.tags) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "note-tag";
    button.dataset.query = tag;
    button.setAttribute("aria-label", `Search notes tagged ${tag}`);
    button.textContent = `#${tag}`;
    tags.append(button);
  }

  card.append(top, title, text, tags);
  return card;
}

function renderNotes() {
  const query = searchInput.value.trim();
  const terms = [...new Set(searchTerms(query))];
  const activeShelf = filters.find((filter) => filter.classList.contains("is-active"))?.dataset.shelf || "All";
  const results = rankNotes(query, activeShelf);
  noteGrid.replaceChildren(...results.map((result, index) => createNoteCard(result.note, terms, index)));
  resultCount.textContent = `${results.length} ${results.length === 1 ? "little note" : "little notes"}`;
  emptyState.hidden = results.length !== 0;
  noteGrid.hidden = results.length === 0;
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderNotes();
  searchInput.blur();
});
searchInput.addEventListener("input", renderNotes);

for (const filter of filters) {
  filter.addEventListener("click", () => {
    for (const button of filters) {
      const isActive = button === filter;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    }
    renderNotes();
  });
}

document.querySelectorAll(".suggestions [data-query]").forEach((button) => {
  button.addEventListener("click", () => {
    searchInput.value = button.dataset.query;
    renderNotes();
    searchInput.focus();
  });
});

noteGrid.addEventListener("click", (event) => {
  const tagButton = event.target.closest(".note-tag");
  if (!tagButton) return;
  searchInput.value = tagButton.dataset.query;
  renderNotes();
  searchInput.focus();
});

document.querySelector("#reset-search").addEventListener("click", () => {
  searchInput.value = "";
  for (const filter of filters) {
    const isActive = filter.dataset.shelf === "All";
    filter.classList.toggle("is-active", isActive);
    filter.setAttribute("aria-pressed", String(isActive));
  }
  renderNotes();
  searchInput.focus();
});

renderNotes();
