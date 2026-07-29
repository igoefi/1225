(() => {
  const game = document.querySelector("[data-rarecats-game]");
  if (!game) return;

  const stage = game.querySelector("[data-rarecats-stage]");
  const catButton = game.querySelector("[data-rarecats-cat]");
  const catImage = catButton.querySelector("img");
  const scoreNode = game.querySelector("[data-rarecats-score]");
  const windowImage = game.querySelector("[data-rarecats-window]");
  const resetButton = game.querySelector("[data-rarecats-reset]");
  const assetRoot = "../assets/images/notes/the-bite-of-1997/rarecats/";
  const cats = [
    { maxRoll: 700, file: "cat-001.gif", points: 10 },
    { maxRoll: 879, file: "cat-002.gif", points: 50 },
    { maxRoll: 959, file: "cat-005.gif", points: 250 },
    { maxRoll: 989, file: "cat-006.gif", points: 1000 },
    { maxRoll: 999, file: "cat-007.gif", points: 3000 },
  ];
  window.__ARTICLE_PRELOAD_URLS = [
    ...(window.__ARTICLE_PRELOAD_URLS || []),
    ...cats.map((cat) => `${assetRoot}${cat.file}`),
    `${assetRoot}cat-009.gif`,
    "../assets/audio/the-bite-of-1997/sprinkle.mp3",
    "../assets/audio/the-bite-of-1997/bagel_ralsei.mp3",
    "../assets/audio/the-bite-of-1997/bagel_susie.mp3",
    "../assets/audio/the-bite-of-1997/face.mp3",
  ];
  const sprinkle = new Audio("../assets/audio/the-bite-of-1997/sprinkle.mp3");
  const ralsei = new Audio("../assets/audio/the-bite-of-1997/bagel_ralsei.mp3");
  const susie = new Audio("../assets/audio/the-bite-of-1997/bagel_susie.mp3");
  const face = new Audio("../assets/audio/the-bite-of-1997/face.mp3");

  sprinkle.volume = 0.5;
  ralsei.volume = 0.5;
  susie.volume = 0.5;
  face.volume = 0.5;

  let pulls = 0;
  let score = Number.parseInt(localStorage.getItem("rarecats-points") || "0", 10);
  let x = 0;
  let y = 0;
  let horizontal = 1;
  let vertical = 1;
  let caught = false;
  let resetting = false;
  let windowHideTimer = 0;

  const updateScore = () => {
    scoreNode.textContent = String(score);
    localStorage.setItem("rarecats-points", String(score));
  };

  const playSound = (sound, rate = 1) => {
    const instance = sound.cloneNode();
    instance.volume = sound.volume;
    instance.playbackRate = rate;
    instance.play().catch(() => {});
  };

  const showPoints = (points) => {
    const toast = document.createElement("span");
    toast.className = y > 80
      ? "bite-rarecats__toast"
      : "bite-rarecats__toast bite-rarecats__toast--down";
    toast.textContent = `+${points}`;
    toast.style.left = `${x + 40}px`;
    toast.style.top = `${y + (y > 80 ? 20 : 160)}px`;
    stage.append(toast);
    window.setTimeout(() => toast.remove(), 1000);
  };

  const showWindow = () => {
    window.clearTimeout(windowHideTimer);
    const maxX = Math.max(0, stage.clientWidth - 54);
    const maxY = Math.max(0, stage.clientHeight - 178);
    windowImage.style.left = `${Math.floor(Math.random() * (maxX + 1))}px`;
    windowImage.style.top = `${Math.floor(Math.random() * (maxY + 1))}px`;
    windowImage.hidden = false;
    windowImage.classList.remove("is-leaving");
    windowImage.classList.add("is-visible");
    window.setTimeout(() => {
      windowImage.classList.remove("is-visible");
      windowImage.classList.add("is-leaving");
    }, 3000);
    windowHideTimer = window.setTimeout(() => {
      windowImage.hidden = true;
      windowImage.classList.remove("is-leaving");
    }, 5000);
  };

  const playReward = (points) => {
    if (points >= 3000) {
      playSound(ralsei, 0.8);
      playSound(ralsei, 0.81);
      playSound(sprinkle, 0.25);
    } else if (points >= 1000) {
      playSound(ralsei);
      playSound(sprinkle, 0.5);
    } else if (points >= 250) {
      playSound(susie, 1.3);
    } else if (points >= 50) {
      playSound(sprinkle, 0.95);
    } else {
      playSound(sprinkle);
    }
  };

  const updateCat = () => {
    if (!caught) {
      catButton.style.left = `${x}px`;
      catButton.style.top = `${y}px`;
    }
  };

  const summonCat = () => {
    const roll = Math.floor(Math.random() * 999) + 1;
    const cat = cats.find((candidate) => roll <= candidate.maxRoll);

    catImage.src = `${assetRoot}${cat.file}`;
    catButton.dataset.points = String(cat.points);
    catButton.classList.remove("is-caught", "is-friend");
    catButton.disabled = false;
    caught = false;
    resetting = false;

    const maxX = Math.max(0, stage.clientWidth - 200);
    const maxY = Math.max(0, stage.clientHeight - 200);
    x = Math.floor(Math.random() * (maxX + 1));
    y = Math.floor(Math.random() * (maxY + 1));
    horizontal = Math.round(Math.random()) ? 1 : -1;
    vertical = Math.round(Math.random()) ? 1 : -1;
    updateCat();
  };

  const fullReset = () => {
    catButton.classList.remove("is-friend");
    summonCat();
  };

  function hardReset() {
    if (resetting) return;
    resetting = true;
    caught = true;
    pulls = 0;
    score = 0;
    updateScore();
    catImage.src = `${assetRoot}cat-009.gif`;
    catButton.classList.remove("is-caught");
    catButton.classList.add("is-friend");
    catButton.disabled = true;
    playSound(face);
    window.setTimeout(fullReset, 500);
  }

  catButton.addEventListener("click", () => {
    if (caught || resetting) return;
    const points = Number.parseInt(catButton.dataset.points || "", 10);
    if (!Number.isInteger(points)) {
      hardReset();
      return;
    }

    pulls += 1;
    score += points;
    updateScore();
    showPoints(points);
    playReward(points);
    if (points >= 1000) showWindow();

    caught = true;
    catButton.classList.add("is-caught");
    catButton.disabled = true;
    window.setTimeout(() => {
      catButton.classList.remove("is-caught");
      if (pulls >= 6) {
        hardReset();
      } else {
        summonCat();
      }
    }, 1000);
  });

  resetButton.addEventListener("click", () => {
    pulls = 0;
    score = 0;
    updateScore();
    summonCat();
  });

  const tick = () => {
    if (!caught && !resetting) {
      const maxX = Math.max(stage.clientWidth - 130, 130);
      const maxY = Math.max(stage.clientHeight - 150, 150);

      if (x >= maxX || x <= -60) horizontal = -horizontal;
      if (x >= maxX) x = maxX;
      if (y >= maxY || y <= -65) vertical = -vertical;
      if (y >= maxY) y = maxY;

      x += horizontal;
      y += vertical;
      updateCat();
    }
    window.requestAnimationFrame(tick);
  };

  updateScore();
  summonCat();
  window.requestAnimationFrame(tick);
})();
