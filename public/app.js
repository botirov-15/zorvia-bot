const tg = window.Telegram?.WebApp;
const initData = tg?.initData || "";
const $ = (selector) => document.querySelector(selector);
const resultsEl = $("#results");
const noticeEl = $("#notice");
const countEl = $("#result-count");
const tabs = [...document.querySelectorAll(".tab")];
let currentView = "search";
let currentTracks = [];

tg?.ready();
tg?.expand();
$("#year").textContent = new Date().getFullYear();

if (tg?.initDataUnsafe?.user) {
  const user = tg.initDataUnsafe.user;
  $("#user-label").textContent = user.first_name || "ZORVIA foydalanuvchisi";
}

function setNotice(message, isError = false) {
  noticeEl.textContent = message;
  noticeEl.classList.toggle("error", isError);
}

async function api(path, options = {}) {
  if (!initData) throw new Error("Mini App’ni Telegram ilovasi ichidan oching.");
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Telegram-Init-Data": initData,
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Server bilan aloqa xatosi.");
  return data;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

function renderTracks(tracks, mode = "tracks") {
  currentTracks = tracks;
  countEl.textContent = tracks.length ? `${tracks.length} ta` : "";
  if (!tracks.length) {
    resultsEl.innerHTML = '<div class="empty">Hozircha ma’lumot yo‘q. Qidiruvdan foydalaning.</div>';
    return;
  }

  resultsEl.innerHTML = tracks.map((track) => {
    const id = Number(track.trackId);
    const cover = track.artworkUrl100 || "";
    const title = escapeHtml(track.trackName);
    const artist = escapeHtml(track.artistName);
    const listenUrl = /^https:\/\//.test(track.trackViewUrl || "") ? track.trackViewUrl : "#";
    return `<article class="track">
      <img class="cover" src="${escapeHtml(cover)}" alt="" loading="lazy">
      <div class="track-info">
        <div class="track-title" title="${title}">${title}</div>
        <div class="track-artist">${artist}</div>
        <div class="track-actions">
          <a class="action primary" href="${escapeHtml(listenUrl)}" target="_blank" rel="noopener noreferrer">Tinglash ↗</a>
          ${mode === "favorites"
            ? `<button class="action" data-remove="${id}">O‘chirish</button>`
            : `<button class="action" data-save="${id}">♡ Saqlash</button>`}
        </div>
      </div>
    </article>`;
  }).join("");
}

async function search(query) {
  currentView = "search";
  setActiveTab("search");
  $("#section-eyebrow").textContent = "DISCOVER";
  $("#section-title").textContent = "Qidiruv natijalari";
  setNotice("Musiqa qidirilmoqda...");
  resultsEl.innerHTML = "";
  try {
    const data = await api(`/api/search?q=${encodeURIComponent(query)}`);
    renderTracks(data.tracks || []);
    setNotice(data.tracks?.length ? "Topilgan treklar. Sevimlilarga saqlashingiz mumkin." : "Mos trek topilmadi. Boshqa so‘z bilan urinib ko‘ring.");
  } catch (error) {
    setNotice(error.message, true);
  }
}

async function loadFavorites() {
  currentView = "favorites";
  setActiveTab("favorites");
  $("#section-eyebrow").textContent = "YOUR COLLECTION";
  $("#section-title").textContent = "Sevimlilar";
  setNotice("Kutubxona yuklanmoqda...");
  resultsEl.innerHTML = "";
  try {
    const data = await api("/api/favorites");
    renderTracks(data.tracks || [], "favorites");
    setNotice("Sevimli treklaringiz shu yerda saqlanadi.");
  } catch (error) {
    setNotice(error.message, true);
  }
}

async function loadHistory() {
  currentView = "history";
  setActiveTab("history");
  $("#section-eyebrow").textContent = "RECENT SEARCHES";
  $("#section-title").textContent = "Qidiruv tarixi";
  countEl.textContent = "";
  setNotice("Tarix yuklanmoqda...");
  resultsEl.innerHTML = "";
  try {
    const data = await api("/api/history");
    const items = data.items || [];
    resultsEl.innerHTML = items.length ? items.map((item) => `
      <button class="track history-item" data-query="${escapeHtml(item.query)}" style="width:100%;text-align:left;color:inherit;cursor:pointer">
        <span class="cover" style="display:grid;place-items:center;font-size:25px">⌕</span>
        <span class="track-info"><span class="track-title">${escapeHtml(item.query)}</span>
        <span class="track-artist">${new Date(item.created_at).toLocaleString("uz-UZ")}</span></span>
      </button>`).join("") : '<div class="empty">Qidiruv tarixi hozircha bo‘sh.</div>';
    setNotice("Oxirgi qidiruvlaringiz.");
  } catch (error) {
    setNotice(error.message, true);
  }
}

function setActiveTab(view) {
  tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.view === view));
}

$("#search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const query = $("#search-input").value.trim();
  if (query) search(query);
});

tabs.forEach((tab) => tab.addEventListener("click", () => {
  if (tab.dataset.view === "favorites") loadFavorites();
  else if (tab.dataset.view === "history") loadHistory();
  else {
    currentView = "search";
    setActiveTab("search");
    $("#section-eyebrow").textContent = "DISCOVER";
    $("#section-title").textContent = "Natijalar";
    setNotice("Qo‘shiq nomi yoki ijrochini qidiring.");
    resultsEl.innerHTML = "";
  }
}));

resultsEl.addEventListener("click", async (event) => {
  const saveButton = event.target.closest("[data-save]");
  const removeButton = event.target.closest("[data-remove]");
  const historyButton = event.target.closest("[data-query]");

  if (saveButton) {
    const track = currentTracks.find((item) => String(item.trackId) === saveButton.dataset.save);
    if (!track) return;
    try {
      await api("/api/favorites", { method: "POST", body: JSON.stringify({ track }) });
      saveButton.textContent = "✓ Saqlandi";
      saveButton.disabled = true;
    } catch (error) {
      setNotice(error.message, true);
    }
  }

  if (removeButton) {
    try {
      await api(`/api/favorites/${removeButton.dataset.remove}`, { method: "DELETE" });
      await loadFavorites();
    } catch (error) {
      setNotice(error.message, true);
    }
  }

  if (historyButton) {
    $("#search-input").value = historyButton.dataset.query;
    search(historyButton.dataset.query);
  }
});

if (!initData) {
  setNotice("Bu sahifa Telegram Mini App sifatida ochilishi kerak. Telegram bot ichidagi «Kutubxonam» tugmasidan foydalaning.", true);
} else {
  setNotice("Xush kelibsiz! Musiqa qidiring yoki kutubxonangizni oching.");
}