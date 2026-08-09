const API_BASE = window.DOJO_API_BASE || 'https://api-for-dess1225.onrender.com';
const API_BASE_RU = 'https://dtrg.ru/dess-api-web-site';

async function apiFetch(path, options) {
  try {
    const res = await fetch(API_BASE_RU + path, { ...options, signal: AbortSignal.timeout(7000) });
    return res;
  } catch (_) {
    return fetch(API_BASE + path, options);
  }
}

const cp = (...points) => String.fromCodePoint(...points);

const BOSS_CATALOG = Object.freeze([
  { id: "a9f3c1d2e4b5", chapter: 1, displayName: "Король", encounter: 40, partyMode: "TRIO", sticker: cp(0x1f451) },
  { id: "b4d7e2f9c8a1", chapter: 1, displayName: "Клоун", encounter: 25, partyMode: "TRIO", sticker: cp(0x1f921) },
  { id: "c3e8a7b2d1f4", chapter: 2, displayName: "Mail", encounter: 61, partyMode: "TRIO", sticker: cp(0x1f4e7) },
  { id: "d2b6f1c8e3a9", chapter: 2, displayName: "Mail grave", encounter: 61, partyMode: "SOLO_KRIS", sticker: cp(0x2744) },
  { id: "e7a4c2b9d3f6", chapter: 2, displayName: "Королева", encounter: 59, partyMode: "TRIO", sticker: cp(0x1f4bb) },
  { id: "f1b2c3d4e5a6", chapter: 3, displayName: "Мантия", room: "room_shadowmantle", partyMode: "TRIO", sticker: cp(0x1f525) },
  { id: "g6c5b4a3d2e1", chapter: 3, displayName: "Рыцарь", encounter: 115, partyMode: "TRIO", sticker: cp(0x1f6e1, 0xfe0f) },
  { id: "h2e3d4c5b6a7", chapter: 3, displayName: "ТВ", encounter: 121, partyMode: "TRIO", sticker: cp(0x1f4fa) },
  { id: "i9f8e7d6c5b4", chapter: 4, displayName: "Титан", encounter: 175, partyMode: "TRIO", sticker: cp(0x2600, 0xfe0f) },
  { id: "j3a2b1c4d5e6", chapter: 4, displayName: "Черепаха", encounter: 176, partyMode: "SOLO_SUSIE", sticker: cp(0x1f422) },
  { id: "k4b3c2d1e6f5", chapter: 5, displayName: "Кошка", encounter: 224, partyMode: "TRIO", sticker: cp(0x1f431) },
  { id: "l5c6d7e8a9b0", chapter: 5, displayName: "Цветок", encounter: 225, partyMode: "TRIO", sticker: cp(0x1f33b) },
]);

const state = {
  selected: [],
  results: new Map(),
};

const screen = document.querySelector(".dojo-screen");
const music = document.querySelector("#dojo-music");
if (music) {
  music.volume = 0.3;
}
const spriteButton = document.querySelector(".dojo-sprite-button");
const votePanel = document.querySelector(".dojo-vote");
const progressList = document.querySelector("#dojo-progress");
const bossList = document.querySelector("#dojo-bosses");
const selectedList = document.querySelector("#dojo-selected");
const undoButton = document.querySelector("#dojo-undo");
const clearButton = document.querySelector("#dojo-clear");
const submitButton = document.querySelector("#dojo-submit");
const statusLine = document.querySelector("#dojo-status");

function bossById(id) {
  return BOSS_CATALOG.find((boss) => boss.id === id);
}

function resultFor(id) {
  return state.results.get(id) || { points: 0, scorePercent: 0 };
}

let _charWidth = 0;
function getCharWidth() {
  if (_charWidth > 0) return _charWidth;
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const style = getComputedStyle(document.body);
    const fontSize = style.fontSize || "15px";
    const fontFamily = style.fontFamily || "monospace";
    ctx.font = `${fontSize} ${fontFamily}`;
    _charWidth = ctx.measureText("▓").width || 9;
  } catch (_) {
    _charWidth = 9;
  }
  return _charWidth;
}

function updateBarText(barEl) {
  const percent = Number(barEl.dataset.percent) || 0;
  const charW = getCharWidth();
  const width = barEl.offsetWidth;
  if (width < 4) return;
  const total = Math.max(4, Math.floor(width / charW));
  const filled = Math.round((percent / 100) * total);
  barEl.textContent = "▓".repeat(filled) + "░".repeat(total - filled);
}

function updateAllBars() {
  progressList.querySelectorAll(".dojo-bar").forEach(updateBarText);
}

const _barResizeObserver = new ResizeObserver(() => updateAllBars());
_barResizeObserver.observe(progressList);

function renderProgress() {
  const orderIndex = new Map(BOSS_CATALOG.map((boss, idx) => [boss.id, idx]));
  const sorted = [...BOSS_CATALOG].sort((a, b) => {
    const byPoints = resultFor(b.id).points - resultFor(a.id).points;
    if (byPoints !== 0) return byPoints;
    return (orderIndex.get(a.id) || 0) - (orderIndex.get(b.id) || 0);
  });
  const maxPoints = Math.max(1, ...sorted.map((boss) => resultFor(boss.id).points));

  progressList.replaceChildren(
    ...sorted.map((boss) => {
      const result = resultFor(boss.id);
      const percent = Math.round((result.points / maxPoints) * 100);
      const row = document.createElement("div");
      row.className = "dojo-progress-row";
      row.innerHTML = `
        <span class="dojo-sticker" aria-hidden="true"></span>
        <span class="dojo-progress-name"></span>
        <span class="dojo-bar" aria-hidden="true" data-percent="${percent}" aria-label="${percent}%"></span>
        <span class="dojo-progress-score"></span>
      `;
      row.querySelector(".dojo-sticker").textContent = boss.sticker;
      row.querySelector(".dojo-progress-name").textContent = boss.displayName;
      row.querySelector(".dojo-progress-score").textContent = String(result.points);
      return row;
    }),
  );
  requestAnimationFrame(() => requestAnimationFrame(updateAllBars));
}

function renderSelected() {
  if (state.selected.length === 0) {
    selectedList.replaceChildren();
    return;
  }

  selectedList.replaceChildren(
    ...state.selected.map((id) => {
      const boss = bossById(id);
      const item = document.createElement("li");
      item.textContent = `${boss.sticker} ${boss.displayName}`;
      return item;
    }),
  );
}

function renderBosses() {
  const selectedSet = new Set(state.selected);
  bossList.replaceChildren(
    ...BOSS_CATALOG.map((boss) => {
      const button = document.createElement("button");
      button.className = "dojo-boss";
      button.type = "button";
      button.disabled = selectedSet.has(boss.id);
      button.dataset.bossId = boss.id;
      const rank = state.selected.indexOf(boss.id);
      button.innerHTML = `
        <span class="dojo-sticker" aria-hidden="true"></span>
        <span class="dojo-boss-name"></span>
      `;
      button.querySelector(".dojo-sticker").textContent = rank === -1 ? boss.sticker : String(rank + 1);
      button.querySelector(".dojo-boss-name").textContent = boss.displayName;
      button.addEventListener("click", () => {
        if (!state.selected.includes(boss.id)) {
          state.selected.push(boss.id);
          render();
        }
      });
      return button;
    }),
  );
}

function render() {
  renderProgress();
  renderSelected();
  renderBosses();
  if (undoButton) undoButton.disabled = state.selected.length === 0;
  if (clearButton) clearButton.disabled = state.selected.length === 0;
  if (submitButton) submitButton.hidden = state.selected.length !== BOSS_CATALOG.length;
}

function setStatus(message) {
  statusLine.textContent = message;
}

async function loadResults() {
  try {
    const response = await apiFetch(`/api/dojo/results`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    state.results = new Map(
      (data.bosses || []).map((boss) => {
        const firstPlace = Number(boss.firstPlace) || 0;
        return [
          boss.id,
          {
            points: firstPlace,
            scorePercent: Number(boss.scorePercent) || 0,
          },
        ];
      }),
    );
  } catch (_error) {
    state.results = new Map();
  }
  renderProgress();
}

async function enterDojo() {
  var played = false;
  if (music) {
    try {
      await music.play();
      played = true;
    } catch (_error) {
      setStatus("Браузер не дал включить звук. Нажмите на dojo ещё раз, чтобы включить звук.");
    }
  }
  screen.dataset.state = "vote";
  votePanel.hidden = false;
  if (played) setStatus("");
  await loadResults();
  startPolling();
}

let _pollInterval = null;
const POLL_INTERVAL_MS = 30_000;

function startPolling() {
  if (_pollInterval) return;
  _pollInterval = setInterval(loadResults, POLL_INTERVAL_MS);
}

function stopPolling() {
  if (_pollInterval) {
    clearInterval(_pollInterval);
    _pollInterval = null;
  }
}

async function submitVote() {
  if (state.selected.length !== BOSS_CATALOG.length) {
    return;
  }

  submitButton.disabled = true;
  setStatus("Отправка...");

  const body = JSON.stringify({
    ranking: state.selected,
    page: window.location.href,
    commit: window.localStorage.getItem("dess1225:site-commit") || "",
    language: navigator.language || "",
  });

  let response;
  try {
    response = await apiFetch(`/api/dojo/vote`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    });
  } catch (_) {
    setStatus("Сервер просыпается, подождите...");
    await new Promise((r) => setTimeout(r, 12000));
    setStatus("Отправка...");
    try {
      response = await apiFetch(`/api/dojo/vote`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
      });
    } catch (retryError) {
      setStatus(retryError.message || "Не удалось отправить голос.");
      submitButton.disabled = false;
      return;
    }
  }

  try {
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    const savedId = data && data.id ? String(data.id) : null;
    state.selected = [];
    render();
    await loadResults();
    stopPolling();
    votePanel.hidden = true;
    screen.dataset.state = "gate";
    setStatus(savedId ? `Голос сохранён (id ${savedId}).` : "Голос сохранён.");
  } catch (error) {
    setStatus(error.message || "Не удалось отправить голос.");
  } finally {
    submitButton.disabled = false;
  }
}

if (undoButton) {
  undoButton.addEventListener("click", () => {
    state.selected.pop();
    render();
  });
}

if (clearButton) {
  clearButton.addEventListener("click", () => {
    state.selected = [];
    render();
  });
}

if (submitButton) {
  submitButton.addEventListener("click", submitVote);
}

if (spriteButton) {
  spriteButton.addEventListener("click", enterDojo);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopPolling();
  } else if (screen.dataset.state === "vote") {
    loadResults();
    startPolling();
  }
});

render();
