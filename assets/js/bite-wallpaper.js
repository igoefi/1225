(() => {
  const root = document.querySelector("[data-bite-wallpaper]");
  if (!root) return;

  const sourceRoot = "../assets/wallpapers/big-shot-pc/";
  const assetVersion = "20260729-layout3";
  const sceneWidth = 3840;
  const sceneHeight = 1080;
  const stage = document.createElement("div");
  stage.className = "bite-wallpaper__scene";
  root.append(stage);

  const objects = [
    {
      kind: "background",
      className: "bite-wallpaper__city",
    },
    {
      kind: "image",
      name: "Annoying_Dog_overworld_car",
      className: "bite-wallpaper__dog",
      x: 95,
      y: 91,
      width: 72,
      height: 76,
    },
    {
      kind: "phone",
      className: "bite-wallpaper__phone",
      x: 190,
      y: 911,
      width: 380,
      height: 338,
    },
    {
      kind: "group",
      name: "krisbanana",
      child: "162241",
      className: "bite-wallpaper__banana",
      childClassName: "bite-wallpaper__banana-cat",
      x: 221,
      y: 546,
      width: 387,
      height: 272,
      angle: 0.2,
    },
    {
      kind: "group",
      name: "boobtube",
      child: "ezgif-4acf55e5ed35eb",
      className: "bite-wallpaper__television",
      childClassName: "bite-wallpaper__television-screen",
      x: 1653,
      y: 804,
      width: 501,
      height: 489,
    },
    {
      kind: "group",
      name: "thebigshot",
      child: "Screenshot 2025-06-09 191116",
      className: "bite-wallpaper__big-shot-window",
      childClassName: "bite-wallpaper__big-shot-ad",
      x: 2715,
      y: 665,
      width: 894,
      height: 672,
      angle: -3.8,
    },
    {
      kind: "image",
      name: "queenmessage",
      className: "bite-wallpaper__queen",
      x: 2642,
      y: 300,
      width: 407,
      height: 449,
    },
    {
      kind: "image",
      name: "spamtonplush",
      className: "bite-wallpaper__plush",
      x: 1347,
      y: 262,
      width: 797,
      height: 443,
    },
    {
      kind: "image",
      name: "worms",
      className: "bite-wallpaper__worms bite-wallpaper__worms--right",
      x: 2965,
      y: 234,
      width: 380,
      height: 234,
    },
    {
      kind: "image",
      name: "98",
      className: "bite-wallpaper__deal bite-wallpaper__deal--left",
      x: 951,
      y: 520,
      width: 533,
      height: 279,
      angle: -9.3,
    },
    {
      kind: "image",
      name: "98",
      className: "bite-wallpaper__deal bite-wallpaper__deal--right",
      x: 3175,
      y: 471,
      width: 533,
      height: 279,
      angle: -0.4,
    },
    {
      kind: "clock",
      className: "bite-wallpaper__clock",
      x: 536,
      y: 1025,
      width: 260,
      height: 112,
    },
  ];
  const phoneObject = objects.find((object) => object.kind === "phone");
  const dogObject = objects.find(
    (object) => object.name === "Annoying_Dog_overworld_car",
  );

  const createImage = (name, className = "") => {
    const image = document.createElement("img");
    image.className = className;
    image.src = `${sourceRoot}images/${encodeURIComponent(name)}.png?v=${assetVersion}`;
    image.alt = "";
    image.decoding = "async";
    image.draggable = false;
    return image;
  };

  const createPhone = (className = "") => {
    const phone = document.createElement("span");
    phone.className = `bite-phone ${className}`.trim();
    return phone;
  };

  const positionObject = (element, object) => {
    element.style.left = `${object.x}px`;
    element.style.top = `${sceneHeight - object.y}px`;
    element.style.width = `${object.width}px`;
    element.style.height = `${object.height}px`;
    element.style.setProperty("--bite-object-angle", `${object.angle || 0}deg`);
  };

  const renderObject = (object) => {
    if (object.kind === "background") {
      const background = document.createElement("div");
      background.className = object.className;
      stage.append(background);
      return;
    }

    const wrapper = document.createElement("div");
    wrapper.className = `bite-wallpaper__object ${object.className}`;
    positionObject(wrapper, object);

    if (object.kind === "phone") {
      wrapper.append(createPhone("bite-phone--wallpaper"));
    } else if (object.kind === "group") {
      const group = document.createElement("span");
      group.className = "bite-wallpaper__group";
      group.append(
        createImage(object.name, "bite-wallpaper__group-frame"),
        createImage(object.child, object.childClassName),
      );
      wrapper.append(group);
    } else if (object.kind === "clock") {
      const clock = document.createElement("time");
      clock.className = "bite-wallpaper__clock-value";
      wrapper.append(clock);
    } else {
      wrapper.append(createImage(object.name, "bite-wallpaper__visual"));
    }

    stage.append(wrapper);
  };

  objects.forEach(renderObject);

  const clock = stage.querySelector(".bite-wallpaper__clock-value");
  const dog = stage.querySelector(".bite-wallpaper__dog");
  const dogVisual = dog?.querySelector(".bite-wallpaper__visual");
  let dogBounds = null;
  let dogX = null;
  let dogY = null;
  let dogDirection = 1;
  let dogVerticalDirection = 1;
  const updateClock = () => {
    if (!clock) return;
    clock.textContent = new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date());
  };
  updateClock();
  window.setInterval(updateClock, 30000);

  const resizeScene = () => {
    const scale = Math.max(
      root.clientWidth / sceneWidth,
      root.clientHeight / sceneHeight,
    );
    stage.style.setProperty("--bite-scene-scale", String(scale));

    const visibleWidth = root.clientWidth / scale;
    const visibleHeight = root.clientHeight / scale;
    const visibleLeft = (sceneWidth - visibleWidth) / 2;
    const visibleTop = (sceneHeight - visibleHeight) / 2;

    const phone = stage.querySelector(".bite-wallpaper__phone");
    if (phone && phoneObject) {
      const margin = 14 / scale;

      phone.style.left = `${visibleLeft + margin + phoneObject.width / 2}px`;
      phone.style.top = `${visibleTop + margin + phoneObject.height / 2}px`;
    }

    if (dog && dogObject) {
      const margin = 12 / scale;
      dogBounds = {
        left: visibleLeft + dogObject.width / 2 + margin,
        right:
          visibleLeft
          + visibleWidth
          - dogObject.width / 2
          - margin,
        top: visibleTop + dogObject.height / 2 + margin,
        bottom:
          visibleTop
          + visibleHeight
          - dogObject.height / 2
          - margin,
        scale,
      };
      dogX = dogX === null
        ? dogBounds.left
        : Math.min(dogBounds.right, Math.max(dogBounds.left, dogX));
      dogY = dogY === null
        ? dogBounds.top + (dogBounds.bottom - dogBounds.top) * 0.24
        : Math.min(dogBounds.bottom, Math.max(dogBounds.top, dogY));
      dog.style.left = `${dogX}px`;
      dog.style.top = `${dogY}px`;
    }
  };
  resizeScene();
  window.addEventListener("resize", resizeScene, { passive: true });

  fetch(`${sourceRoot}scene.json`)
    .then((response) => {
      if (!response.ok) throw new Error(`Wallpaper scene: ${response.status}`);
      return response.json();
    })
    .then((scene) => {
      root.dataset.sceneObjects = String((scene.objects || []).length);
      root.dataset.wallpaperSource = "scene-pkg";
    })
    .catch(() => {
      root.dataset.wallpaperSource = "local-assets";
    });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let dogLastFrame = performance.now();
  const animateDog = (timestamp) => {
    const elapsed = Math.min((timestamp - dogLastFrame) / 1000, 0.05);
    dogLastFrame = timestamp;

    if (dog && dogVisual && dogBounds && dogX !== null) {
      dogX += dogDirection * (90 / dogBounds.scale) * elapsed;
      dogY += dogVerticalDirection * (58 / dogBounds.scale) * elapsed;

      if (dogX >= dogBounds.right) {
        dogX = dogBounds.right - (dogX - dogBounds.right);
        dogDirection = -1;
      } else if (dogX <= dogBounds.left) {
        dogX = dogBounds.left + (dogBounds.left - dogX);
        dogDirection = 1;
      }

      if (dogY >= dogBounds.bottom) {
        dogY = dogBounds.bottom - (dogY - dogBounds.bottom);
        dogVerticalDirection = -1;
      } else if (dogY <= dogBounds.top) {
        dogY = dogBounds.top + (dogBounds.top - dogY);
        dogVerticalDirection = 1;
      }

      dog.style.left = `${dogX.toFixed(2)}px`;
      dog.style.top = `${dogY.toFixed(2)}px`;
      dogVisual.style.transform = dogDirection > 0
        ? "scaleX(-1)"
        : "scaleX(1)";
    }

    window.requestAnimationFrame(animateDog);
  };
  window.requestAnimationFrame(animateDog);

  let frame = 0;
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;

  const updateParallax = () => {
    currentX += (targetX - currentX) * 0.06;
    currentY += (targetY - currentY) * 0.06;
    stage.style.setProperty("--bite-parallax-x", `${currentX.toFixed(2)}px`);
    stage.style.setProperty("--bite-parallax-y", `${currentY.toFixed(2)}px`);
    frame = window.requestAnimationFrame(updateParallax);
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      targetX = (event.clientX / window.innerWidth - 0.5) * 18;
      targetY = (event.clientY / window.innerHeight - 0.5) * 12;
      if (!frame) frame = window.requestAnimationFrame(updateParallax);
    },
    { passive: true },
  );
})();
