/**
 * ManPac — Fase 5: Motor arcade completo con ajustes de velocidad, dificultad,
 * retos extra (Linterna, 1 Vida, Sin Píldoras), multiplicadores altos y memes MP3.
 */

(() => {
  const canvas = document.getElementById("manpac-canvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("hud-score");
  const highScoreEl = document.getElementById("hud-highscore");
  const levelEl = document.getElementById("hud-level");
  const multEl = document.getElementById("hud-multiplier");
  const livesEl = document.getElementById("hud-lives");
  const readyOverlay = document.getElementById("maze-status");
  const readyText = readyOverlay.querySelector(".ready-text");
  const controlFeedback = document.getElementById("control-feedback");
  const memeBanner = document.getElementById("meme-banner");

  const startBtn = document.getElementById("btn-start");
  const soundBtn = document.getElementById("btn-sound");
  const pauseBtn = document.getElementById("btn-pause");
  const dpadButtons = document.querySelectorAll(".dpad-btn[data-dir]");
  const audio = window.ManPacAudio || null;

  const speedSelect = document.getElementById("setting-speed");
  const difficultySelect = document.getElementById("setting-difficulty");
  const challengeSelect = document.getElementById("setting-challenge");
  const settingsMultBadge = document.getElementById("settings-mult-badge");

  const leaderboardList = document.getElementById("leaderboard-preview");
  const leaderboardStatus = document.getElementById("leaderboard-status");

  const modal = document.getElementById("game-over-modal");
  const modalTitle = document.getElementById("modal-title");
  const finalScoreEl = document.getElementById("final-score");
  const scoreForm = document.getElementById("score-form");
  const aliasInput = document.getElementById("player-alias");
  const saveScoreBtn = document.getElementById("btn-save-score");
  const playAgainBtn = document.getElementById("btn-play-again");
  const scoreFeedback = document.getElementById("score-feedback");

  const TILE_SIZE = 20;
  const COLS = 19;
  const ROWS = 21;
  const TUNNEL_ROW = 10;
  const BASE_STEP_MS = 1000 / 60;
  const LOCAL_HIGH_KEY = "manpac_local_highscore";
  const SETTINGS_KEY = "manpac_settings_v1";

  const SPEED_MODES = {
    chill: { mult: 0.75, stepFactor: 0.75 },
    normal: { mult: 1.25, stepFactor: 1.0 },
    turbo: { mult: 2.0, stepFactor: 1.38 },
    chaos: { mult: 2.75, stepFactor: 1.78 }
  };

  const DIFFICULTY_MODES = {
    easy: { mult: 0.85, delayFactor: 1.75, powerBase: 520, mistakeRate: 0.35 },
    classic: { mult: 1.35, delayFactor: 1.0, powerBase: 420, mistakeRate: 0.08 },
    nightmare: { mult: 2.25, delayFactor: 0.35, powerBase: 260, mistakeRate: 0.0 }
  };

  const CHALLENGE_MODES = {
    standard: { mult: 1.0, lives: 3, flashlight: false, noPower: false },
    flashlight: { mult: 1.75, lives: 3, flashlight: true, noPower: false },
    oneLife: { mult: 2.0, lives: 1, flashlight: false, noPower: false },
    noPower: { mult: 2.25, lives: 3, flashlight: false, noPower: true }
  };

  const settings = loadSettings();

  // 1 = muro, 0 = punto (+10), 2 = vacío, 3 = píldora de poder (+50)
  const BASE_MAP = [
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

  const DIRS = {
    up: { dx: 0, dy: -1, angle: Math.PI * 1.5, opposite: "down" },
    down: { dx: 0, dy: 1, angle: Math.PI / 2, opposite: "up" },
    left: { dx: -1, dy: 0, angle: Math.PI, opposite: "right" },
    right: { dx: 1, dy: 0, angle: 0, opposite: "left" }
  };

  const DIR_NAMES = Object.keys(DIRS);

  const GHOST_DEFS = [
    { name: "blinky", col: 9, row: 8, dir: "left", color: "#ef4444", delay: 0, scatter: { col: 17, row: 1 } },
    { name: "pinky", col: 9, row: 10, dir: "up", color: "#f472b6", delay: 45, scatter: { col: 1, row: 1 } },
    { name: "inky", col: 8, row: 10, dir: "right", color: "#22d3ee", delay: 140, scatter: { col: 17, row: 19 } },
    { name: "clyde", col: 10, row: 10, dir: "left", color: "#fb923c", delay: 240, scatter: { col: 1, row: 19 } }
  ];

  let map = [];
  let dotsRemaining = 0;
  let score = 0;
  let highScore = Number(localStorage.getItem(LOCAL_HIGH_KEY) || 0);
  let level = 1;
  let lives = 3;
  let powerTimer = 0;
  let ghostCombo = 0;
  let state = "ready"; // ready | playing | paused | levelClear | lifeLost | gameover
  let stateTimer = 0;
  let floatingTexts = [];
  let pacman = {};
  let ghosts = [];

  let lastFrameTime = 0;
  let accumulator = 0;
  let touchOrigin = null;

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
      return {
        speed: SPEED_MODES[saved.speed] ? saved.speed : "normal",
        difficulty: DIFFICULTY_MODES[saved.difficulty] ? saved.difficulty : "classic",
        challenge: CHALLENGE_MODES[saved.challenge] ? saved.challenge : "standard"
      };
    } catch {
      return { speed: "normal", difficulty: "classic", challenge: "standard" };
    }
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  function getTotalMultiplier() {
    const s = SPEED_MODES[settings.speed].mult;
    const d = DIFFICULTY_MODES[settings.difficulty].mult;
    const c = CHALLENGE_MODES[settings.challenge].mult;
    return Number((s * d * c).toFixed(2));
  }

  function getStepMs() {
    return BASE_STEP_MS / SPEED_MODES[settings.speed].stepFactor;
  }

  function awardPoints(basePoints) {
    const gained = Math.max(1, Math.round(basePoints * getTotalMultiplier()));
    score += gained;
    return gained;
  }

  function showMemeBanner(label) {
    if (memeBanner && label) {
      memeBanner.textContent = `Meme sonando: ${label}`;
    }
  }

  function syncSettingsUI() {
    if (speedSelect) speedSelect.value = settings.speed;
    if (difficultySelect) difficultySelect.value = settings.difficulty;
    if (challengeSelect) challengeSelect.value = settings.challenge;

    const multText = `×${getTotalMultiplier().toFixed(2)}`;
    if (multEl) multEl.textContent = multText;
    if (settingsMultBadge) settingsMultBadge.textContent = `${multText} pts`;
  }

  function prepareReadyState() {
    modal.hidden = true;
    scoreFeedback.textContent = "";
    saveScoreBtn.disabled = false;
    score = 0;
    level = 1;
    lives = CHALLENGE_MODES[settings.challenge].lives;
    powerTimer = 0;
    ghostCombo = 0;
    floatingTexts = [];
    cloneMap();
    resetEntities();
    updateHud();
    syncSettingsUI();
    state = "ready";
    showOverlay("¡LISTO!");
    startBtn.textContent = "Iniciar";
  }

  function cloneMap() {
    dotsRemaining = 0;
    map = BASE_MAP.map((row) =>
      row.map((cell) => {
        if (cell === 0 || cell === 3) dotsRemaining += 1;
        return cell;
      })
    );
  }

  function resetEntities() {
    const diffCfg = DIFFICULTY_MODES[settings.difficulty];
    pacman = {
      x: 9 * TILE_SIZE,
      y: 16 * TILE_SIZE,
      dir: "left",
      nextDir: "left",
      speed: 2,
      moving: false
    };

    ghosts = GHOST_DEFS.map((def) => ({
      name: def.name,
      x: def.col * TILE_SIZE,
      y: def.row * TILE_SIZE,
      dir: def.dir,
      color: def.color,
      scatter: def.scatter,
      speed: 2,
      frightened: false,
      releaseTimer: Math.round(def.delay * diffCfg.delayFactor)
    }));
  }

  function updateHud() {
    scoreEl.textContent = String(score).padStart(4, "0");
    if (score > highScore) {
      highScore = score;
      localStorage.setItem(LOCAL_HIGH_KEY, String(highScore));
    }
    highScoreEl.textContent = String(highScore).padStart(4, "0");
    levelEl.textContent = String(level).padStart(2, "0");

    livesEl.replaceChildren();
    for (let i = 0; i < lives; i += 1) {
      const dot = document.createElement("span");
      dot.className = "life-dot";
      dot.setAttribute("aria-hidden", "true");
      livesEl.appendChild(dot);
    }
    livesEl.setAttribute("aria-label", `${lives} vidas`);
  }

  function showOverlay(text) {
    readyText.textContent = text;
    readyOverlay.style.display = "flex";
  }

  function hideOverlay() {
    readyOverlay.style.display = "none";
  }

  function syncSoundButton() {
    if (!soundBtn || !audio) return;
    const isMuted = audio.isMuted();
    soundBtn.textContent = isMuted ? "Sonido: OFF" : "Sonido: ON";
    soundBtn.setAttribute("aria-pressed", String(isMuted));
  }

  function startNewGame() {
    audio?.unlock();
    const startMeme = audio?.playStart();
    showMemeBanner(startMeme);
    modal.hidden = true;
    scoreFeedback.textContent = "";
    saveScoreBtn.disabled = false;
    score = 0;
    level = 1;
    lives = CHALLENGE_MODES[settings.challenge].lives;
    powerTimer = 0;
    ghostCombo = 0;
    floatingTexts = [];
    cloneMap();
    resetEntities();
    updateHud();
    syncSettingsUI();
    state = "playing";
    hideOverlay();
    startBtn.textContent = "Reiniciar";
    controlFeedback.textContent = "¡En juego! Usa Flechas / WASD o la cruceta táctil.";
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      showOverlay("PAUSA");
    } else if (state === "paused") {
      state = "playing";
      hideOverlay();
    } else if (state === "ready") {
      startNewGame();
    }
  }

  function isGhostHouseTile(col, row) {
    return (row === 9 && col === 9) || (row === 10 && col >= 8 && col <= 10);
  }

  function getTile(col, row) {
    if (row === TUNNEL_ROW && (col < 0 || col >= COLS)) {
      return 2;
    }
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) {
      return 1;
    }
    return map[row][col];
  }

  function canMoveInDir(col, row, dirName, isGhost) {
    const vector = DIRS[dirName];
    if (!vector) return false;
    const nextCol = col + vector.dx;
    const nextRow = row + vector.dy;
    if (getTile(nextCol, nextRow) === 1) return false;
    if (!isGhost && isGhostHouseTile(nextCol, nextRow)) return false;
    return true;
  }

  function isAtTileCenter(entity) {
    return entity.x % TILE_SIZE === 0 && entity.y % TILE_SIZE === 0;
  }

  function wrapTunnel(entity) {
    if (entity.y === TUNNEL_ROW * TILE_SIZE) {
      if (entity.x <= -TILE_SIZE) {
        entity.x = (COLS - 1) * TILE_SIZE;
      } else if (entity.x >= COLS * TILE_SIZE) {
        entity.x = 0;
      }
    }
  }

  function setDirection(dirName) {
    if (!DIRS[dirName]) return;

    dpadButtons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.dir === dirName);
    });

    if (state === "ready") {
      startNewGame();
    }

    if (state !== "playing") return;

    pacman.nextDir = dirName;
    if (DIRS[pacman.dir] && DIRS[pacman.dir].opposite === dirName) {
      pacman.dir = dirName;
      pacman.moving = true;
    }
  }

  function addFloatingText(text, x, y) {
    floatingTexts.push({ text, x, y, life: 45 });
  }

  function triggerPowerMode() {
    if (CHALLENGE_MODES[settings.challenge].noPower) {
      addFloatingText("¡SIN PODER!", pacman.x + TILE_SIZE / 2, pacman.y);
      return;
    }

    const base = DIFFICULTY_MODES[settings.difficulty].powerBase;
    const duration = Math.max(120, base - (level - 1) * 35);
    powerTimer = duration;
    ghostCombo = 0;
    ghosts.forEach((ghost) => {
      if (ghost.releaseTimer <= 0) {
        ghost.frightened = true;
        ghost.speed = 1;
        if (DIRS[ghost.dir]) {
          ghost.dir = DIRS[ghost.dir].opposite;
        }
      }
    });
  }

  function updatePacman() {
    if (isAtTileCenter(pacman)) {
      const col = pacman.x / TILE_SIZE;
      const row = pacman.y / TILE_SIZE;

      if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
        const tile = map[row][col];
        if (tile === 0) {
          map[row][col] = 2;
          awardPoints(10);
          dotsRemaining -= 1;
          audio?.playDot();
          updateHud();
        } else if (tile === 3) {
          map[row][col] = 2;
          const gained = awardPoints(50);
          dotsRemaining -= 1;
          const meme = audio?.playPower();
          showMemeBanner(meme);
          addFloatingText(`+${gained}`, pacman.x + TILE_SIZE / 2, pacman.y);
          triggerPowerMode();
          updateHud();
        }
      }

      if (dotsRemaining <= 0) {
        state = "levelClear";
        stateTimer = 95;
        const meme = audio?.playLevelClear();
        showMemeBanner(meme);
        showOverlay(`¡NIVEL ${level} SUPERADO!`);
        return;
      }

      if (canMoveInDir(col, row, pacman.nextDir, false)) {
        pacman.dir = pacman.nextDir;
      }

      pacman.moving = canMoveInDir(col, row, pacman.dir, false);
    }

    if (pacman.moving) {
      const vector = DIRS[pacman.dir];
      pacman.x += vector.dx * pacman.speed;
      pacman.y += vector.dy * pacman.speed;
      wrapTunnel(pacman);
    }
  }

  function getGhostTarget(ghost) {
    const pCol = Math.round(pacman.x / TILE_SIZE);
    const pRow = Math.round(pacman.y / TILE_SIZE);
    const pVec = DIRS[pacman.dir] || { dx: 0, dy: 0 };

    if (ghost.name === "blinky") {
      return { col: pCol, row: pRow };
    }
    if (ghost.name === "pinky") {
      return { col: pCol + pVec.dx * 4, row: pRow + pVec.dy * 4 };
    }
    if (ghost.name === "inky") {
      return { col: pCol + pVec.dx * 2 + 2, row: pRow + pVec.dy * 2 };
    }
    const dist = Math.hypot(pCol - ghost.x / TILE_SIZE, pRow - ghost.y / TILE_SIZE);
    return dist > 6 ? { col: pCol, row: pRow } : ghost.scatter;
  }

  function updateGhost(ghost) {
    if (ghost.releaseTimer > 0) {
      ghost.releaseTimer -= 1;
      return;
    }

    if (!ghost.frightened && ghost.speed === 1 && ghost.x % 2 === 0 && ghost.y % 2 === 0) {
      ghost.speed = 2;
    }

    if (isAtTileCenter(ghost)) {
      const col = ghost.x / TILE_SIZE;
      const row = ghost.y / TILE_SIZE;
      const inHouse = isGhostHouseTile(col, row);
      const opposite = DIRS[ghost.dir]?.opposite;

      let options = DIR_NAMES.filter((d) => canMoveInDir(col, row, d, true));
      if (!inHouse) {
        options = options.filter((d) => {
          const nextRow = row + DIRS[d].dy;
          const nextCol = col + DIRS[d].dx;
          return !isGhostHouseTile(nextCol, nextRow);
        });
      }

      const nonReverse = options.filter((d) => d !== opposite);
      const candidates = nonReverse.length > 0 ? nonReverse : options;

      if (candidates.length > 0) {
        if (inHouse) {
          ghost.dir = chooseBestDir(col, row, candidates, { col: 9, row: 8 });
        } else if (ghost.frightened || Math.random() < DIFFICULTY_MODES[settings.difficulty].mistakeRate) {
          ghost.dir = candidates[Math.floor(Math.random() * candidates.length)];
        } else {
          const target = getGhostTarget(ghost);
          ghost.dir = chooseBestDir(col, row, candidates, target);
        }
      }
    }

    const vector = DIRS[ghost.dir];
    if (vector) {
      ghost.x += vector.dx * ghost.speed;
      ghost.y += vector.dy * ghost.speed;
      wrapTunnel(ghost);
    }
  }

  function chooseBestDir(col, row, candidates, target) {
    let bestDir = candidates[0];
    let bestDist = Infinity;

    for (const dir of candidates) {
      const nextCol = col + DIRS[dir].dx;
      const nextRow = row + DIRS[dir].dy;
      const dist = Math.hypot(target.col - nextCol, target.row - nextRow);
      if (dist < bestDist) {
        bestDist = dist;
        bestDir = dir;
      }
    }
    return bestDir;
  }

  function checkCollisions() {
    for (const ghost of ghosts) {
      const dist = Math.hypot(pacman.x - ghost.x, pacman.y - ghost.y);
      if (dist < TILE_SIZE * 0.7) {
        if (ghost.frightened) {
          const baseBonus = 200 * Math.pow(2, Math.min(ghostCombo, 3));
          ghostCombo += 1;
          const bonus = awardPoints(baseBonus);
          const meme = audio?.playEatGhost();
          showMemeBanner(meme);
          updateHud();
          addFloatingText(`+${bonus}`, ghost.x + TILE_SIZE / 2, ghost.y);

          ghost.x = 9 * TILE_SIZE;
          ghost.y = 10 * TILE_SIZE;
          ghost.dir = "up";
          ghost.frightened = false;
          ghost.speed = 2;
          ghost.releaseTimer = 90;
        } else {
          lives -= 1;
          const deathMeme = audio?.playLifeLost();
          showMemeBanner(deathMeme);
          updateHud();
          if (lives <= 0) {
            openGameOverModal();
          } else {
            state = "lifeLost";
            stateTimer = 85;
            showOverlay("¡CUIDADO!");
          }
          return;
        }
      }
    }
  }

  function openGameOverModal() {
    state = "gameover";
    hideOverlay();
    modalTitle.textContent = "FIN DEL JUEGO";
    finalScoreEl.textContent = score.toLocaleString("es-MX");
    modal.hidden = false;
    aliasInput.focus();
  }

  function stepSimulation() {
    floatingTexts = floatingTexts
      .map((item) => ({ ...item, y: item.y - 0.35, life: item.life - 1 }))
      .filter((item) => item.life > 0);

    if (state === "levelClear") {
      stateTimer -= 1;
      if (stateTimer <= 0) {
        level += 1;
        powerTimer = 0;
        cloneMap();
        resetEntities();
        updateHud();
        state = "playing";
        hideOverlay();
      }
      return;
    }

    if (state === "lifeLost") {
      stateTimer -= 1;
      if (stateTimer <= 0) {
        powerTimer = 0;
        resetEntities();
        state = "playing";
        hideOverlay();
      }
      return;
    }

    if (state !== "playing") return;

    if (powerTimer > 0) {
      powerTimer -= 1;
      if (powerTimer === 0) {
        ghosts.forEach((ghost) => {
          ghost.frightened = false;
        });
      }
    }

    updatePacman();
    if (state === "playing") {
      ghosts.forEach(updateGhost);
      checkCollisions();
    }
  }

  function drawWallTile(col, row) {
    const x = col * TILE_SIZE;
    const y = row * TILE_SIZE;
    ctx.fillStyle = "#0b1a4a";
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
  }

  function drawManPac(timestamp) {
    const cx = pacman.x + TILE_SIZE / 2;
    const cy = pacman.y + TILE_SIZE / 2;
    const radius = TILE_SIZE * 0.44;
    const angle = DIRS[pacman.dir]?.angle ?? 0;
    const mouth = pacman.moving ? Math.abs(Math.sin(timestamp / 85)) * 0.48 : 0.18;

    ctx.fillStyle = "#ffd60a";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle + mouth, angle + Math.PI * 2 - mouth);
    ctx.closePath();
    ctx.fill();
  }

  function drawGhost(ghost, timestamp) {
    const x = ghost.x;
    const y = ghost.y;
    const cx = x + TILE_SIZE / 2;
    const cy = y + TILE_SIZE / 2;
    const r = TILE_SIZE * 0.44;

    let bodyColor = ghost.color;
    if (ghost.frightened) {
      const blinking = powerTimer < 110 && Math.floor(timestamp / 130) % 2 === 0;
      bodyColor = blinking ? "#f8fafc" : "#1d4ed8";
    }

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(cx, cy - 1, r, Math.PI, 0, false);
    ctx.lineTo(cx + r, y + TILE_SIZE - 2);
    ctx.lineTo(cx + r * 0.35, y + TILE_SIZE - 5);
    ctx.lineTo(cx, y + TILE_SIZE - 2);
    ctx.lineTo(cx - r * 0.35, y + TILE_SIZE - 5);
    ctx.lineTo(cx - r, y + TILE_SIZE - 2);
    ctx.closePath();
    ctx.fill();

    if (ghost.frightened) {
      ctx.fillStyle = "#ffd60a";
      ctx.fillRect(cx - 4, cy - 3, 2, 2);
      ctx.fillRect(cx + 2, cy - 3, 2, 2);
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx - 3.5, cy - 2, 2.5, 0, Math.PI * 2);
      ctx.arc(cx + 3.5, cy - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();

      const look = DIRS[ghost.dir] || { dx: 0, dy: 0 };
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(cx - 3.5 + look.dx * 1.1, cy - 2 + look.dy * 1.1, 1.2, 0, Math.PI * 2);
      ctx.arc(cx + 3.5 + look.dx * 1.1, cy - 2 + look.dy * 1.1, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function render(timestamp) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const pulsePower = Math.floor(timestamp / 220) % 2 === 0;

    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const tile = map[row][col];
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

    // Puerta de la casa de fantasmas
    ctx.fillStyle = "#f472b6";
    ctx.fillRect(9 * TILE_SIZE + 2, 9 * TILE_SIZE + 8, TILE_SIZE - 4, 3);

    drawManPac(timestamp);
    ghosts.forEach((ghost) => drawGhost(ghost, timestamp));

    if (CHALLENGE_MODES[settings.challenge].flashlight && state === "playing") {
      const lx = pacman.x + TILE_SIZE / 2;
      const ly = pacman.y + TILE_SIZE / 2;
      const shade = ctx.createRadialGradient(lx, ly, TILE_SIZE * 2.1, lx, ly, TILE_SIZE * 6.4);
      shade.addColorStop(0, "rgba(2, 4, 14, 0)");
      shade.addColorStop(0.6, "rgba(2, 4, 14, 0.72)");
      shade.addColorStop(1, "rgba(2, 4, 14, 0.96)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Ojos tenues de los fantasmas brillando en la oscuridad
      ghosts.forEach((ghost) => {
        const gcx = ghost.x + TILE_SIZE / 2;
        const gcy = ghost.y + TILE_SIZE / 2;
        ctx.fillStyle = ghost.frightened ? "#22d3ee" : "#f8fafc";
        ctx.fillRect(gcx - 4, gcy - 3, 2, 2);
        ctx.fillRect(gcx + 2, gcy - 3, 2, 2);
      });
    }

    ctx.font = "bold 11px Courier New, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#22d3ee";
    floatingTexts.forEach((item) => {
      ctx.fillText(item.text, item.x, item.y);
    });
  }

  function gameLoop(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    const delta = Math.min(timestamp - lastFrameTime, 100);
    lastFrameTime = timestamp;
    accumulator += delta;

    const stepMs = getStepMs();
    while (accumulator >= stepMs) {
      stepSimulation();
      accumulator -= stepMs;
    }

    render(timestamp);
    requestAnimationFrame(gameLoop);
  }

  function renderLeaderboardRows(entries) {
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

    if (entries[0] && Number(entries[0].score) > highScore) {
      highScore = Number(entries[0].score);
      updateHud();
    }
  }

  async function loadLeaderboard() {
    if (window.location.protocol === "file:") {
      leaderboardStatus.textContent = "Modo local directo (ejecuta 'dotnet run' para ranking global).";
      return;
    }
    try {
      const response = await fetch("/api/leaderboard");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const entries = await response.json();
      if (Array.isArray(entries) && entries.length > 0) {
        renderLeaderboardRows(entries);
      }
      leaderboardStatus.textContent = "Conectado a /api/leaderboard.";
    } catch {
      leaderboardStatus.textContent = "API no disponible; usando récord local.";
    }
  }

  scoreForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const player = aliasInput.value.trim();
    if (!player) return;

    if (window.location.protocol === "file:") {
      scoreFeedback.textContent = "Récord guardado localmente (abre con 'dotnet run' para enviarlo al servidor).";
      return;
    }

    saveScoreBtn.disabled = true;
    scoreFeedback.textContent = "Guardando puntaje...";

    try {
      const response = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player, score, level })
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Error al guardar");
      }
      if (Array.isArray(payload.leaderboard)) {
        renderLeaderboardRows(payload.leaderboard);
      }
      scoreFeedback.textContent = payload.rank
        ? `¡Guardado en el puesto #${payload.rank}!`
        : "¡Puntaje guardado!";
    } catch (err) {
      saveScoreBtn.disabled = false;
      scoreFeedback.textContent = err.message || "No se pudo guardar el puntaje.";
    }
  });

  dpadButtons.forEach((btn) => {
    btn.addEventListener("click", () => setDirection(btn.dataset.dir));
  });

  window.addEventListener("keydown", (event) => {
    if (!modal.hidden) return;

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
      setDirection(dir);
    } else if (event.key === "p" || event.key === "P") {
      togglePause();
    } else if (event.key === "m" || event.key === "M") {
      audio?.toggleMute();
      syncSoundButton();
    }
  });

  canvas.addEventListener("touchstart", (event) => {
    const touch = event.touches[0];
    if (touch) {
      touchOrigin = { x: touch.clientX, y: touch.clientY };
    }
  }, { passive: true });

  canvas.addEventListener("touchend", (event) => {
    if (!touchOrigin) return;
    const touch = event.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - touchOrigin.x;
    const dy = touch.clientY - touchOrigin.y;
    touchOrigin = null;

    if (Math.hypot(dx, dy) < 18) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      setDirection(dx > 0 ? "right" : "left");
    } else {
      setDirection(dy > 0 ? "down" : "up");
    }
  }, { passive: true });

  startBtn.addEventListener("click", startNewGame);
  pauseBtn.addEventListener("click", togglePause);
  playAgainBtn.addEventListener("click", startNewGame);
  soundBtn?.addEventListener("click", () => {
    audio?.toggleMute();
    syncSoundButton();
  });

  function bindSettingsSelect(selectEl, key) {
    selectEl?.addEventListener("change", () => {
      settings[key] = selectEl.value;
      saveSettings();
      prepareReadyState();
      controlFeedback.textContent = `Modo actualizado (${getTotalMultiplier().toFixed(2)}× puntos). Pulsa Iniciar o mueve para jugar.`;
    });
  }

  bindSettingsSelect(speedSelect, "speed");
  bindSettingsSelect(difficultySelect, "difficulty");
  bindSettingsSelect(challengeSelect, "challenge");

  syncSoundButton();
  prepareReadyState();
  loadLeaderboard();
  requestAnimationFrame(gameLoop);
})();
