/**
 * ManPac — Fase 1: Vista previa del laberinto clásico e interacción UI base.
 * Basado en matriz de tiles 19x21 (1 = muro, 0 = punto, 2 = vacío, 3 = píldora de poder).
 */

(() => {
const canvas = document.getElementById("manpac-canvas");
const ctx = canvas.getContext("2d");
const controlFeedback = document.getElementById("control-feedback");
const readyOverlay = document.getElementById("maze-status");
const startBtn = document.getElementById("btn-start");
const pauseBtn = document.getElementById("btn-pause");
const dpadButtons = document.querySelectorAll(".dpad-btn[data-dir]");
const leaderboardList = document.getElementById("leaderboard-preview");
const leaderboardStatus = document.getElementById("leaderboard-status");
const highScoreEl = document.getElementById("hud-highscore");

const TILE_SIZE = 20;

// Mapa clásico de 19 columnas x 21 filas
const MAZE_MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 3, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 3, 1],
  [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1],
  [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 0, 1, 1, 1, 2, 1, 2, 1, 1, 1, 0, 1, 1, 1, 1],
  [2, 2, 2, 1, 0, 1, 2, 2, 2, 2, 2, 2, 2, 1, 0, 1, 2, 2, 2],
  [1, 1, 1, 1, 0, 1, 2, 1, 1, 2, 1, 1, 2, 1, 0, 1, 1, 1, 1],
  [2, 2, 2, 2, 0, 2, 2, 1, 2, 2, 2, 1, 2, 2, 0, 2, 2, 2, 2],
  [1, 1, 1, 1, 0, 1, 2, 1, 1, 1, 1, 1, 2, 1, 0, 1, 1, 1, 1],
  [2, 2, 2, 1, 0, 1, 2, 2, 2, 2, 2, 2, 2, 1, 0, 1, 2, 2, 2],
  [1, 1, 1, 1, 0, 1, 2, 1, 1, 1, 1, 1, 2, 1, 0, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1],
  [1, 3, 0, 1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 1, 0, 3, 1],
  [1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
  [1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  [1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
];

const PREVIEW_GHOSTS = [
  { col: 9, row: 8, color: "#ef4444" },
  { col: 8, row: 10, color: "#f472b6" },
  { col: 9, row: 10, color: "#22d3ee" },
  { col: 10, row: 10, color: "#fb923c" }
];

const PREVIEW_MANPAC = {
  col: 9,
  row: 16,
  angle: 0
};

let previewStarted = false;

/**
 * Dibuja un muro estilo retro arcade con borde azul neón.
 */
function drawWallTile(col, row) {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;

  ctx.fillStyle = "#0b1a4a";
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

  ctx.strokeStyle = "#2563eb";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
}

/**
 * Dibuja a ManPac con boca animada según la dirección seleccionada.
 */
function drawManPac(timestamp) {
  const cx = PREVIEW_MANPAC.col * TILE_SIZE + TILE_SIZE / 2;
  const cy = PREVIEW_MANPAC.row * TILE_SIZE + TILE_SIZE / 2;
  const radius = TILE_SIZE * 0.45;
  const mouthPulse = Math.abs(Math.sin(timestamp / 140)) * 0.45;

  ctx.fillStyle = "#ffd60a";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(
    cx,
    cy,
    radius,
    PREVIEW_MANPAC.angle + mouthPulse,
    PREVIEW_MANPAC.angle + Math.PI * 2 - mouthPulse
  );
  ctx.closePath();
  ctx.fill();
}

/**
 * Dibuja un fantasma retro con ojos orientados.
 */
function drawGhost({ col, row, color }) {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  const cx = x + TILE_SIZE / 2;
  const cy = y + TILE_SIZE / 2;
  const r = TILE_SIZE * 0.44;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy - 1, r, Math.PI, 0, false);
  ctx.lineTo(cx + r, y + TILE_SIZE - 2);
  ctx.lineTo(cx + r * 0.35, y + TILE_SIZE - 5);
  ctx.lineTo(cx, y + TILE_SIZE - 2);
  ctx.lineTo(cx - r * 0.35, y + TILE_SIZE - 5);
  ctx.lineTo(cx - r, y + TILE_SIZE - 2);
  ctx.closePath();
  ctx.fill();

  // Ojos clásicos
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx - 3.5, cy - 2, 2.5, 0, Math.PI * 2);
  ctx.arc(cx + 3.5, cy - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1d4ed8";
  ctx.beginPath();
  ctx.arc(cx - 3, cy - 2, 1.2, 0, Math.PI * 2);
  ctx.arc(cx + 4, cy - 2, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Renderiza el tablero completo de vista previa.
 */
function renderPreview(timestamp = 0) {
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const pulsePower = Math.floor(timestamp / 240) % 2 === 0;

  for (let row = 0; row < MAZE_MAP.length; row += 1) {
    for (let col = 0; col < MAZE_MAP[row].length; col += 1) {
      const tile = MAZE_MAP[row][col];
      const cx = col * TILE_SIZE + TILE_SIZE / 2;
      const cy = row * TILE_SIZE + TILE_SIZE / 2;

      if (tile === 1) {
        drawWallTile(col, row);
      } else if (tile === 0) {
        ctx.fillStyle = "#ffb8ae";
        ctx.beginPath();
        ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 3 && pulsePower) {
        ctx.fillStyle = "#ffb8ae";
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawManPac(timestamp);
  PREVIEW_GHOSTS.forEach(drawGhost);

  requestAnimationFrame(renderPreview);
}

/**
 * Actualiza orientación visual de ManPac en la maqueta al probar controles.
 */
function handleDirectionPreview(direction) {
  const dirConfig = {
    right: { angle: 0, label: "Derecha" },
    down: { angle: Math.PI / 2, label: "Abajo" },
    left: { angle: Math.PI, label: "Izquierda" },
    up: { angle: Math.PI * 1.5, label: "Arriba" }
  };

  const selected = dirConfig[direction];
  if (!selected) return;

  PREVIEW_MANPAC.angle = selected.angle;
  controlFeedback.textContent = `Dirección probada: ${selected.label} (motor de movimiento en Fase 3).`;

  dpadButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.dir === direction);
  });
}

dpadButtons.forEach((btn) => {
  btn.addEventListener("click", () => handleDirectionPreview(btn.dataset.dir));
});

window.addEventListener("keydown", (event) => {
  const keyMap = {
    ArrowUp: "up",
    w: "up",
    W: "up",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right"
  };

  const dir = keyMap[event.key];
  if (dir) {
    event.preventDefault();
    handleDirectionPreview(dir);
  }
});

startBtn.addEventListener("click", () => {
  previewStarted = !previewStarted;
  readyOverlay.querySelector(".ready-text").textContent = "¡LISTO!";
  readyOverlay.style.display = previewStarted ? "none" : "flex";
  startBtn.textContent = previewStarted ? "Reiniciar" : "Iniciar";
});

pauseBtn.addEventListener("click", () => {
  readyOverlay.style.display = "flex";
  readyOverlay.querySelector(".ready-text").textContent = "PAUSA";
});

/**
 * Carga el Top Arcade desde la API REST (cuando se sirve vía HTTP).
 */
async function loadLeaderboard() {
  if (!leaderboardList || !leaderboardStatus) return;

  if (window.location.protocol === "file:") {
    leaderboardStatus.textContent = "Modo local sin servidor (ejecuta 'dotnet run' para API en vivo).";
    return;
  }

  try {
    const response = await fetch("/api/leaderboard");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const entries = await response.json();
    if (!Array.isArray(entries) || entries.length === 0) {
      leaderboardStatus.textContent = "Sin puntajes registrados aún.";
      return;
    }

    leaderboardList.replaceChildren();
    entries.slice(0, 5).forEach((entry, index) => {
      const item = document.createElement("li");
      const nameSpan = document.createElement("span");
      const scoreStrong = document.createElement("strong");

      nameSpan.textContent = `${index + 1}. ${entry.player}`;
      scoreStrong.textContent = Number(entry.score).toLocaleString("es-MX");

      item.append(nameSpan, scoreStrong);
      leaderboardList.appendChild(item);
    });

    if (highScoreEl) {
      highScoreEl.textContent = String(entries[0].score).padStart(4, "0");
    }
    leaderboardStatus.textContent = "Conectado a /api/leaderboard.";
  } catch {
    leaderboardStatus.textContent = "No se pudo conectar con la API de récords.";
  }
}

loadLeaderboard();
requestAnimationFrame(renderPreview);
})();
