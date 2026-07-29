(() => {
  const images = Array.from(
    document.querySelectorAll('.note-article .note-figure img:not([data-lightbox-skip])')
  );
  if (!images.length) return;

  let index = 0;
  let scale = 1;
  let x = 0;
  let y = 0;
  let drag = null;
  let suppressClickZoom = false;
  let suppressContextMenu = false;
  let opener = null;
  let openScrollX = 0;
  let openScrollY = 0;

  const overlay = document.createElement('div');
  overlay.className = 'note-lightbox';
  overlay.hidden = true;
  overlay.innerHTML = [
    '<button class="note-lightbox__locate" type="button" title="Перейти к изображению в статье" aria-label="Перейти к изображению в статье"><span class="note-lightbox__locate-icon" aria-hidden="true">⌖</span><span class="note-lightbox__locate-label">К фото в статье</span></button>',
    '<output class="note-lightbox__counter" aria-live="polite"></output>',
    '<button class="note-lightbox__close" type="button" aria-label="Закрыть">×</button>',
    '<button class="note-lightbox__nav note-lightbox__nav--prev" type="button" aria-label="Предыдущее изображение"><span>&lt;</span></button>',
    '<button class="note-lightbox__nav note-lightbox__nav--next" type="button" aria-label="Следующее изображение"><span>&gt;</span></button>',
    '<div class="note-lightbox__stage"><img class="note-lightbox__image" alt=""></div>',
    '<div class="note-lightbox__tools">',
    '<button type="button" data-lightbox-action="zoom-out">−</button>',
    '<button type="button" data-lightbox-action="reset">100%</button>',
    '<button type="button" data-lightbox-action="zoom-in">+</button>',
    '</div>'
  ].join('');
  document.body.appendChild(overlay);

  const stage = overlay.querySelector('.note-lightbox__stage');
  const image = overlay.querySelector('.note-lightbox__image');
  const counter = overlay.querySelector('.note-lightbox__counter');
  const locateButton = overlay.querySelector('.note-lightbox__locate');
  const closeButton = overlay.querySelector('.note-lightbox__close');
  const prevButton = overlay.querySelector('.note-lightbox__nav--prev');
  const nextButton = overlay.querySelector('.note-lightbox__nav--next');
  const zoomValueButton = overlay.querySelector('[data-lightbox-action="reset"]');

  const clampScale = value => Math.max(1, Math.min(6, value));

  const render = () => {
    image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    overlay.classList.toggle('is-zoomed', scale > 1);
    zoomValueButton.textContent = `${Math.round(scale * 100)}%`;
  };

  const resetView = () => {
    scale = 1;
    x = 0;
    y = 0;
    render();
  };

  const show = nextIndex => {
    index = (nextIndex + images.length) % images.length;
    const source = images[index];
    image.src = source.currentSrc || source.src;
    image.alt = source.alt || '';
    counter.textContent = `${index + 1} / ${images.length}`;
    resetView();
  };

  const open = nextIndex => {
    opener = images[nextIndex];
    openScrollX = window.scrollX;
    openScrollY = window.scrollY;
    show(nextIndex);
    overlay.hidden = false;
    document.body.classList.add('note-lightbox-open');
    closeButton.focus();
  };

  const close = (restoreReadingPosition = true) => {
    overlay.hidden = true;
    document.body.classList.remove('note-lightbox-open');
    if (!restoreReadingPosition) return;
    window.scrollTo(openScrollX, openScrollY);
    opener?.focus({ preventScroll: true });
  };

  const locateInArticle = () => {
    const target = images[index];
    close(false);
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.focus({ preventScroll: true });
  };

  const zoom = delta => {
    scale = clampScale(scale + delta);
    if (scale === 1) {
      x = 0;
      y = 0;
    }
    render();
  };

  const isImagePoint = event => {
    const rect = image.getBoundingClientRect();
    return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
  };

  images.forEach((img, imgIndex) => {
    img.tabIndex = 0;
    img.addEventListener('click', () => open(imgIndex));
    img.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      open(imgIndex);
    });
  });

  closeButton.addEventListener('click', close);
  locateButton.addEventListener('click', locateInArticle);
  prevButton.addEventListener('click', () => show(index - 1));
  nextButton.addEventListener('click', () => show(index + 1));
  image.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    if (suppressClickZoom) return;
    zoom(0.5);
  });

  stage.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    if (suppressClickZoom || !isImagePoint(event)) return;
    zoom(0.5);
  });

  stage.addEventListener('contextmenu', event => {
    if (!suppressContextMenu) return;
    event.preventDefault();
    event.stopPropagation();
    suppressContextMenu = false;
  });

  overlay.addEventListener('click', event => {
    if (event.target === overlay) close();
  });

  overlay.querySelector('.note-lightbox__tools').addEventListener('click', event => {
    const button = event.target.closest('[data-lightbox-action]');
    if (!button) return;
    const action = button.getAttribute('data-lightbox-action');
    if (action === 'zoom-in') zoom(0.5);
    else if (action === 'zoom-out') zoom(-0.5);
    else resetView();
  });

  stage.addEventListener('wheel', event => {
    event.preventDefault();
    zoom(event.deltaY < 0 ? 0.35 : -0.35);
  }, { passive: false });

  stage.addEventListener('pointerdown', event => {
    if (scale <= 1) return;
    drag = { id: event.pointerId, button: event.button, startX: event.clientX, startY: event.clientY, x, y, moved: false };
    stage.setPointerCapture(event.pointerId);
  });

  stage.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    x = drag.x + event.clientX - drag.startX;
    y = drag.y + event.clientY - drag.startY;
    if (Math.abs(event.clientX - drag.startX) > 3 || Math.abs(event.clientY - drag.startY) > 3) drag.moved = true;
    if (drag.moved && drag.button === 2) suppressContextMenu = true;
    render();
  });

  stage.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) return;
    suppressClickZoom = drag.moved;
    if (drag.moved && drag.button === 2) suppressContextMenu = true;
    drag = null;
    if (suppressClickZoom) setTimeout(() => { suppressClickZoom = false; }, 0);
  });

  stage.addEventListener('pointercancel', () => {
    drag = null;
  });

  addEventListener('keydown', event => {
    if (overlay.hidden) return;
    if (event.key === 'Escape') close();
    else if (event.key === 'ArrowLeft') show(index - 1);
    else if (event.key === 'ArrowRight') show(index + 1);
    else if (event.key === '+' || event.key === '=') zoom(0.5);
    else if (event.key === '-' || event.key === '_') zoom(-0.5);
    else if (event.key === '0') resetView();
  });
})();
