const SOUL_API_BASE_RU = "https://dtrg.ru/dess-api-web-site";
const SOUL_WIDTH = 20;
const SOUL_HEIGHT = 20;
const POLL_INTERVAL_MS = 250;

const SOUL_TEMPLATE = Object.freeze([
  "...#####....#####...",
  "..#######..#######..",
  ".###RRR######RRR###.",
  "###RRRRR####RRRRR###",
  "##RRRRRRR##RRRRRRR##",
  "##RRRRRRR##RRRRRRR##",
  "##RRRRRRRRRRRRRRRR##",
  "##RRRRRRRRRRRRRRRR##",
  "##RRRRRRRRRRRRRRRR##",
  "##RRRRRRRRRRRRRRRR##",
  "##RRRRRRRRRRRRRRRR##",
  "##RRRRRRRRRRRRRRRR##",
  ".###RRRRRRRRRRRR###.",
  "..##RRRRRRRRRRRR##..",
  "...###RRRRRRRR###...",
  "....##RRRRRRRR##....",
  ".....###RRRR###.....",
  "......##RRRR##......",
  ".......######.......",
  "........####........",
]);

const BRUSH_COLORS = Object.freeze([
  "#ff0000", "#ff7a00", "#ffd000", "#fff200",
  "#a8ff00", "#00ff4c", "#00ffd5", "#00a2ff",
  "#004cff", "#7a00ff", "#d000ff", "#ff00a8",
  "#ff5f87", "#ffffff", "#b8b8b8", "#5a5a5a",
  "#000000", "#7a2f00", "#c46a2b", "#ffd1a8",
  "#8b0000", "#ff8c8c", "#008b45", "#8cffb6",
  "#003f5c", "#2f8cff", "#3b1f6f", "#b08cff",
  "#2b2b2b", "#6bfffb", "#fffb6b", "#ff6bde",
]);

const state = {
  pixels: new Map(),
  mode: "wait",
  closed: false,
  waiting: true,
  waitUntil: "2026-08-13T21:00:00Z",
  polling: null,
  stateRequestRunning: false,
  pendingStateRequest: false,
  drawing: false,
  adminToken: "",
  brushColor: "#ff0000",
  cooldownUntil: 0,
  cooldownTimer: null,
};

const screen = document.querySelector(".soul-screen");
const editor = document.querySelector("#soul-editor");
const palette = document.querySelector("#soul-palette");
const offButton = document.querySelector("#soul-off");
const cooldownLine = document.querySelector("#soul-cooldown");
const resultLine = document.querySelector("#soul-result");
const waitLine = document.querySelector("#soul-wait");
const waitCountdown = document.querySelector("#soul-wait-countdown");
const statusLine = document.querySelector("#soul-status");

function apiFetch(path, options) {
  return fetch(SOUL_API_BASE_RU + path, {
    ...options,
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
}

function cellKey(x, y) {
  return `${x},${y}`;
}

function templateKind(x, y) {
  return SOUL_TEMPLATE[y][x];
}

function normalizeColor(value) {
  const color = String(value || "").trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(color) ? color : "#ff0000";
}

function setStatus(message) {
  statusLine.textContent = message;
}

function cooldownSecondsLeft() {
  return Math.max(0, Math.ceil((state.cooldownUntil - Date.now()) / 1000));
}

function renderCooldown() {
  const seconds = cooldownSecondsLeft();
  if (seconds > 0) {
    cooldownLine.hidden = false;
    cooldownLine.textContent = String(seconds);
  } else if (state.cooldownTimer) {
    clearInterval(state.cooldownTimer);
    state.cooldownTimer = null;
    cooldownLine.hidden = true;
    cooldownLine.textContent = "";
  }
}

function startCooldown(seconds) {
  const duration = Math.max(0, Number(seconds) || 0);
  if (duration <= 0) return;
  state.cooldownUntil = Date.now() + duration * 1000;
  renderCooldown();
  if (!state.cooldownTimer) {
    state.cooldownTimer = setInterval(renderCooldown, 1000);
  }
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function waitCountdownText() {
  const target = new Date(state.waitUntil).getTime();
  const diff = Math.max(0, target - Date.now());
  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

function renderWaitCountdown() {
  if (!waitCountdown) return;
  const text = waitCountdownText();
  waitCountdown.textContent = text;
  if (waitLine) waitLine.title = text;
}

function readAdminToken() {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const token = hash.get("admin") || hash.get("soul_admin") || "";
  if (token) {
    window.localStorage.setItem("dess1225:soul-admin", token);
    history.replaceState(null, "", window.location.pathname + window.location.search);
    return token;
  }
  return window.localStorage.getItem("dess1225:soul-admin") || "";
}

function renderEditor() {
  if (state.mode !== "on") {
    editor.replaceChildren();
    return;
  }

  const cells = [];
  for (let y = 0; y < SOUL_HEIGHT; y += 1) {
    for (let x = 0; x < SOUL_WIDTH; x += 1) {
      const kind = templateKind(x, y);
      const button = document.createElement("button");
      button.className = "soul-cell";
      button.type = "button";
      button.dataset.x = String(x);
      button.dataset.y = String(y);
      button.dataset.kind = kind === "R" ? "red" : kind === "#" ? "black" : "empty";
      button.disabled = kind !== "R" || state.closed || state.waiting;
      if (kind === "R") {
        button.style.backgroundColor = state.pixels.get(cellKey(x, y)) || "#ff0000";
      } else {
        button.setAttribute("aria-hidden", "true");
        button.tabIndex = -1;
      }
      cells.push(button);
    }
  }
  editor.replaceChildren(...cells);
}

function renderPalette() {
  if (state.mode !== "on") {
    palette.replaceChildren();
    return;
  }

  palette.replaceChildren(
    ...BRUSH_COLORS.map((color) => {
      const button = document.createElement("button");
      button.className = "soul-swatch";
      button.type = "button";
      button.style.setProperty("--swatch", color);
      button.dataset.color = color;
      button.setAttribute("aria-pressed", color === state.brushColor ? "true" : "false");
      button.addEventListener("click", () => {
        state.brushColor = color;
        renderPalette();
      });
      return button;
    }),
  );
}

function renderMode() {
  screen.dataset.mode = state.mode;
  screen.dataset.closed = state.closed ? "true" : "false";
  editor.hidden = state.mode !== "on";
  palette.hidden = state.mode !== "on";
  resultLine.hidden = !state.closed;
  waitLine.hidden = !state.waiting;
  offButton.disabled = state.closed;
  renderWaitCountdown();
}

function render() {
  renderEditor();
  renderPalette();
  renderMode();
}

function applyServerState(data) {
  const mode = String(data.mode || (data.closed ? "off" : "on")).toLowerCase();
  state.mode = ["on", "off", "wait"].includes(mode) ? mode : "on";
  state.closed = Boolean(data.closed);
  state.waiting = Boolean(data.waiting) || state.mode === "wait";
  state.waitUntil = data.waitUntil || "2026-08-13T21:00:00Z";
  state.pixels = new Map();
  for (const pixel of data.pixels || []) {
    const x = Number(pixel.x);
    const y = Number(pixel.y);
    const color = normalizeColor(pixel.color);
    if (Number.isInteger(x) && Number.isInteger(y) && templateKind(x, y) === "R") {
      state.pixels.set(cellKey(x, y), color);
    }
  }
  render();
}

async function loadState({ quiet = false, force = false } = {}) {
  if (state.stateRequestRunning) {
    state.pendingStateRequest = true;
    return;
  }
  if (document.hidden && !force) return;

  state.stateRequestRunning = true;
  try {
    const response = await apiFetch("/api/soul/state", {
      headers: { accept: "application/json" },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    applyServerState(data);
  } catch (_error) {
    if (!quiet) setStatus("");
  } finally {
    state.stateRequestRunning = false;
    if (state.pendingStateRequest) {
      state.pendingStateRequest = false;
      loadState({ quiet: true, force });
    }
  }
}

function updateOneCell(x, y, color) {
  state.pixels.set(cellKey(x, y), color);
  const cell = editor.querySelector(`[data-x="${x}"][data-y="${y}"]`);
  if (cell) cell.style.backgroundColor = color;
}

async function paintPixel(x, y) {
  if (state.mode !== "on" || state.closed || state.waiting || templateKind(x, y) !== "R") return;
  if (cooldownSecondsLeft() > 0) {
    renderCooldown();
    return;
  }

  const color = normalizeColor(state.brushColor);
  updateOneCell(x, y, color);
  try {
    const response = await apiFetch("/api/soul/pixel", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ x, y, color }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) {
      if (response.status === 429) {
        startCooldown(Number(data.retryAfterSeconds) || Number(response.headers.get("retry-after")) || 30);
      }
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    startCooldown(Number(data.cooldownSeconds) || 30);
    loadState({ quiet: true, force: true });
  } catch (_error) {
    setStatus("");
    await loadState({ quiet: true });
  }
}

function pixelFromEvent(event) {
  const target = event.target.closest(".soul-cell");
  if (!target || target.dataset.kind !== "red") return null;
  return {
    x: Number(target.dataset.x),
    y: Number(target.dataset.y),
  };
}

async function turnOffArg() {
  if (!state.adminToken || state.closed) return;
  offButton.disabled = true;
  setStatus("");
  try {
    const response = await apiFetch("/api/soul/admin/off", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-soul-admin-token": state.adminToken,
      },
      body: JSON.stringify({ closed: true }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    applyServerState(data);
    setStatus("");
  } catch (_error) {
    setStatus("");
  } finally {
    offButton.disabled = state.closed;
  }
}

function startPolling() {
  if (state.polling) return;
  state.polling = setInterval(() => loadState({ quiet: true }), POLL_INTERVAL_MS);
}

editor.addEventListener("pointerdown", (event) => {
  const pixel = pixelFromEvent(event);
  if (!pixel) return;
  event.preventDefault();
  state.drawing = true;
  paintPixel(pixel.x, pixel.y);
});

editor.addEventListener("pointerover", (event) => {
  if (!state.drawing) return;
  const pixel = pixelFromEvent(event);
  if (pixel) paintPixel(pixel.x, pixel.y);
});

window.addEventListener("pointerup", () => {
  state.drawing = false;
});

offButton.addEventListener("click", turnOffArg);

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) loadState({ quiet: true, force: true });
});

window.addEventListener("focus", () => loadState({ quiet: true, force: true }));
window.addEventListener("pageshow", () => loadState({ quiet: true, force: true }));
window.addEventListener("online", () => loadState({ quiet: true, force: true }));

state.adminToken = readAdminToken();
offButton.hidden = !state.adminToken;
render();
setInterval(renderWaitCountdown, 1000);
loadState({ force: true });
startPolling();
