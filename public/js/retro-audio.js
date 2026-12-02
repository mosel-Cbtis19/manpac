/**
 * ManPac — Fase 5: Reproductor de los 15 memes MP3 originales del usuario
 * servidos desde /api/audio/{archivo} (o ../{archivo} en modo file://),
 * más pop suave para los puntos seguidos.
 */

(() => {
  const MUTE_KEY = "manpac_muted";
  let muted = localStorage.getItem(MUTE_KEY) === "1";
  let audioCtx = null;
  let dotToggle = false;
  let activeClip = null;
  let lastDeathIdx = -1;

  const START_MEMES = [
    { file: "among-us-role-reveal-sound.mp3", label: "Among Us Role Reveal" },
    { file: "hub-intro-sound.mp3", label: "Intro Meme" }
  ];

  const POWER_MEMES = [
    { file: "huss-huss-huss_7osWTrd.mp3", label: "Huss Huss Huss" },
    { file: "michael-jackson-hee-hee.mp3", label: "MJ ¡Hee-Hee!" }
  ];

  const GHOST_MEMES = [
    { file: "michael-jackson-hee-hee.mp3", label: "MJ ¡Hee-Hee!" },
    { file: "movie_1.mp3", label: "Movie Punch" },
    { file: "enrique.mp3", label: "Enrique" }
  ];

  const DEATH_MEMES = [
    { file: "metal-pipe-clang.mp3", label: "Barra de Metal Cayendo" },
    { file: "cat-laugh-meme-1.mp3", label: "Gato Riéndose" },
    { file: "gato-riendo_6bOc2ur.mp3", label: "Gato Riéndose (Remix)" },
    { file: "chicken-on-tree-screaming.mp3", label: "Pollo Gritando" },
    { file: "faaah.mp3", label: "Faaah" },
    { file: "fahhhhhhhhhhhhhh.mp3", label: "Fahhhhhh" },
    { file: "dexter-meme.mp3", label: "Dexter Meme" },
    { file: "enrique.mp3", label: "Enrique" },
    { file: "67_SQlv2Xv.mp3", label: "67 Meme" },
    { file: "anime-ahh.mp3", label: "Anime Ahh" }
  ];

  const VICTORY_MEMES = [
    { file: "hub-intro-sound.mp3", label: "Intro Victoria" },
    { file: "among-us-role-reveal-sound.mp3", label: "Victoria Sus" }
  ];

  const ALL_FILES = Array.from(
    new Set([...START_MEMES, ...POWER_MEMES, ...GHOST_MEMES, ...DEATH_MEMES, ...VICTORY_MEMES].map((m) => m.file))
  );

  const clipCache = new Map();

  function buildUrl(fileName) {
    const encoded = encodeURIComponent(fileName);
    return window.location.protocol === "file:" ? `../${encoded}` : `/api/audio/${encoded}`;
  }

  function preloadClips() {
    ALL_FILES.forEach((file) => {
      if (!clipCache.has(file)) {
        const audio = new Audio(buildUrl(file));
        audio.preload = "auto";
        clipCache.set(file, audio);
      }
    });
  }

  function ensureDotContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function stopActiveClip() {
    if (!activeClip) return;
    activeClip.pause();
    activeClip.currentTime = 0;
    activeClip = null;
  }

  function playMemeItem(item, volume = 0.85, interrupt = true) {
    if (!item) return "";
    if (muted) return `${item.label} (Silenciado)`;

    preloadClips();
    if (interrupt) {
      stopActiveClip();
    }

    const template = clipCache.get(item.file);
    const player = template ? template.cloneNode() : new Audio(buildUrl(item.file));
    player.volume = volume;
    if (interrupt) {
      activeClip = player;
    }
    player.play().catch(() => {});
    return item.label;
  }

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function playDot() {
    if (muted) return;
    const ctx = ensureDotContext();
    if (!ctx) return;

    dotToggle = !dotToggle;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(dotToggle ? 540 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(dotToggle ? 700 : 790, now + 0.04);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  function playPower() {
    return playMemeItem(pickRandom(POWER_MEMES), 0.8, true);
  }

  function playEatGhost() {
    return playMemeItem(pickRandom(GHOST_MEMES), 0.82, false);
  }

  function playLifeLost() {
    let idx = Math.floor(Math.random() * DEATH_MEMES.length);
    if (idx === lastDeathIdx && DEATH_MEMES.length > 1) {
      idx = (idx + 1) % DEATH_MEMES.length;
    }
    lastDeathIdx = idx;
    return playMemeItem(DEATH_MEMES[idx], 0.9, true);
  }

  function playLevelClear() {
    return playMemeItem(pickRandom(VICTORY_MEMES), 0.82, true);
  }

  function playStart() {
    ensureDotContext();
    preloadClips();
    return playMemeItem(pickRandom(START_MEMES), 0.72, true);
  }

  function toggleMute() {
    muted = !muted;
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    if (muted) {
      stopActiveClip();
    } else {
      ensureDotContext();
      preloadClips();
    }
    return muted;
  }

  window.ManPacAudio = {
    unlock: () => {
      ensureDotContext();
      preloadClips();
    },
    isMuted: () => muted,
    toggleMute,
    playDot,
    playPower,
    playEatGhost,
    playLifeLost,
    playLevelClear,
    playStart
  };
})();
