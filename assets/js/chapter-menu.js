(() => {
  const BASE_W = 640;
  const BASE_H = 480;
  const LAST_ROUTE_KEY = 'dess1225:last-route';
  const CHAPTER_TRANSITION_KEY = 'dess1225:chapter-transition';
  const SOUND_MUTED_KEY = 'dess1225:sound-muted';
  const MASTER_VOLUME = 0.5;
  const SELECTABLE_CHAPTERS = 6;
  const CHAPTERS = [
    { number: 1, icon: 1, title: 'Редактор сохранений', route: 'save-editor/editor.html' },
    { number: 2, icon: 2, title: 'Дамп UTDR', route: 'dumps/deltarune/deltarune.html' },
    { number: 3, icon: 3, title: 'Заметки', route: 'notes.html' },
    { number: 4, icon: 0, title: '- -', locked: true },
    { number: 5, icon: 0, title: '- -', locked: true },
    { number: 6, icon: 0, title: '- -', locked: true },
    { number: 7, icon: 0, title: '- -', locked: true }
  ];
  const SOUND_NAMES = ['drone', 'menumove', 'select', 'swing', 'ch1', 'ch2', 'ch3', 'ch4'];
  const canvas = document.getElementById('chapter-menu');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const images = {};
  const sounds = {};
  const tintCache = new Map();
  let selected = 0;
  let focus = 'list';
  let confirming = false;
  let noticeOpen = false;
  let confirmChoice = 0;
  let fade = 0;
  let slide = 40;
  let phase = 'loading';
  let launchFrame = 0;
  let snapshot = null;
  let drone = null;
  let audioUnlockArmed = false;
  let soundMuted = false;
  let lastTime = performance.now();
  let accumulator = 0;
  let viewWidth = BASE_W;
  let viewHeight = BASE_H;
  let contentX = 0;

  const loadImage = name => new Promise(resolve => {
    const image = new Image();
    image.onload = () => {
      images[name] = image;
      resolve();
    };
    image.onerror = resolve;
    image.src = `assets/images/chapterselect/${name}.png`;
  });

  const loadAudio = name => {
    const audio = new Audio(`assets/images/chapterselect/${name}.wav`);
    audio.preload = 'auto';
    sounds[name] = audio;
    return new Promise(resolve => {
      audio.addEventListener('canplaythrough', resolve, { once: true });
      audio.addEventListener('error', resolve, { once: true });
      setTimeout(resolve, 800);
      audio.load();
    });
  };

  const readSoundMuted = () => {
    try {
      return localStorage.getItem(SOUND_MUTED_KEY) === '1';
    } catch {
      return false;
    }
  };

  const writeSoundMuted = () => {
    try {
      localStorage.setItem(SOUND_MUTED_KEY, soundMuted ? '1' : '0');
    } catch {}
  };

  const applyDroneVolume = () => {
    if (drone) drone.volume = soundMuted ? 0 : 0.42 * MASTER_VOLUME;
  };

  const playSound = (name, volume = 0.7) => {
    if (soundMuted) return;
    const source = sounds[name];
    if (!source) return;
    const audio = source.cloneNode();
    audio.volume = Math.max(0, Math.min(1, volume * MASTER_VOLUME));
    audio.play().catch(() => {});
  };

  const disarmAudioUnlock = () => {
    if (!audioUnlockArmed) return;
    audioUnlockArmed = false;
    removeEventListener('keydown', unlockAudio, true);
    removeEventListener('pointerdown', unlockAudio, true);
    removeEventListener('touchstart', unlockAudio, true);
  };

  const armAudioUnlock = () => {
    if (audioUnlockArmed) return;
    audioUnlockArmed = true;
    addEventListener('keydown', unlockAudio, { capture: true, once: true });
    addEventListener('pointerdown', unlockAudio, { capture: true, once: true });
    addEventListener('touchstart', unlockAudio, { capture: true, once: true });
  };

  function unlockAudio() {
    disarmAudioUnlock();
    startDrone();
  }

  function startDrone() {
    if (soundMuted || drone || !sounds.drone) return;
    const audio = sounds.drone.cloneNode();
    drone = audio;
    audio.loop = true;
    applyDroneVolume();
    audio.play().then(disarmAudioUnlock).catch(() => {
      audio.pause();
      if (drone === audio) drone = null;
      armAudioUnlock();
    });
  }

  const stopDrone = () => {
    disarmAudioUnlock();
    if (!drone) return;
    drone.pause();
    drone = null;
  };

  const toggleSound = () => {
    soundMuted = !soundMuted;
    writeSoundMuted();
    if (soundMuted) {
      stopDrone();
    } else {
      startDrone();
      playSound('select', 0.8);
    }
  };

  const readLastRoute = () => {
    try {
      return localStorage.getItem(LAST_ROUTE_KEY) || '';
    } catch {
      return '';
    }
  };

  const writeLastRoute = route => {
    try {
      localStorage.setItem(LAST_ROUTE_KEY, route);
    } catch {}
  };

  const markChapterTransition = route => {
    try {
      sessionStorage.setItem(CHAPTER_TRANSITION_KEY, JSON.stringify({
        route,
        at: Date.now()
      }));
    } catch {}
  };

  const resize = () => {
    const viewportWidth = Math.max(1, innerWidth);
    const viewportHeight = Math.max(1, innerHeight);
    const viewportRatio = viewportWidth / viewportHeight;
    const baseRatio = BASE_W / BASE_H;

    if (viewportRatio >= baseRatio) {
      viewHeight = BASE_H;
      viewWidth = Math.max(BASE_W, Math.round(BASE_H * viewportRatio));
      contentX = Math.floor((viewWidth - BASE_W) / 2);
    } else {
      viewWidth = BASE_W;
      viewHeight = Math.max(BASE_H, Math.round(BASE_W / viewportRatio));
      contentX = 0;
    }

    if (canvas.width !== viewWidth || canvas.height !== viewHeight) {
      canvas.width = viewWidth;
      canvas.height = viewHeight;
      ctx.imageSmoothingEnabled = false;
    }

    canvas.style.width = `${viewportWidth}px`;
    canvas.style.height = `${viewportHeight}px`;
  };

  const setFont = size => {
    ctx.font = `${size}px DessMain, monospace`;
  };

  const rowY = index => -10 + index * 60 + slide;
  const footerY = () => viewHeight - 70;
  const footerLineY = () => footerY() + 30;
  const soundButtonRect = () => ({ x: viewWidth - 160 + slide, y: footerLineY() - 11, w: 144, h: 28 });
  const controlsTextX = () => contentX + 174 + slide;

  const drawHeart = (x, y) => {
    const heart = images.heart;
    if (heart) ctx.drawImage(heart, 0, 0, 9, 9, x, y, 18, 18);
  };

  const drawTinted = (image, x, y, color) => {
    if (!image) return;
    if (color === '#ffffff') {
      ctx.drawImage(image, x, y, image.width * 2, image.height * 2);
      return;
    }
    const key = `${image.src}|${color}`;
    let tint = tintCache.get(key);
    if (!tint) {
      tint = document.createElement('canvas');
      tint.width = image.width;
      tint.height = image.height;
      const tintCtx = tint.getContext('2d');
      tintCtx.imageSmoothingEnabled = false;
      tintCtx.drawImage(image, 0, 0);
      tintCtx.globalCompositeOperation = 'multiply';
      tintCtx.fillStyle = color;
      tintCtx.fillRect(0, 0, tint.width, tint.height);
      tintCtx.globalCompositeOperation = 'destination-in';
      tintCtx.drawImage(image, 0, 0);
      tintCache.set(key, tint);
    }
    ctx.drawImage(tint, x, y, image.width * 2, image.height * 2);
  };

  const drawMenu = () => {
    ctx.clearRect(0, 0, viewWidth, viewHeight);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.globalAlpha = fade;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    CHAPTERS.forEach((chapter, index) => {
      const y = rowY(index);
      const highlighted = focus === 'list' && selected === index;
      const color = chapter.locked ? '#808080' : highlighted ? '#ffff00' : '#ffffff';
      setFont(24);
      ctx.fillStyle = color;
      if (highlighted && !confirming) drawHeart(contentX + 20, y + 34);
      ctx.fillText(`Глава ${chapter.number}`, contentX + 48, y + 26);
      drawTinted(images[`icon-${chapter.icon}`], contentX + 222, y + 16, color);

      if (highlighted && confirming) {
        const choices = ['Играть', 'Нет'];
        const positions = [contentX + 310, contentX + 470];
        choices.forEach((choice, choiceIndex) => {
          ctx.fillStyle = choiceIndex === confirmChoice ? '#ffff00' : '#ffffff';
          if (choiceIndex === confirmChoice) drawHeart(positions[choiceIndex], y + 34);
          ctx.fillText(choice, positions[choiceIndex] + 28, y + 26);
        });
      } else {
        ctx.fillStyle = color;
        ctx.fillText(chapter.title, contentX + 312, y + 26);
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, y + 72, viewWidth, 2);
    });

    const footerTop = footerY();
    const lineY = footerLineY();
    setFont(12);
    ctx.fillStyle = '#808080';
    ctx.fillText('(C) Toby Fox 2018-2025', contentX + 16, lineY);
    ctx.fillText('DELTARUNE v17', contentX + 16, lineY + 16);
    setFont(13);
    ctx.fillStyle = '#808080';
    ctx.textAlign = 'right';
    const current = CHAPTERS[selected];
    ctx.fillText(`ГЛАВА ${current.number} / ${current.title}`, viewWidth - 176, lineY);
    ctx.textAlign = 'left';
    setFont(10);
    ctx.fillStyle = '#808080';
    ctx.fillText('WASD / СТРЕЛКИ — ВЫБОР · E / Z / ENTER — ПОДТВЕРДИТЬ', controlsTextX(), lineY);
    ctx.fillText('Q / C — ОТМЕНИТЬ · МЫШЬ', controlsTextX(), lineY + 14);
    const soundRect = soundButtonRect();
    ctx.strokeStyle = soundMuted ? '#808080' : '#ffff00';
    ctx.lineWidth = 2;
    ctx.strokeRect(soundRect.x, soundRect.y, soundRect.w, soundRect.h);
    setFont(13);
    ctx.fillStyle = soundMuted ? '#808080' : '#ffff00';
    ctx.fillText(soundMuted ? 'ЗВУК ВЫКЛ' : 'ЗВУК ВКЛ', soundRect.x + 14, soundRect.y + 7);
    ctx.globalAlpha = 1;
    if (noticeOpen) drawNotice();
  };

  const drawNotice = () => {
    const boxW = Math.min(520, viewWidth - 64);
    const boxH = 158;
    const x = Math.floor((viewWidth - boxW) / 2);
    const y = Math.floor((viewHeight - boxH) / 2);
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, y, boxW, boxH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 2, y + 2, boxW - 4, boxH - 4);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    setFont(24);
    ctx.fillStyle = '#ffff00';
    ctx.fillText('ЗАМЕТКИ', x + 36, y + 28);
    ctx.fillStyle = '#ffffff';
    setFont(20);
    ctx.fillText('Этот раздел пока', x + 36, y + 66);
    ctx.fillText('в разработке.', x + 36, y + 92);

    setFont(24);
    ctx.fillStyle = '#ffff00';
    const okX = x + Math.floor(boxW / 2) - 34;
    drawHeart(okX - 30, y + 122);
    ctx.fillText('OK', okX, y + 118);
  };

  const openConfirm = () => {
    if (focus !== 'list') return;
    if (CHAPTERS[selected].notice) {
      noticeOpen = true;
      confirming = false;
      playSound('select');
      return;
    }
    confirming = true;
    confirmChoice = 0;
    playSound('select');
  };

  const closeConfirm = () => {
    confirming = false;
    confirmChoice = 0;
    playSound('swing');
  };

  const launch = () => {
    const chapter = CHAPTERS[selected];
    if (!chapter.route || chapter.notice || phase !== 'menu') return;
    writeLastRoute(chapter.route);
    markChapterTransition(chapter.route);
    playSound('select', 1);
    playSound(`ch${chapter.number}`, 1);
    stopDrone();
    snapshot = document.createElement('canvas');
    snapshot.width = viewWidth;
    snapshot.height = viewHeight;
    snapshot.getContext('2d').drawImage(canvas, 0, 0);
    launchFrame = 0;
    phase = 'launch';
  };

  const navigate = direction => {
    if (confirming) return;
    const next = selected + direction;
    if (next < 0 || next >= SELECTABLE_CHAPTERS) {
      return;
    }
    selected = next;
    playSound('menumove', 0.55);
  };

  const normalizeKey = event => {
    const key = event.key;
    const code = event.code;
    if (code === 'ArrowUp' || code === 'KeyW') return 'up';
    if (code === 'ArrowDown' || code === 'KeyS') return 'down';
    if (code === 'ArrowLeft' || code === 'KeyA') return 'left';
    if (code === 'ArrowRight' || code === 'KeyD') return 'right';
    if (code === 'Enter' || code === 'Space' || code === 'KeyZ' || code === 'KeyE') return 'ok';
    if (code === 'Escape' || code === 'Backspace' || code === 'Delete' || code === 'KeyQ' || code === 'KeyC') return 'cancel';
    if (code === 'KeyM') return 'mute';
    if (['ArrowUp', 'w', 'W'].includes(key)) return 'up';
    if (['ArrowDown', 's', 'S'].includes(key)) return 'down';
    if (['ArrowLeft', 'a', 'A'].includes(key)) return 'left';
    if (['ArrowRight', 'd', 'D'].includes(key)) return 'right';
    if (['Enter', ' ', 'z', 'Z', 'e', 'E'].includes(key)) return 'ok';
    if (['Escape', 'Backspace', 'Delete', 'q', 'Q', 'c', 'C'].includes(key)) return 'cancel';
    if (['m', 'M', 'ь', 'Ь'].includes(key)) return 'mute';
    return '';
  };

  addEventListener('keydown', event => {
    if (phase !== 'menu') return;
    const target = event.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      target?.isContentEditable
    ) return;
    const key = normalizeKey(event);
    if (!key) return;
    event.preventDefault();
    if (key === 'mute') {
      toggleSound();
      return;
    }
    startDrone();

    if (noticeOpen) {
      if (key === 'ok' || key === 'cancel') {
        noticeOpen = false;
        playSound('swing');
      }
      return;
    }

    if (confirming) {
      if (key === 'left' && confirmChoice !== 0) {
        confirmChoice = 0;
        playSound('menumove', 0.55);
      } else if (key === 'right' && confirmChoice !== 1) {
        confirmChoice = 1;
        playSound('menumove', 0.55);
      } else if (key === 'cancel') {
        closeConfirm();
      } else if (key === 'ok') {
        if (confirmChoice === 0) launch();
        else closeConfirm();
      }
      return;
    }

    if (key === 'up') navigate(-1);
    else if (key === 'down') navigate(1);
    else if (key === 'ok') openConfirm();
  });

  const pointerPosition = event => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * viewWidth / rect.width,
      y: (event.clientY - rect.top) * viewHeight / rect.height
    };
  };

  canvas.addEventListener('pointerdown', event => {
    if (phase !== 'menu') return;
    event.preventDefault();
    canvas.focus();
    startDrone();
    if (noticeOpen) {
      noticeOpen = false;
      playSound('swing');
      return;
    }
    const point = pointerPosition(event);
    const soundRect = soundButtonRect();
    if (point.x >= soundRect.x && point.x <= soundRect.x + soundRect.w && point.y >= soundRect.y && point.y <= soundRect.y + soundRect.h) {
      toggleSound();
      return;
    }
    for (let index = 0; index < SELECTABLE_CHAPTERS; index += 1) {
      const y = rowY(index);
      if (point.y < y + 8 || point.y > y + 70) continue;
      if (focus !== 'list' || selected !== index) {
        focus = 'list';
        selected = index;
        confirming = false;
        playSound('menumove', 0.55);
      } else if (!confirming) {
        openConfirm();
      } else if (point.x < contentX + 450) {
        confirmChoice = 0;
        launch();
      } else {
        closeConfirm();
      }
      break;
    }
  });

  const update = () => {
    if (phase === 'menu') {
      fade += (1 - fade) * 0.06;
      slide += (0 - slide) * 0.14;
      if (Math.abs(slide) < 0.01) slide = 0;
    } else if (phase === 'launch') {
      launchFrame += 1;
      if (launchFrame >= 46) {
        phase = 'done';
        location.href = CHAPTERS[selected].route;
      }
    }
  };

  const renderLaunch = () => {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    if (!snapshot) return;
    const progress = launchFrame / 46;
    const ease = 1 - Math.pow(1 - progress, 3);
    const width = Math.max(1, viewWidth * Math.pow(0.95, launchFrame));
    const height = Math.max(1, viewHeight * Math.pow(0.99, launchFrame));
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - ease);
    ctx.drawImage(snapshot, (viewWidth - width) / 2, (viewHeight - height) / 2, width, height);
    ctx.restore();
  };

  const loop = now => {
    accumulator += Math.min(100, now - lastTime);
    lastTime = now;
    while (accumulator >= 1000 / 30) {
      update();
      accumulator -= 1000 / 30;
    }
    if (phase === 'menu') drawMenu();
    else if (phase === 'launch') renderLaunch();
    if (phase !== 'done') requestAnimationFrame(loop);
  };

  const lastRoute = readLastRoute();
  soundMuted = readSoundMuted();
  const remembered = CHAPTERS.findIndex(chapter => chapter.route === lastRoute && !chapter.notice);
  if (remembered >= 0) selected = remembered;
  resize();
  addEventListener('resize', resize, { passive: true });

  Promise.all([
    ...['heart', 'icon-0', 'icon-1', 'icon-2', 'icon-3'].map(loadImage),
    ...SOUND_NAMES.map(loadAudio),
    document.fonts ? document.fonts.load('24px DessMain') : Promise.resolve()
  ]).then(() => {
    phase = 'menu';
    canvas.focus();
    startDrone();
    requestAnimationFrame(loop);
  });
})();
