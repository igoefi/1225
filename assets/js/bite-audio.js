(() => {
  const STORAGE_KEY = "bite-bgm-state-v1";
  const audio = document.querySelector("#bite-bgm");
  const toggle = document.querySelector("[data-audio-toggle]");
  const label = document.querySelector("[data-audio-label]");
  const volumeInput = document.querySelector("[data-audio-volume]");
  const volumeOutput = document.querySelector("[data-audio-volume-output]");
  const controls = document.querySelector(".bite-audio");
  const article = document.querySelector(".note-article");
  const articleTracks = [...document.querySelectorAll("[data-note-track]")];
  if (!audio || !toggle || !label || !volumeInput || !volumeOutput || !controls) return;

  const mobileBgmDisabled = window.matchMedia(
    "(hover: none) and (pointer: coarse)",
  ).matches;
  const desktopSource = audio.dataset.desktopSrc;

  if (mobileBgmDisabled) {
    controls.classList.add("is-mobile-bgm-disabled");
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    toggle.disabled = true;
    volumeInput.disabled = true;
    return;
  }

  if (desktopSource && !audio.hasAttribute("src")) {
    audio.src = desktopSource;
    audio.preload = "auto";
  }

  const syncControlsLayout = () => {
    const coarsePointer = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    if (coarsePointer || !article) {
      controls.classList.remove("is-in-flow", "is-rail-compact");
      controls.style.removeProperty("--bite-controls-width");
      return;
    }

    const viewportWidth = document.documentElement.clientWidth;
    const articleRight = article.getBoundingClientRect().right;
    const edgeGap = viewportWidth <= 720 ? 10 : 16;
    const articleGap = 10;
    const availableRail = Math.max(
      0,
      viewportWidth - articleRight - edgeGap - articleGap,
    );
    const useDocumentFlow = availableRail < 180;

    controls.classList.toggle("is-in-flow", useDocumentFlow);
    controls.classList.toggle("is-rail-compact", !useDocumentFlow && availableRail < 520);
    if (useDocumentFlow) {
      controls.style.removeProperty("--bite-controls-width");
    } else {
      controls.style.setProperty("--bite-controls-width", `${Math.min(630, availableRail)}px`);
    }
  };

  syncControlsLayout();
  window.addEventListener("resize", syncControlsLayout);
  window.visualViewport?.addEventListener("resize", syncControlsLayout);

  const readState = () => {
    try {
      const state = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return state && typeof state === "object" ? state : null;
    } catch {
      return null;
    }
  };

  const savedState = readState();
  let wantsPlayback = savedState?.playing !== false;
  let lastPersistedAt = 0;
  const defaultVolume = 0.38;
  const savedVolume = Number(savedState?.volume);
  const initialVolume = Number.isFinite(savedVolume)
    ? Math.min(1, Math.max(0, savedVolume))
    : defaultVolume;
  let lastAudibleVolume = initialVolume > 0 ? initialVolume : defaultVolume;

  audio.volume = initialVolume;

  const persist = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
          playing: wantsPlayback,
          volume: audio.volume,
        }),
      );
    } catch {
      // Playback still works when storage is unavailable.
    }
  };

  const restorePosition = () => {
    const savedTime = Number(savedState?.currentTime);
    if (!Number.isFinite(savedTime) || savedTime <= 0) return;

    const duration = Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : null;
    const restoredTime = duration ? savedTime % duration : savedTime;

    try {
      audio.currentTime = restoredTime;
    } catch {
      // Some browsers reject seeking until metadata is fully ready.
    }
  };

  const setState = (playing, blocked = false) => {
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.classList.toggle("is-muted", !playing);
    document.body.classList.toggle("bite-music-playing", playing);
    label.textContent = blocked
      ? "Включить музыку"
      : playing
        ? "Музыка включена"
        : "Музыка выключена";
  };

  const setVolume = (value, save = false) => {
    const normalized = Math.min(1, Math.max(0, Number(value) || 0));
    const percent = Math.round(normalized * 100);
    audio.volume = normalized;
    if (normalized > 0) {
      lastAudibleVolume = normalized;
      audio.muted = false;
      audio.defaultMuted = false;
      audio.removeAttribute("muted");
    }
    volumeInput.value = String(percent);
    volumeInput.style.setProperty("--bite-volume", `${percent}%`);
    volumeOutput.value = `${percent}%`;
    volumeOutput.textContent = `${percent}%`;
    if (save) persist();
  };

  const ensureAudible = () => {
    audio.muted = false;
    audio.defaultMuted = false;
    audio.removeAttribute("muted");
    if (!Number.isFinite(audio.volume) || audio.volume <= 0) {
      setVolume(lastAudibleVolume || defaultVolume, true);
    }
  };

  setVolume(initialVolume);
  volumeInput.addEventListener("input", () => {
    setVolume(Number(volumeInput.value) / 100, true);
  });

  const play = async () => {
    wantsPlayback = true;
    ensureAudible();
    try {
      await audio.play();
      delete audio.dataset.autoplayBlocked;
      setState(true);
      persist();
      return true;
    } catch {
      audio.dataset.autoplayBlocked = "true";
      setState(false, true);
      persist();
      return false;
    }
  };

  audio.addEventListener("playing", () => {
    delete audio.dataset.autoplayBlocked;
    setState(true);
  });

  audio.addEventListener("pause", () => {
    if (audio.dataset.autoplayBlocked === "true") return;
    setState(false);
  });

  let resumeBgmAfterArticleTrack = false;

  articleTracks.forEach((track) => {
    track.addEventListener("play", () => {
      articleTracks.forEach((otherTrack) => {
        if (otherTrack !== track && !otherTrack.paused) otherTrack.pause();
      });

      resumeBgmAfterArticleTrack = !audio.paused
        && !audio.muted
        && Number.isFinite(audio.volume)
        && audio.volume > 0;

      if (!audio.paused) audio.pause();
    });

    const resumeBgm = () => {
      if (!resumeBgmAfterArticleTrack || document.visibilityState !== "visible") return;
      resumeBgmAfterArticleTrack = false;
      play();
    };

    track.addEventListener("pause", resumeBgm);
    track.addEventListener("ended", resumeBgm);
  });

  toggle.addEventListener("click", async () => {
    const isSilent = audio.muted || !Number.isFinite(audio.volume) || audio.volume <= 0;
    if (audio.paused || isSilent) {
      resumeBgmAfterArticleTrack = false;
      articleTracks.forEach((track) => {
        if (!track.paused) track.pause();
      });
      await play();
    } else {
      wantsPlayback = false;
      audio.pause();
      setState(false);
      persist();
    }
  });

  const unlockOnFirstInteraction = (event) => {
    if (toggle.contains(event.target)) return;
    if (event.target.closest?.("[data-note-track]")) return;
    if (wantsPlayback && audio.dataset.autoplayBlocked === "true") play();
    document.removeEventListener("pointerdown", unlockOnFirstInteraction, true);
  };

  document.addEventListener("pointerdown", unlockOnFirstInteraction, true);

  audio.addEventListener("timeupdate", () => {
    const now = Date.now();
    if (now - lastPersistedAt < 1000) return;
    lastPersistedAt = now;
    persist();
  });
  window.addEventListener("pagehide", persist);

  const initialize = () => {
    restorePosition();
    if (wantsPlayback) {
      audio.dataset.autoplayBlocked = "true";
      setState(false, true);
    } else {
      audio.pause();
      setState(false);
    }
  };

  if (audio.readyState >= 1) {
    initialize();
  } else {
    audio.addEventListener("loadedmetadata", initialize, { once: true });
  }
})();
