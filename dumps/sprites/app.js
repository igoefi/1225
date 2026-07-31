(function () {
  'use strict';

  var DATASETS = {
    1: window.__SPRITE_COMPARE_CH1,
    2: window.__SPRITE_COMPARE_CH2,
    3: window.__SPRITE_COMPARE_CH3,
    4: window.__SPRITE_COMPARE_CH4,
    5: window.__SPRITE_COMPARE_CH5
  };
  var currentChapter = 5;
  var activeTeam = '';
  var hiddenTeamColumns = {};
  var data = DATASETS[currentChapter] || { chapter: currentChapter, objects: [], teams: [] };
  var objectInfo = {};
  var renderFrame = 0;
  var sheetImageCache = {};
  var sheetObserver = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          sheetObserver.unobserve(entry.target);
          drawSheetCanvas(entry.target);
        });
      }, { rootMargin: '320px 0px' })
    : null;

  var query = document.getElementById('query');
  var clearQuery = document.getElementById('clearQuery');
  var count = document.getElementById('count');
  var activeFilterLabel = document.getElementById('activeFilter');
  var rows = document.getElementById('rows');
  var headerRow = document.getElementById('headerRow');
  var spriteTable = document.getElementById('spriteTable');
  var chapterSelect = document.getElementById('spriteChapter');
  var heroChapter = document.getElementById('heroChapter');
  var wallpaperToggle = document.getElementById('wallpaperToggle');
  var coverageFilters = document.getElementById('coverageFilters');
  var resetFilters = document.getElementById('resetFilters');
  var teamCoverage = document.getElementById('teamCoverage');
  var previewDialog = document.getElementById('previewDialog');
  var previewName = document.getElementById('previewName');
  var previewGrid = document.getElementById('previewGrid');
  var previewSummary = document.getElementById('previewSummary');
  var dialogClose = document.getElementById('dialogClose');

  var CHAPTER_KEY = 'sprite-compare-chapter-v1';
  var TEAM_KEY = 'sprite-compare-team-filter-v2';
  var WALLPAPER_KEY = 'sprite-compare-wallpaper-dim-v1';

  function queryStoreKey() {
    return 'sprite-compare-ch' + currentChapter + '-query-v1';
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function assetPath(side, file) {
    return '../../assets/images/sprite-compare/ch' + data.chapter + '/' +
      encodeURIComponent(side) + '/' + encodeURIComponent(file);
  }

  function teamBySide(side) {
    return data.teams.find(function (team) { return team.side === side; });
  }

  function filesFor(team, object) {
    return team && team.sprites && team.sprites[object] ? team.sprites[object] : [];
  }

  function metaFor(team, object) {
    return team && team.meta && team.meta[object]
      ? team.meta[object]
      : { frames: filesFor(team, object).length, width: 0, height: 0, mixedSize: false, bytes: 0, dimensions: [] };
  }

  function frameCount(team, object) {
    var meta = metaFor(team, object);
    return meta.sheetFrames || filesFor(team, object).length;
  }

  function isSheet(meta) {
    return Boolean(meta.sheetFrames && meta.sheetFrames > 1);
  }

  function formatBytes(bytes) {
    if (!bytes) return '0 Б';
    if (bytes < 1024) return bytes + ' Б';
    if (bytes < 1048576) return Math.round(bytes / 1024) + ' КБ';
    return (bytes / 1048576).toFixed(1).replace('.', ',') + ' МБ';
  }

  function frameDimensions(meta, index) {
    if (isSheet(meta)) return meta.frameWidth + ' × ' + meta.frameHeight;
    var dimensions = meta.dimensions && meta.dimensions[index];
    var width = dimensions ? dimensions[0] : meta.width;
    var height = dimensions ? dimensions[1] : meta.height;
    return width && height ? width + ' × ' + height : '—';
  }

  function frameBytes(meta, index) {
    return meta.sizes && meta.sizes[index] ? meta.sizes[index] : meta.bytes;
  }

  function frameBytesLabel(meta, index) {
    return isSheet(meta) ? 'лист ' + formatBytes(meta.bytes) : formatBytes(frameBytes(meta, index));
  }

  function loadSheetImage(path) {
    if (!sheetImageCache[path]) {
      sheetImageCache[path] = new Promise(function (resolve, reject) {
        var image = new Image();
        image.onload = function () { resolve(image); };
        image.onerror = reject;
        image.src = path;
      });
    }
    return sheetImageCache[path];
  }

  function drawSheetCanvas(canvas) {
    var path = canvas.dataset.sheetSrc;
    var frame = Number(canvas.dataset.sheetFrame) || 0;
    var frameWidth = Number(canvas.dataset.sheetWidth);
    var frameHeight = Number(canvas.dataset.sheetHeight);
    canvas.dataset.sheetHydrated = 'true';
    return loadSheetImage(path).then(function (image) {
      if (canvas.dataset.sheetSrc !== path || Number(canvas.dataset.sheetFrame) !== frame) return;
      var context = canvas.getContext('2d');
      context.imageSmoothingEnabled = false;
      context.clearRect(0, 0, frameWidth, frameHeight);
      context.drawImage(
        image,
        frame * frameWidth, 0, frameWidth, frameHeight,
        0, 0, frameWidth, frameHeight
      );
      canvas.classList.remove('media-error');
    }).catch(function () {
      canvas.classList.add('media-error');
    });
  }

  function hydrateSheetCanvases(root, immediate) {
    root.querySelectorAll('canvas[data-sheet-src]').forEach(function (canvas) {
      if (immediate || !sheetObserver) drawSheetCanvas(canvas);
      else sheetObserver.observe(canvas);
    });
  }

  function mediaHtml(team, object, index, modal) {
    var files = filesFor(team, object);
    var meta = metaFor(team, object);
    var path = assetPath(team.side, files[isSheet(meta) ? 0 : index]);
    var label = object + ' — ' + team.name + ', кадр ' + (index + 1);
    var dimensions = meta.dimensions && meta.dimensions[index];
    var mediaWidth = isSheet(meta) ? meta.frameWidth : (dimensions ? dimensions[0] : meta.width);
    var mediaHeight = isSheet(meta) ? meta.frameHeight : (dimensions ? dimensions[1] : meta.height);
    var zoomAttributes = modal
      ? ' data-zoom-name="' + escapeHtml(label) +
        '" title="Колёсико — масштаб, ЛКМ — перемещение"'
      : '';
    if (isSheet(meta)) {
      return '<canvas class="sprite-media sheet-frame" width="' + meta.frameWidth +
        '" height="' + meta.frameHeight + '" data-sheet-src="' + path +
        '" data-sheet-frame="' + index + '" data-sheet-width="' + meta.frameWidth +
        '" data-sheet-height="' + meta.frameHeight + '" data-media-width="' + mediaWidth +
        '" data-media-height="' + mediaHeight + '" draggable="false"' + zoomAttributes +
        ' role="img" aria-label="' + escapeHtml(label) + '"></canvas>';
    }
    return '<img class="sprite-media" src="' + path + '" draggable="false" data-media-width="' + mediaWidth +
      '" data-media-height="' + mediaHeight + '" alt="' +
      (modal ? escapeHtml(label) : '') + '"' + zoomAttributes +
      (modal ? '' : ' loading="lazy" decoding="async"') + '>';
  }

  function downloadControlHtml(team, object, index) {
    var files = filesFor(team, object);
    var meta = metaFor(team, object);
    if (isSheet(meta)) {
      return '<button class="download download-frame" type="button" title="Скачать текущий кадр PNG" ' +
        'aria-label="Скачать текущий кадр PNG">↓</button>';
    }
    var path = assetPath(team.side, files[index]);
    return '<a class="download" href="' + path + '" download="' + escapeHtml(files[index]) +
      '" title="Скачать PNG" aria-label="Скачать PNG">↓</a>';
  }

  function setWallpaperDim(dimmed, saveChoice) {
    document.documentElement.classList.toggle('wallpaper-dim', dimmed);
    wallpaperToggle.setAttribute('aria-pressed', dimmed ? 'true' : 'false');
    wallpaperToggle.textContent = dimmed ? 'Убрать затемнение' : 'Затемнить обои';
    if (saveChoice) {
      try { localStorage.setItem(WALLPAPER_KEY, dimmed ? '1' : '0'); } catch (_) {}
    }
  }

  function buildObjectInfo() {
    objectInfo = {};
    data.objects.forEach(function (object) {
      var present = 0;
      var animated = false;
      var maxFiles = 0;
      data.teams.forEach(function (team) {
        var files = filesFor(team, object);
        var frames = frameCount(team, object);
        if (files.length) present += 1;
        if (frames > 1) animated = true;
        maxFiles = Math.max(maxFiles, frames);
      });
      objectInfo[object] = {
        present: present,
        full: present === data.teams.length,
        animated: animated,
        maxFiles: maxFiles
      };
    });
  }

  function filteredBaseObjects() {
    var needle = query.value.trim().toLowerCase();
    return data.objects.filter(function (object) {
      if (needle && object.toLowerCase().indexOf(needle) === -1) return false;
      return true;
    });
  }

  function updateFilterControls(baseObjects) {
    coverageFilters.innerHTML = data.teams.map(function (team) {
      var available = baseObjects.filter(function (object) {
        return filesFor(team, object).length > 0;
      }).length;
      var selected = !hiddenTeamColumns[team.side];
      return '<button class="filter-button team-filter team-' + escapeHtml(team.side) +
        (selected ? ' current' : '') + '" type="button" data-team-column="' +
        escapeHtml(team.side) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        escapeHtml(team.name) + '<span>' + available.toLocaleString('ru-RU') + '</span></button>';
    }).join('');

    var labels = [];
    if (activeTeam) {
      var selectedTeam = teamBySide(activeTeam);
      if (selectedTeam) labels.push(selectedTeam.name);
    }
    activeFilterLabel.textContent = labels.length ? labels.join(' · ') : '';
    resetFilters.disabled = !query.value && !activeTeam && !Object.keys(hiddenTeamColumns).length;
  }

  function renderCoverage() {
    teamCoverage.innerHTML = data.teams.map(function (team) {
      var available = Object.keys(team.sprites || {}).length;
      var percent = data.objects.length ? Math.round(available / data.objects.length * 100) : 0;
      var selected = team.side === activeTeam;
      return '<button class="team-coverage team-' + escapeHtml(team.side) + (selected ? ' selected' : '') +
        '" type="button" data-team-filter="' + escapeHtml(team.side) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        '<span class="team-coverage-name">' + escapeHtml(team.name) + '</span>' +
        '<span class="team-coverage-count"><b>' + available.toLocaleString('ru-RU') + '</b> / ' +
          data.objects.length.toLocaleString('ru-RU') + '</span>' +
        '<span class="team-coverage-percent">' + percent + '%</span>' +
        '<span class="coverage-meter" aria-hidden="true"><span style="width:' + percent + '%"></span></span>' +
      '</button>';
    }).join('');
  }

  function viewerHtml(team, object) {
    var files = filesFor(team, object);
    if (!files.length) {
      return '<div class="missing"><span aria-hidden="true">—</span><small>НЕТ ФАЙЛА</small></div>';
    }

    var meta = metaFor(team, object);
    var frames = frameCount(team, object);
    var hasFrames = frames > 1;
    return '<div class="sprite-viewer" data-object="' + escapeHtml(object) +
      '" data-team-side="' + escapeHtml(team.side) +
      '" data-files="' + escapeHtml(JSON.stringify(files)) + '" data-frame-count="' + frames + '" data-frame="0">' +
      '<button class="sprite-open" type="button" title="Увеличить и сравнить" aria-label="Увеличить и сравнить ' + escapeHtml(object) + '">' +
        mediaHtml(team, object, 0, false) +
        '<span class="open-cue" aria-hidden="true">&#128269;&#xfe0e;</span>' +
      '</button>' +
      '<div class="sprite-spec">' +
        '<span class="sprite-dimensions">' + frameDimensions(meta, 0) + ' px</span>' +
        '<span class="sprite-bytes">' + frameBytesLabel(meta, 0) + '</span>' +
      '</div>' +
      '<div class="sprite-footer">' +
        '<button class="frame-button frame-prev" type="button" title="Предыдущий кадр" aria-label="Предыдущий кадр"' +
          (hasFrames ? '' : ' disabled') + '>‹</button>' +
        '<span class="frame-status">' + (hasFrames ? '1 / ' + frames : '1 кадр') + '</span>' +
        '<button class="frame-button frame-next" type="button" title="Следующий кадр" aria-label="Следующий кадр"' +
          (hasFrames ? '' : ' disabled') + '>›</button>' +
        downloadControlHtml(team, object, 0) +
      '</div>' +
    '</div>';
  }

  function render() {
    var baseObjects = filteredBaseObjects();
    var selectedTeam = activeTeam ? teamBySide(activeTeam) : null;
    var filtered = baseObjects.filter(function (object) {
      return !selectedTeam || filesFor(selectedTeam, object).length > 0;
    });
    var visibleTeamCount = data.teams.filter(function (team) {
      return !hiddenTeamColumns[team.side];
    }).length;
    spriteTable.dataset.visibleTeams = String(visibleTeamCount);
    spriteTable.style.setProperty('--visible-team-count', visibleTeamCount || 1);
    updateFilterControls(baseObjects);
    renderCoverage();

    count.innerHTML = 'Показано <b>' + filtered.length.toLocaleString('ru-RU') +
      '</b> из ' + data.objects.length.toLocaleString('ru-RU');

    if (!filtered.length) {
      rows.innerHTML = '<tr><td class="empty" colspan="' + (visibleTeamCount + 1) +
        '"><strong>Ничего не найдено</strong><span>Измените поиск или фильтр.</span></td></tr>';
      return;
    }

    if (sheetObserver) sheetObserver.disconnect();
    rows.innerHTML = filtered.map(function (object) {
      var info = objectInfo[object];
      var teamCells = data.teams.filter(function (team) {
        return !hiddenTeamColumns[team.side];
      }).map(function (team) {
        return '<td class="team-cell team-' + escapeHtml(team.side) + '" data-label="' + escapeHtml(team.name) + '">' +
          viewerHtml(team, object) +
        '</td>';
      }).join('');
      return '<tr>' +
        '<th class="object-cell" scope="row">' +
          '<code class="sprite-id">' + escapeHtml(object) + '</code>' +
          '<div class="resource-flags">' +
            '<span class="coverage-badge ' + (info.full ? 'full' : 'partial') + '">' +
              info.present + ' / ' + data.teams.length + '</span>' +
            (info.animated ? '<span class="frame-badge">КАДРЫ × ' + info.maxFiles + '</span>' : '') +
          '</div>' +
        '</th>' +
        teamCells +
      '</tr>';
    }).join('');
    hydrateSheetCanvases(rows, false);
  }

  function scheduleRender() {
    if (renderFrame) cancelAnimationFrame(renderFrame);
    renderFrame = requestAnimationFrame(function () {
      renderFrame = 0;
      render();
    });
  }

  function viewerFiles(viewer) {
    try { return JSON.parse(viewer.dataset.files); } catch (_) { return []; }
  }

  function setFrame(viewer, nextIndex) {
    var files = viewerFiles(viewer);
    if (!files.length) return;
    var team = teamBySide(viewer.dataset.teamSide);
    var meta = metaFor(team, viewer.dataset.object);
    var frames = frameCount(team, viewer.dataset.object);
    var index = (nextIndex + frames) % frames;
    var path = assetPath(viewer.dataset.teamSide, files[isSheet(meta) ? 0 : index]);
    viewer.dataset.frame = String(index);
    var media = viewer.querySelector('.sprite-media');
    if (isSheet(meta)) {
      media.dataset.sheetFrame = String(index);
      media.dataset.zoomName = viewer.dataset.object + ' — ' + team.name + ', кадр ' + (index + 1);
      media.setAttribute('aria-label', media.dataset.zoomName);
      if (media.dataset.sheetHydrated === 'true') drawSheetCanvas(media);
    } else {
      media.src = path;
      var dimensions = meta.dimensions && meta.dimensions[index];
      media.dataset.mediaWidth = dimensions ? dimensions[0] : meta.width;
      media.dataset.mediaHeight = dimensions ? dimensions[1] : meta.height;
      media.dataset.zoomName = viewer.dataset.object + ' — ' + team.name + ', кадр ' + (index + 1);
      media.setAttribute('aria-label', media.dataset.zoomName);
    }
    viewer.querySelector('.frame-status').textContent = frames > 1
      ? (index + 1) + ' / ' + frames
      : '1 кадр';
    var dimensions = viewer.querySelector('.sprite-dimensions');
    if (dimensions) dimensions.textContent = frameDimensions(meta, index) + ' px';
    var bytes = viewer.querySelector('.sprite-bytes');
    if (bytes) bytes.textContent = frameBytesLabel(meta, index);
    var download = viewer.querySelector('.download');
    if (!isSheet(meta)) {
      download.href = path;
      download.download = files[index];
    }
    applyViewerZoom(viewer, Number(viewer.querySelector('.modal-stage')?.dataset.zoom) || 1);
  }

  function applyViewerZoom(viewer, zoom, focus) {
    var stage = viewer.querySelector('.modal-stage');
    var media = viewer.querySelector('.sprite-media');
    var reset = viewer.querySelector('.zoom-reset');
    if (!stage || !media || !reset) return;
    var width = Number(media.dataset.mediaWidth) || 1;
    var height = Number(media.dataset.mediaHeight) || 1;
    var nextZoom = Math.max(1, Math.min(8, zoom));
    var stageStyle = window.getComputedStyle(stage);
    var availableWidth = stage.clientWidth -
      (parseFloat(stageStyle.paddingLeft) || 0) -
      (parseFloat(stageStyle.paddingRight) || 0);
    var availableHeight = stage.clientHeight -
      (parseFloat(stageStyle.paddingTop) || 0) -
      (parseFloat(stageStyle.paddingBottom) || 0);
    stage.dataset.zoom = String(nextZoom);
    stage.classList.toggle('zoomed', nextZoom > 1);
    stage.classList.toggle('zoom-max', nextZoom >= 8);
    stage.classList.toggle('zoom-overflow-x', width * nextZoom > availableWidth);
    stage.classList.toggle('zoom-overflow-y', height * nextZoom > availableHeight);
    media.style.width = nextZoom > 1 ? (width * nextZoom) + 'px' : '';
    media.style.height = nextZoom > 1 ? (height * nextZoom) + 'px' : '';
    reset.disabled = nextZoom === 1;
    reset.setAttribute('aria-label', 'Сбросить масштаб ' +
      (reset.dataset.resetName || viewer.dataset.object));
    if (nextZoom === 1) {
      stage.scrollLeft = 0;
      stage.scrollTop = 0;
    } else if (focus) {
      stage.scrollLeft = media.offsetLeft + focus.x * media.offsetWidth - focus.stageX;
      stage.scrollTop = media.offsetTop + focus.y * media.offsetHeight - focus.stageY;
    }
    var canPan = stage.classList.contains('zoom-overflow-x') ||
      stage.classList.contains('zoom-overflow-y');
    media.title = canPan
      ? 'Колёсико — масштаб, зажмите ЛКМ для перемещения'
      : 'Колёсико — масштаб';
    media.setAttribute('aria-label', media.dataset.zoomName || viewer.dataset.object);
  }

  function pointerZoomFocus(viewer, event) {
    var stage = viewer.querySelector('.modal-stage');
    var media = viewer.querySelector('.sprite-media');
    if (!stage || !media) return null;
    var stageRect = stage.getBoundingClientRect();
    var mediaRect = media.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - mediaRect.left) / mediaRect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - mediaRect.top) / mediaRect.height)),
      stageX: event.clientX - stageRect.left,
      stageY: event.clientY - stageRect.top
    };
  }

  function downloadSheetFrame(viewer) {
    var canvas = viewer.querySelector('canvas[data-sheet-src]');
    if (!canvas) return;
    var object = viewer.dataset.object;
    var frame = Number(viewer.dataset.frame) || 0;
    drawSheetCanvas(canvas).then(function () {
      canvas.toBlob(function (blob) {
        if (!blob) return;
        var href = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = href;
        link.download = object + '_' + frame + '.png';
        link.click();
        setTimeout(function () { URL.revokeObjectURL(href); }, 0);
      }, 'image/png');
    });
  }

  function previewPanelHtml(team, object, initialFrame) {
    var files = filesFor(team, object);
    if (!files.length) {
      return '<section class="preview-team team-' + escapeHtml(team.side) + ' is-missing">' +
        '<h2>' + escapeHtml(team.name) + '</h2>' +
        '<div class="preview-missing"><span>—</span><small>НЕТ ФАЙЛА</small></div>' +
      '</section>';
    }

    var meta = metaFor(team, object);
    var frames = frameCount(team, object);
    var index = Math.max(0, Math.min(initialFrame || 0, frames - 1));
    var hasFrames = frames > 1;
    return '<section class="preview-team team-' + escapeHtml(team.side) + '">' +
      '<h2>' + escapeHtml(team.name) + '</h2>' +
      '<div class="modal-viewer" data-object="' + escapeHtml(object) +
        '" data-team-side="' + escapeHtml(team.side) +
        '" data-files="' + escapeHtml(JSON.stringify(files)) + '" data-frame-count="' + frames +
        '" data-frame="' + index + '">' +
        '<div class="modal-stage-shell">' +
          '<div class="modal-stage">' +
            mediaHtml(team, object, index, true) +
          '</div>' +
          '<button class="zoom-reset" type="button" data-reset-name="' +
            escapeHtml(object + ' — ' + team.name) +
            '" title="Сбросить масштаб" aria-label="Сбросить масштаб ' +
            escapeHtml(object + ' — ' + team.name) + '" disabled>' +
            '<span aria-hidden="true">&#8634;</span>' +
          '</button>' +
        '</div>' +
        '<div class="modal-spec">' +
          '<span class="sprite-dimensions">' + frameDimensions(meta, index) + ' px</span>' +
          '<span class="sprite-bytes">' + frameBytesLabel(meta, index) + '</span>' +
        '</div>' +
        '<div class="modal-controls">' +
          '<button class="frame-button frame-prev" type="button" title="Предыдущий кадр" aria-label="Предыдущий кадр"' +
            (hasFrames ? '' : ' disabled') + '>‹</button>' +
          '<span class="frame-status">' + (hasFrames ? (index + 1) + ' / ' + frames : '1 кадр') + '</span>' +
          '<button class="frame-button frame-next" type="button" title="Следующий кадр" aria-label="Следующий кадр"' +
            (hasFrames ? '' : ' disabled') + '>›</button>' +
          downloadControlHtml(team, object, index) +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function openPreview(sourceViewer) {
    var object = sourceViewer.dataset.object;
    var sourceSide = sourceViewer.dataset.teamSide;
    var sourceFrame = Number(sourceViewer.dataset.frame) || 0;
    var present = objectInfo[object].present;
    previewName.textContent = object;
    previewGrid.innerHTML = data.teams.map(function (team) {
      return previewPanelHtml(team, object, team.side === sourceSide ? sourceFrame : 0);
    }).join('');
    hydrateSheetCanvases(previewGrid, true);
    previewSummary.innerHTML = '<span>ГЛАВА ' + data.chapter + '</span><span>Наличие: <b>' +
      present + ' / ' + data.teams.length + '</b></span>';
    if (typeof previewDialog.showModal === 'function') previewDialog.showModal();
  }

  function rebuildHeader() {
    headerRow.querySelectorAll('.team-header').forEach(function (header) {
      header.remove();
    });
    data.teams.forEach(function (team) {
      if (hiddenTeamColumns[team.side]) return;
      var available = Object.keys(team.sprites || {}).length;
      headerRow.insertAdjacentHTML('beforeend',
        '<th class="team-header team-' + escapeHtml(team.side) + '" scope="col">' +
          '<span>' + escapeHtml(team.name) + '</span>' +
          '<small>' + available.toLocaleString('ru-RU') + ' ресурсов</small>' +
        '</th>');
    });
  }

  function activateChapter(value, restoreQuery) {
    var nextChapter = Number(value);
    if (!DATASETS[nextChapter]) return;
    currentChapter = nextChapter;
    data = DATASETS[nextChapter];
    hiddenTeamColumns = {};
    chapterSelect.value = String(nextChapter);
    heroChapter.textContent = 'ГЛАВА ' + nextChapter;
    document.title = 'Сравнение спрайтов — DELTARUNE, глава ' + nextChapter;
    document.documentElement.style.setProperty('--team-count', data.teams.length);
    if (activeTeam && !teamBySide(activeTeam)) {
      activeTeam = '';
      try { localStorage.removeItem(TEAM_KEY); } catch (_) {}
    }
    buildObjectInfo();
    rebuildHeader();
    if (restoreQuery) {
      try { query.value = localStorage.getItem(queryStoreKey()) || ''; } catch (_) { query.value = ''; }
    }
    render();
  }

  rows.addEventListener('click', function (event) {
    var viewer = event.target.closest('.sprite-viewer');
    if (!viewer) return;
    if (event.target.closest('.download-frame')) downloadSheetFrame(viewer);
    else if (event.target.closest('.frame-prev')) setFrame(viewer, Number(viewer.dataset.frame) - 1);
    else if (event.target.closest('.frame-next')) setFrame(viewer, Number(viewer.dataset.frame) + 1);
    else if (event.target.closest('.sprite-open')) openPreview(viewer);
  });

  var spritePan = null;
  var wheelZoomState = new WeakMap();
  var touchTapState = new WeakMap();

  function handleTouchDoubleTap(event, moved) {
    if (event.pointerType !== 'touch' || event.isPrimary === false) return;
    var media = event.target.closest('.sprite-media');
    if (!media) return;
    var viewer = media.closest('.modal-viewer');
    var stage = viewer && viewer.querySelector('.modal-stage');
    if (!stage) return;
    if (moved) {
      touchTapState.delete(viewer);
      return;
    }

    var previous = touchTapState.get(viewer);
    var current = {
      time: event.timeStamp,
      x: event.clientX,
      y: event.clientY
    };
    var isDoubleTap = previous &&
      current.time - previous.time <= 350 &&
      Math.hypot(current.x - previous.x, current.y - previous.y) <= 36;

    if (!isDoubleTap) {
      touchTapState.set(viewer, current);
      return;
    }

    touchTapState.delete(viewer);
    event.preventDefault();
    var currentZoom = Number(stage.dataset.zoom) || 1;
    var nextZoom = Math.min(8, currentZoom * 2);
    if (nextZoom !== currentZoom) {
      applyViewerZoom(viewer, nextZoom, pointerZoomFocus(viewer, event));
    }
  }

  previewGrid.addEventListener('pointerdown', function (event) {
    var media = event.target.closest('.sprite-media');
    if (!media || event.button !== 0) return;
    var viewer = media.closest('.modal-viewer');
    var stage = viewer && viewer.querySelector('.modal-stage');
    if (!stage ||
      (stage.scrollWidth <= stage.clientWidth && stage.scrollHeight <= stage.clientHeight)) return;
    spritePan = {
      pointerId: event.pointerId,
      media: media,
      stage: stage,
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: stage.scrollLeft,
      startScrollTop: stage.scrollTop,
      moved: false
    };
    media.setPointerCapture(event.pointerId);
    event.preventDefault();
  });

  previewGrid.addEventListener('pointermove', function (event) {
    if (!spritePan || spritePan.pointerId !== event.pointerId) return;
    var deltaX = event.clientX - spritePan.startX;
    var deltaY = event.clientY - spritePan.startY;
    if (!spritePan.moved && Math.hypot(deltaX, deltaY) >= 4) {
      spritePan.moved = true;
      spritePan.stage.classList.add('is-panning');
    }
    if (!spritePan.moved) return;
    spritePan.stage.scrollLeft = spritePan.startScrollLeft - deltaX;
    spritePan.stage.scrollTop = spritePan.startScrollTop - deltaY;
    event.preventDefault();
  });

  function finishSpritePan(event) {
    if (!spritePan || spritePan.pointerId !== event.pointerId) return;
    var finishedPan = spritePan;
    spritePan = null;
    finishedPan.stage.classList.remove('is-panning');
    if (finishedPan.media.hasPointerCapture(event.pointerId)) {
      finishedPan.media.releasePointerCapture(event.pointerId);
    }
  }

  previewGrid.addEventListener('pointerup', function (event) {
    var moved = Boolean(spritePan &&
      spritePan.pointerId === event.pointerId &&
      spritePan.moved);
    handleTouchDoubleTap(event, moved);
    finishSpritePan(event);
  });
  previewGrid.addEventListener('pointercancel', finishSpritePan);
  previewGrid.addEventListener('lostpointercapture', finishSpritePan);
  previewGrid.addEventListener('dragstart', function (event) {
    if (event.target.closest('.sprite-media')) event.preventDefault();
  });

  previewGrid.addEventListener('wheel', function (event) {
    var media = event.target.closest('.sprite-media');
    if (!media || !event.deltaY) return;
    var viewer = media.closest('.modal-viewer');
    var stage = viewer && viewer.querySelector('.modal-stage');
    if (!stage) return;
    event.preventDefault();

    var direction = event.deltaY < 0 ? -1 : 1;
    var multiplier = event.deltaMode === 1
      ? 16
      : (event.deltaMode === 2 ? stage.clientHeight : 1);
    var state = wheelZoomState.get(viewer) || { amount: 0, direction: direction };
    if (state.direction !== direction) state.amount = 0;
    state.direction = direction;
    state.amount += Math.abs(event.deltaY * multiplier);
    wheelZoomState.set(viewer, state);
    if (state.amount < 50) return;
    state.amount = 0;

    var currentZoom = Number(stage.dataset.zoom) || 1;
    var nextZoom = direction < 0
      ? Math.min(8, currentZoom * 2)
      : Math.max(1, currentZoom / 2);
    if (nextZoom === currentZoom) return;
    applyViewerZoom(viewer, nextZoom, pointerZoomFocus(viewer, event));
  }, { passive: false });

  previewGrid.addEventListener('click', function (event) {
    var viewer = event.target.closest('.modal-viewer');
    if (!viewer) return;
    var zoomReset = event.target.closest('.zoom-reset');
    if (event.target.closest('.download-frame')) {
      downloadSheetFrame(viewer);
    } else if (zoomReset) {
      applyViewerZoom(viewer, 1);
    } else if (event.target.closest('.frame-prev')) setFrame(viewer, Number(viewer.dataset.frame) - 1);
    else if (event.target.closest('.frame-next')) setFrame(viewer, Number(viewer.dataset.frame) + 1);
  });

  query.addEventListener('input', function () {
    scheduleRender();
    try { localStorage.setItem(queryStoreKey(), query.value); } catch (_) {}
  });

  clearQuery.addEventListener('click', function () {
    query.value = '';
    render();
    query.focus();
    try { localStorage.removeItem(queryStoreKey()); } catch (_) {}
  });

  coverageFilters.addEventListener('click', function (event) {
    var button = event.target.closest('[data-team-column]');
    if (!button) return;
    var side = button.dataset.teamColumn;
    var visibleCount = data.teams.filter(function (team) {
      return !hiddenTeamColumns[team.side];
    }).length;
    if (!hiddenTeamColumns[side] && visibleCount === 1) return;
    if (hiddenTeamColumns[side]) delete hiddenTeamColumns[side];
    else {
      hiddenTeamColumns[side] = true;
      if (activeTeam === side) {
        activeTeam = '';
        try { localStorage.removeItem(TEAM_KEY); } catch (_) {}
      }
    }
    rebuildHeader();
    render();
  });

  teamCoverage.addEventListener('click', function (event) {
    var button = event.target.closest('[data-team-filter]');
    if (!button) return;
    activeTeam = activeTeam === button.dataset.teamFilter ? '' : button.dataset.teamFilter;
    try { localStorage.setItem(TEAM_KEY, activeTeam); } catch (_) {}
    render();
  });

  resetFilters.addEventListener('click', function () {
    activeTeam = '';
    hiddenTeamColumns = {};
    query.value = '';
    try {
      localStorage.removeItem(TEAM_KEY);
      localStorage.removeItem(queryStoreKey());
    } catch (_) {}
    rebuildHeader();
    render();
    query.focus();
  });

  chapterSelect.addEventListener('change', function () {
    try {
      localStorage.setItem(queryStoreKey(), query.value);
      localStorage.setItem(CHAPTER_KEY, chapterSelect.value);
    } catch (_) {}
    if (previewDialog.open) previewDialog.close();
    activateChapter(chapterSelect.value, true);
  });

  wallpaperToggle.addEventListener('click', function () {
    setWallpaperDim(!document.documentElement.classList.contains('wallpaper-dim'), true);
  });

  dialogClose.addEventListener('click', function () {
    previewDialog.close();
  });

  previewDialog.addEventListener('click', function (event) {
    if (event.target === previewDialog) previewDialog.close();
  });

  var initialChapter = 5;
  try {
    var savedChapter = Number(localStorage.getItem(CHAPTER_KEY));
    if (DATASETS[savedChapter]) initialChapter = savedChapter;
    activeTeam = localStorage.getItem(TEAM_KEY) || '';
  } catch (_) {}
  setWallpaperDim(document.documentElement.classList.contains('wallpaper-dim'), false);
  activateChapter(initialChapter, true);
})();
