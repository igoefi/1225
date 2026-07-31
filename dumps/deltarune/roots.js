(function () {
  var CHAPTERS = [
    { n: 1, label: 'Глава 1', available: true },
    { n: 2, label: 'Глава 2', available: true },
    { n: 3, label: 'Глава 3', available: true },
    { n: 4, label: 'Глава 4', available: true },
    { n: 5, label: 'Глава 5', available: true }
  ];
  var DEFAULT_CHAPTER = 1;
  var dumpCache = {};
  var dumpPending = {};
  var dlgPending = {};
  var choicesPending = {};
  var prefetchedScripts = {};
  var loadSeq = 0;
  var curChapter = 0;
  var STORE_KEY = 'dumptext-state-v1';
  var restoring = false, savedPage = 1, savedScroll = 0;
  var PATCH_DAYS = [
    {
      id: '2026-07-31',
      label: '31/07/2026',
      chapters: {
        5: [
          'obj_dw_fcastle_pinkroom_slash_Create_0_gml_115_0',
          'obj_dw_fcastle_pinkroom_slash_Create_0_gml_116_0',
          'obj_dw_fcastle_pinkroom_slash_Create_0_gml_117_0',
          'obj_dw_fcastle_pinkroom_slash_Create_0_gml_118_0',
          'obj_dw_fcastle_pinkroom_slash_Create_0_gml_119_0',
          'obj_dw_fcastle_pinkroom_slash_Create_0_gml_127_0',
          'obj_dw_fcastle_pinkroom_slash_Create_0_gml_136_0',
          'obj_dw_fcastle_pinkroom_slash_Create_0_gml_145_0'
        ]
      }
    },
    {
      id: '2026-07-22',
      label: '22/07/2026',
      chapters: {
        5: [
          'obj_dw_fcastle_flowery_gameover_slash_Step_0_gml_630_0',
          'obj_dw_fcastle_flowery_gameover_slash_Step_0_gml_631_0',
          'obj_dw_fcastle_flowery_gameover_slash_Step_0_gml_636_0',
          'obj_dw_fcastle_flowery_gameover_slash_Step_0_gml_637_0',
          'obj_dw_fcastle_flowery_gameover_slash_Step_0_gml_652_0',
          'obj_dw_fcastle_flowery_gameover_slash_Step_0_gml_653_0',
          'obj_dw_fcastle_flowery_gameover_slash_Step_0_gml_659_0',
          'obj_dw_fcastle_flowery_gameover_slash_Step_0_gml_660_0',
          'obj_room_castle_tv_mike_slash_Step_0_gml_397_0',
          'obj_room_castle_tv_mike_slash_Step_0_gml_398_0',
          'obj_room_castle_tv_mike_slash_Step_0_gml_400_0',
          'obj_room_castle_tv_mike_slash_Step_0_gml_402_0',
          'obj_room_castle_tv_mike_slash_Step_0_gml_450_0',
          'obj_room_castle_tv_mike_slash_Step_0_gml_452_0',
          'obj_room_castle_tv_mike_slash_Step_0_gml_454_0',
          'obj_room_castle_tv_mike_slash_Step_0_gml_456_0'
        ]
      }
    },
    {
      id: '2026-07-09',
      label: '09/07/2026',
      chapters: {
        5: [
          'scr_text_slash_scr_text_gml_7511_0',
          'obj_shop_ch5_slash_Create_0_gml_313_0',
          'obj_shop_ch5_slash_Create_0_gml_314_0',
          'obj_shop_ch5_slash_Create_0_gml_315_0',
          'obj_shop_ch5_slash_Create_0_gml_316_0',
          'obj_shop_ch5_slash_Create_0_gml_317_0',
          'obj_shop_ch5_slash_Create_0_gml_318_0',
          'obj_shop_ch5_slash_Create_0_gml_319_0',
          'obj_shop_ch5_slash_Create_0_gml_320_0',
          'obj_shop_ch5_slash_Create_0_gml_321_0',
          'obj_shop_ch5_slash_Create_0_gml_322_0',
          'obj_shop_ch5_slash_Create_0_gml_323_0',
          'obj_shop_ch5_slash_Create_0_gml_324_0',
          'obj_shop_ch5_slash_Create_0_gml_325_0',
          'obj_shop_ch5_slash_Create_0_gml_326_0',
          'scr_credit_slash_scr_credit_gml_62_0',
          'scr_credit_slash_scr_credit_gml_63_0',
          'scr_credit_slash_scr_credit_gml_82_0',
          'scr_credit_slash_scr_credit_gml_273_0',
          'scr_text_slash_scr_text_gml_7513_0_b'
        ]
      }
    }
  ];
  var patchKeyCache = {};

  var DATA = [];

  var state = {
    q: '',
    scope: { a: true, b: true, c: true },
    cols: { a: true, b: true, c: true },
    mode: { case: false, word: false, regex: false, dialog: false, noUnused: false, noDup: false, newPhrases: false },
    patchDay: PATCH_DAYS[0] ? PATCH_DAYS[0].id : '',
    object: '',
    condFlags: [],
    weirdRoute: false,
    page: 1,
    perPage: 100,
    filtered: DATA
  };

  var els = {
    q: document.getElementById('q'),
    qClear: document.getElementById('qClear'),
    resetBtn: document.getElementById('resetBtn'),
    colChips: document.getElementById('colChips'),
    scopeChips: document.getElementById('scopeChips'),
    modeChips: document.getElementById('modeChips'),
    patchModeChips: document.getElementById('patchModeChips'),
    regexErr: document.getElementById('regexErr'),
    count: document.getElementById('count'),
    perPage: document.getElementById('perPage'),
    tbody: document.getElementById('tbody'),
    pager: document.getElementById('pager'),
    cgA: document.getElementById('cgA'),
    cgB: document.getElementById('cgB'),
    cgC: document.getElementById('cgC'),
    chapterSelect: document.getElementById('chapterSelect'),
    heroChapter: document.getElementById('heroChapter'),
    patchDay: document.getElementById('patchDay'),
    flagCond: document.getElementById('flagCond'),
    dlgModal: document.getElementById('dlgModal'),
    dlgClose: document.getElementById('dlgClose'),
    dlgObj: document.getElementById('dlgObj'),
    dlgEv: document.getElementById('dlgEv'),
    dlgMeta: document.getElementById('dlgMeta'),
    dlgAffects: document.getElementById('dlgAffects'),
    dlgEffects: document.getElementById('dlgEffects'),
    dlgEffectsWrap: document.getElementById('dlgEffectsWrap'),
    dlgBody: document.getElementById('dlgBody'),
    objectActive: document.getElementById('objectActive'),
    objectClear: document.getElementById('objectClear')
  };
  var objectNames = [];
  var OBJECT_EMPTY_TEXT = 'ОБЪЕКТЫ ВЫБИРАЮТСЯ ПОЛЬЗОВАТЕЛЕМ ЧЕРЕЗ ФУНКЦИЮ «ВСЁ ПО ОБЪЕКТУ»';

  var dlgCache = {};
  var choicesCache = {};
  var choicesUnitCache = {};
  var currentUnitId = null;
  var currentUnitObj = null;
  var curDlg = null;
  var keyText = {};
  var dlgText = {};
  var keyCond = {};
  var _weirdRouteFlagsCache = null;
  function weirdRouteFlags() {
    if (_weirdRouteFlagsCache) return _weirdRouteFlagsCache;
    var set = {};
    var CATS = (window.KnightI18n && window.KnightI18n.FLAG_CATEGORIES) || [];
    CATS.forEach(function (c) {
      if (!c || !c[0]) return;
      if (c[0] === 'weird' || c[0] === 'sword') return;
      var key = String(c[0]).toLowerCase();
      if (key.indexOf('weird') < 0 && key.indexOf('snowgrave') < 0 && key.indexOf('sideb') < 0) return;
      (c[2] || []).forEach(function (n) { set[n] = 1; });
    });
    var weirdCat = CATS.find && CATS.find(function (c) { return c && c[0] === 'weird'; });
    if (weirdCat && weirdCat[2]) weirdCat[2].forEach(function (n) { set[n] = 1; });
    var DOCS = (window.KnightI18n && window.KnightI18n.FLAG_DOCS) || {};
    var DETAIL = window.KnightFlagsDetail || {};
    Object.keys(DOCS).forEach(function (k) {
      var d = DOCS[k]; if (!d) return;
      var text = String((d.description || '') + ' ' + (DETAIL[k] && DETAIL[k].detail || ''));
      if (/(?:Weird Route|маршрут Weird|Snowgrave|маршрут Snowgrave|Side B|сторона B)/i.test(text) || d.category === 'weird') {
        set[Number(k)] = 1;
      }
    });
    [254, 349, 452, 456, 457, 531, 532, 533, 559, 560, 561, 562, 563, 564, 565, 915, 916, 924, 925, 926, 1528, 1656, 1704, 1742, 1743].forEach(function (n) { set[n] = 1; });
    _weirdRouteFlagsCache = Object.keys(set).map(Number);
    return _weirdRouteFlagsCache;
  }
  function condSignals(cond, vars) {
    var flags = {}, named = {};
    (cond || []).forEach(function (c) {
      var info = condInfo(c, vars);
      info.flags.forEach(function (f) { flags[f] = 1; });
      if (/scr_sideb_(active|get_phase|fail)|sideb/.test(c)) named.sideb = 1;
      if (/murderlv/.test(c)) named.murder = 1;
    });
    return { flags: Object.keys(flags).map(Number), named: Object.keys(named) };
  }
  function setCurDlg(d) {
    curDlg = d || null;
    dlgText = {}; keyCond = {};
    if (curDlg && curDlg.units) {
      for (var uid in curDlg.units) {
        if (!Object.prototype.hasOwnProperty.call(curDlg.units, uid)) continue;
        var unit = curDlg.units[uid];
        var ns = unit.nodes || [];
        for (var i = 0; i < ns.length; i++) {
          if (ns[i].en != null) dlgText[ns[i].key] = ['', ns[i].en, ns[i].ja];
          var sig = condSignals(ns[i].cond, unit.vars || {});
          if (sig.flags.length || sig.named.length) keyCond[ns[i].key] = sig;
        }
      }
    }
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"]/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;';
    });
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function objectFromKey(key) {
    key = String(key || '');
    var idx = key.indexOf('_slash_');
    if (idx <= 0) return '';
    var name = key.slice(0, idx);
    return name.indexOf('obj_') === 0 ? name : '';
  }

  function buildObjectList() {
    var seen = Object.create(null);
    for (var i = 0; i < DATA.length; i++) {
      var name = objectFromKey(DATA[i][0]);
      if (name) seen[name] = true;
    }
    objectNames = Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); });
    if (state.object && objectNames.indexOf(state.object) === -1) state.object = '';
    syncObjectUI();
  }

  function syncObjectUI() {
    if (els.objectActive) {
      els.objectActive.textContent = state.object || OBJECT_EMPTY_TEXT;
      els.objectActive.classList.toggle('on', !!state.object);
    }
    if (els.objectClear) els.objectClear.disabled = !state.object;
  }

  function setObjectFilter(name, clearSearch) {
    state.object = name || '';
    if (clearSearch) {
      state.q = '';
      els.q.value = '';
    }
    syncObjectUI();
    applyFilter();
    var ts = document.querySelector('.table-scroll');
    if (ts) ts.scrollTop = 0;
  }

  function buildMatcher() {
    var q = state.q;
    if (!q) return null;
    var flags = state.mode.case ? 'g' : 'gi';
    var src;
    if (state.mode.regex) {
      src = q;
    } else {
      src = escapeRegex(q);
      if (state.mode.word) src = '\\b' + src + '\\b';
    }
    try {
      var re = new RegExp(src, flags);
      els.regexErr.style.display = 'none';
      return re;
    } catch (e) {
      if (state.mode.regex) {
        els.regexErr.textContent = 'Ошибка регулярного выражения: ' + e.message;
        els.regexErr.style.display = 'block';
      }
      return null;
    }
  }

  function patchDayInfo(id) {
    for (var i = 0; i < PATCH_DAYS.length; i++) {
      if (PATCH_DAYS[i].id === id) return PATCH_DAYS[i];
    }
    return PATCH_DAYS[0] || null;
  }

  function patchKeysFor(chapter, dayId) {
    var day = patchDayInfo(dayId);
    if (!day) return {};
    var cacheKey = day.id + ':' + chapter;
    if (patchKeyCache[cacheKey]) return patchKeyCache[cacheKey];
    var keys = (day.chapters && day.chapters[chapter]) || [];
    var out = {};
    for (var i = 0; i < keys.length; i++) out[keys[i]] = 1;
    patchKeyCache[cacheKey] = out;
    return out;
  }

  function chapterHasPatchPhrases(chapter) {
    for (var i = 0; i < PATCH_DAYS.length; i++) {
      var keys = PATCH_DAYS[i].chapters && PATCH_DAYS[i].chapters[chapter];
      if (keys && keys.length) return true;
    }
    return false;
  }

  function firstPatchDayFor(chapter) {
    for (var i = 0; i < PATCH_DAYS.length; i++) {
      var keys = PATCH_DAYS[i].chapters && PATCH_DAYS[i].chapters[chapter];
      if (keys && keys.length) return PATCH_DAYS[i].id;
    }
    return '';
  }

  function isNewPhraseKey(key) {
    if (!state.mode.newPhrases) return true;
    return !!patchKeysFor(curChapter, state.patchDay)[key];
  }

  function rowMatches(row, re) {
    var en = row.cleanEn != null ? row.cleanEn : row[1];
    var ja = row.cleanJa != null ? row.cleanJa : row[2];
    if (state.object && objectFromKey(row[0]) !== state.object) return false;
    if (state.mode.newPhrases && !isNewPhraseKey(row[0])) return false;
    if (state.mode.noUnused && (!en || !ja)) return false;
    if (state.mode.noDup && en && ja && normForDup(en) === normForDup(ja)) return false;
    if (state.mode.dialog && curDlg && !resolveUnitId(row[0])) return false;
    if (state.weirdRoute) {
      var kcW = keyCond[row[0]];
      if (!kcW) return false;
      var WEIRD = weirdRouteFlags();
      if (kcW.named.indexOf('sideb') < 0 && !WEIRD.some(function (f) { return kcW.flags.indexOf(f) >= 0; })) return false;
    }
    if (state.condFlags && state.condFlags.length) {
      var kcF = keyCond[row[0]];
      if (!kcF) return false;
      if (!state.condFlags.some(function (f) { return kcF.flags.indexOf(f) >= 0; })) return false;
    }
    if (!re) return true;
    re.lastIndex = 0;
    if (state.scope.a && re.test(row[0])) return true;
    re.lastIndex = 0;
    if (state.scope.b && re.test(en)) return true;
    re.lastIndex = 0;
    if (state.scope.c && re.test(ja)) return true;
    return false;
  }

  function applyFilter() {
    var re = buildMatcher();
    if (!state.q && !state.object && !state.mode.dialog && !state.mode.noUnused && !state.mode.noDup && !state.mode.newPhrases && !state.weirdRoute && !(state.condFlags && state.condFlags.length)) {
      state.filtered = DATA;
    } else {
      var out = [];
      for (var i = 0; i < DATA.length; i++) {
        if (rowMatches(DATA[i], re)) out.push(DATA[i]);
      }
      state.filtered = out;
    }
    state.page = 1;
    render();
  }

  function highlight(raw, re, inScope) {
    if (!raw) return '<span class="empty-cell">—</span>';
    if (!re || !inScope) return escapeHtml(raw);
    var html = '';
    var last = 0;
    re.lastIndex = 0;
    var m;
    var guard = 0;
    while ((m = re.exec(raw)) !== null) {
      if (m.index >= last) {
        html += escapeHtml(raw.slice(last, m.index));
        html += '<mark>' + escapeHtml(m[0]) + '</mark>';
        last = m.index + m[0].length;
      }
      if (m.index === re.lastIndex) re.lastIndex++;
      if (++guard > 100000) break;
    }
    html += escapeHtml(raw.slice(last));
    return html;
  }

  function render() {
    var total = state.filtered.length;
    var per = state.perPage;
    var pages = Math.max(1, Math.ceil(total / per));
    if (state.page > pages) state.page = pages;
    var start = (state.page - 1) * per;
    var end = Math.min(start + per, total);
    var re = (state.q || (state.mode.regex && state.q)) ? buildMatcher() : (state.q ? buildMatcher() : null);

    els.count.innerHTML = 'Найдено: <b>' + total.toLocaleString('ru-RU') + '</b> из ' + DATA.length.toLocaleString('ru-RU') +
      (total ? ' · показаны ' + (start + 1) + '–' + end : '');

    if (!total) {
      els.tbody.innerHTML = '<tr><td colspan="4" class="no-results">Ничего не найдено. Измените запрос или параметры поиска.</td></tr>';
      els.pager.innerHTML = '';
      return;
    }

    var rows = state.filtered;
    var html = '';
    for (var i = start; i < end; i++) {
      var r = rows[i];
      var k = r[0];
      var en = r.cleanEn != null ? r.cleanEn : r[1];
      var ja = r.cleanJa != null ? r.cleanJa : r[2];
      var hasDlg = !!resolveUnitId(k);
      var objName = objectFromKey(k);
      var actions = '';
      if (hasDlg) actions += '<button type="button" class="dlg-btn">Показать диалог</button>';
      else actions += '<span class="no-dlg-mark">—</span>';
      if (objName) actions += '<button type="button" class="obj-btn" data-obj="' + escapeHtml(objName) + '" title="Показать всё по объекту ' + escapeHtml(objName) + '">Всё по объекту</button>';
      html += '<tr data-key="' + escapeHtml(k) + '"' + (hasDlg ? '' : ' class="no-dlg"') + '>' +
        '<td class="td-a"><code>' + highlight(k, re, state.scope.a) + '</code></td>' +
        '<td class="td-b">' + highlight(en, re, state.scope.b) + '</td>' +
        '<td class="td-c cell-jp">' + highlight(ja, re, state.scope.c) + '</td>' +
        '<td class="td-d"><div class="row-actions">' + actions + '</div></td>' +
        '</tr>';
    }
    els.tbody.innerHTML = html;
    renderPager(pages);
    if (!restoring) doSave();
  }

  function renderPager(pages) {
    if (pages <= 1) { els.pager.innerHTML = ''; return; }
    var p = state.page;
    var h = '';
    h += '<button data-go="first" ' + (p === 1 ? 'disabled' : '') + '>« Первая</button>';
    h += '<button data-go="prev" ' + (p === 1 ? 'disabled' : '') + '>‹ Назад</button>';
    h += '<span class="page-info">Стр. <input id="pageJump" type="number" min="1" max="' + pages + '" value="' + p + '"> из ' + pages + '</span>';
    h += '<button data-go="next" ' + (p === pages ? 'disabled' : '') + '>Вперёд ›</button>';
    h += '<button data-go="last" ' + (p === pages ? 'disabled' : '') + '>Последняя »</button>';
    els.pager.innerHTML = h;
  }

  function applyColumns() {
    var map = { a: ['cgA', 'th-a', 'td-a'], b: ['cgB', 'th-b', 'td-b'], c: ['cgC', 'th-c', 'td-c'] };
    Object.keys(map).forEach(function (k) {
      var on = state.cols[k];
      var cg = els[map[k][0]];
      if (cg) cg.style.display = on ? '' : 'none';
      var sel = document.querySelectorAll('.' + map[k][1] + ', .' + map[k][2]);
      for (var i = 0; i < sel.length; i++) {
        sel[i].classList.toggle('hidden-col', !on);
      }
    });
  }

  function debounce(fn, ms) {
    var t;
    return function () {
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  }

  var doFilter = debounce(applyFilter, 130);

  els.q.addEventListener('input', function () {
    state.q = els.q.value;
    doFilter();
  });
  els.qClear.addEventListener('click', function () {
    els.q.value = '';
    state.q = '';
    applyFilter();
    els.q.focus();
  });
  els.resetBtn.addEventListener('click', function () {
    els.q.value = '';
    state.q = '';
    state.scope = { a: true, b: true, c: true };
    state.cols = { a: true, b: true, c: true };
    state.mode = { case: false, word: false, regex: false, dialog: false, noUnused: false, noDup: false, newPhrases: false };
    state.object = '';
    state.patchDay = PATCH_DAYS[0] ? PATCH_DAYS[0].id : '';
    state.condFlags = []; state.weirdRoute = false;
    if (els.flagCond) els.flagCond.value = '';
    if (els.patchDay) els.patchDay.value = state.patchDay;
    syncObjectUI();
    var wl = document.querySelector('label[data-cond="weird"]');
    if (wl) { wl.classList.remove('on'); var wb = wl.querySelector('input'); if (wb) wb.checked = false; }
    syncChipUI();
    syncPatchDayUI();
    applyColumns();
    applyFilter();
  });

  function bindChips(container, group) {
    container.addEventListener('change', function (e) {
      if (e.target.disabled) return;
      var label = e.target.closest('label');
      if (!label) return;
      var on = e.target.checked;
      label.classList.toggle('on', on);
      var key;
      if (group === 'cols') { key = label.getAttribute('data-col'); state.cols[key] = on; applyColumns(); }
      else if (group === 'scope') { key = label.getAttribute('data-scope'); state.scope[key] = on; applyFilter(); }
      else { key = label.getAttribute('data-mode'); state.mode[key] = on; syncPatchDayUI(); applyFilter(); }
    });
  }
  bindChips(els.colChips, 'cols');
  bindChips(els.scopeChips, 'scope');
  bindChips(els.modeChips, 'mode');
  if (els.patchModeChips) bindChips(els.patchModeChips, 'mode');
  if (els.objectClear) els.objectClear.addEventListener('click', function () { setObjectFilter(''); });

  if (els.flagCond) els.flagCond.addEventListener('input', function () {
    state.condFlags = els.flagCond.value.split(/[^\d]+/).map(Number).filter(function (n) { return n > 0; });
    doFilter();
  });
  document.addEventListener('change', function (e) {
    var lab = (e.target && e.target.closest) ? e.target.closest('label[data-cond="weird"]') : null;
    if (!lab) return;
    state.weirdRoute = !!e.target.checked;
    lab.classList.toggle('on', state.weirdRoute);
    applyFilter();
  });

  function syncChipUI() {
    [['colChips', 'data-col', state.cols], ['scopeChips', 'data-scope', state.scope], ['modeChips', 'data-mode', state.mode]].forEach(function (cfg) {
      var labels = els[cfg[0]].querySelectorAll('label');
      for (var i = 0; i < labels.length; i++) {
        var k = labels[i].getAttribute(cfg[1]);
        var on = !!cfg[2][k];
        labels[i].classList.toggle('on', on);
        var box = labels[i].querySelector('input');
        if (box) box.checked = on;
      }
    });
    if (els.patchModeChips) {
      var patchLabels = els.patchModeChips.querySelectorAll('label');
      for (var j = 0; j < patchLabels.length; j++) {
        var pk = patchLabels[j].getAttribute('data-mode');
        var pon = !!state.mode[pk];
        patchLabels[j].classList.toggle('on', pon);
        var pbox = patchLabels[j].querySelector('input');
        if (pbox) pbox.checked = pon;
      }
    }
  }
  function buildPatchDaySelect() {
    if (!els.patchDay) return;
    var html = '';
    for (var i = 0; i < PATCH_DAYS.length; i++) {
      var d = PATCH_DAYS[i];
      html += '<option value="' + d.id + '">' + escapeHtml(d.label) + '</option>';
    }
    els.patchDay.innerHTML = html;
    if (state.patchDay) els.patchDay.value = state.patchDay;
    els.patchDay.addEventListener('change', function () {
      state.patchDay = els.patchDay.value;
      if (state.mode.newPhrases) applyFilter();
      else doSave();
    });
    syncPatchDayUI();
  }
  function syncPatchDayUI() {
    if (!els.patchDay) return;
    var hasPhrases = chapterHasPatchPhrases(curChapter);
    if (curChapter > 0 && !hasPhrases) state.mode.newPhrases = false;
    if (hasPhrases && !Object.keys(patchKeysFor(curChapter, state.patchDay)).length) {
      state.patchDay = firstPatchDayFor(curChapter);
    } else if (!state.patchDay && PATCH_DAYS[0]) {
      state.patchDay = PATCH_DAYS[0].id;
    }
    if (els.patchDay.value !== state.patchDay) els.patchDay.value = state.patchDay;
    els.patchDay.disabled = !hasPhrases || !state.mode.newPhrases;

    if (els.patchModeChips) {
      var label = els.patchModeChips.querySelector('label[data-mode="newPhrases"]');
      if (label) {
        var box = label.querySelector('input');
        label.classList.toggle('is-disabled', !hasPhrases);
        label.classList.toggle('on', hasPhrases && !!state.mode.newPhrases);
        label.setAttribute('aria-disabled', hasPhrases ? 'false' : 'true');
        label.title = hasPhrases
          ? 'Показать только строки, добавленные в выбранный патч'
          : 'В этой главе нет фраз, добавленных патчами';
        if (box) {
          box.disabled = !hasPhrases;
          box.checked = hasPhrases && !!state.mode.newPhrases;
        }
      }
    }
  }

  els.perPage.addEventListener('change', function () {
    state.perPage = parseInt(els.perPage.value, 10) || 100;
    state.page = 1;
    render();
  });

  els.pager.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var go = btn.getAttribute('data-go');
    var pages = Math.max(1, Math.ceil(state.filtered.length / state.perPage));
    if (go === 'first') state.page = 1;
    else if (go === 'prev') state.page = Math.max(1, state.page - 1);
    else if (go === 'next') state.page = Math.min(pages, state.page + 1);
    else if (go === 'last') state.page = pages;
    render();
    document.querySelector('.table-scroll').scrollTop = 0;
  });

  els.pager.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'pageJump') {
      var v = parseInt(e.target.value, 10);
      var pages = Math.max(1, Math.ceil(state.filtered.length / state.perPage));
      if (!isNaN(v)) { state.page = Math.min(pages, Math.max(1, v)); render(); }
    }
  });

  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { return null; }
  }
  function saveState() {
    try {
      var ts = document.querySelector('.table-scroll');
      localStorage.setItem(STORE_KEY, JSON.stringify({
        chapter: curChapter,
        q: state.q,
        scope: state.scope,
        cols: state.cols,
        mode: state.mode,
        patchDay: state.patchDay,
        object: state.object,
        condFlags: state.condFlags,
        weirdRoute: state.weirdRoute,
        perPage: state.perPage,
        page: state.page,
        scroll: ts ? ts.scrollTop : 0
      }));
    } catch (e) {}
  }
  var doSave = debounce(function () { if (!restoring) saveState(); }, 400);

  function setData(rows) {
    DATA = rows || [];
    keyText = {};
    for (var i = 0; i < DATA.length; i++) {
      var row = DATA[i];
      keyText[row[0]] = row;
      row.cleanEn = cleanForTable(row[1]);
      row.cleanJa = cleanForTable(row[2]);
    }
    buildObjectList();
    state.page = 1;
    applyColumns();
    applyFilter();
    if (restoring) {
      var pages = Math.max(1, Math.ceil(state.filtered.length / state.perPage));
      state.page = Math.min(pages, Math.max(1, savedPage));
      render();
      var ts = document.querySelector('.table-scroll');
      if (ts) ts.scrollTop = savedScroll;
      restoring = false;
    }
  }

  function loadDialogues(n) {
    n = Number(n);
    if (dlgCache[n] !== undefined) { if (curChapter === n) { setCurDlg(dlgCache[n]); applyFilter(); } return; }
    if (dlgPending[n]) return;
    window.__DLG = null;
    dlgPending[n] = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'chapters/ch' + n + '/dialogues.js';
    s.onload = function () {
      dlgPending[n] = false;
      dlgCache[n] = window.__DLG || null;
      if (curChapter === n) { setCurDlg(dlgCache[n]); applyFilter(); }
    };
    s.onerror = function () { dlgPending[n] = false; dlgCache[n] = null; };
    document.body.appendChild(s);
  }
  function loadChoices(n) {
    n = Number(n);
    if (choicesCache[n] !== undefined) {
      if (curChapter === n) {
        window.__CHOICES = choicesCache[n] || {};
        window.__CHOICES_UNITS = choicesUnitCache[n] || {};
      }
      return;
    }
    if (choicesPending[n]) return;
    window.__CHOICES = null;
    window.__CHOICES_UNITS = null;
    choicesPending[n] = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'chapters/ch' + n + '/choices.js';
    s.onload = function () {
      choicesPending[n] = false;
      choicesCache[n] = window.__CHOICES || {};
      choicesUnitCache[n] = window.__CHOICES_UNITS || {};
      if (curChapter === n) {
        window.__CHOICES = choicesCache[n];
        window.__CHOICES_UNITS = choicesUnitCache[n];
      }
    };
    s.onerror = function () { choicesPending[n] = false; choicesCache[n] = {}; choicesUnitCache[n] = {}; };
    document.body.appendChild(s);
  }

  function scheduleIdle(fn) {
    if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 1800 });
    else setTimeout(fn, 80);
  }

  function prefetchScript(src) {
    if (prefetchedScripts[src]) return;
    prefetchedScripts[src] = true;
    var link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'script';
    link.href = src;
    document.head.appendChild(link);
  }

  function prefetchOtherDumps(current) {
    scheduleIdle(function () {
      for (var i = 0; i < CHAPTERS.length; i++) {
        var c = CHAPTERS[i];
        if (!c.available || c.n === current || dumpCache[c.n]) continue;
        prefetchScript('chapters/ch' + c.n + '/dump.js');
      }
    });
  }

  function showLoading(n) {
    els.tbody.innerHTML = '<tr><td colspan="4" class="loading">Загрузка дампа Главы ' + n + '…</td></tr>';
    els.count.textContent = 'Загрузка…';
    els.pager.innerHTML = '';
  }
  function showError(msg) {
    els.tbody.innerHTML = '<tr><td colspan="4" class="no-results">' + escapeHtml(msg) + '</td></tr>';
    els.count.textContent = 'Ошибка';
    els.pager.innerHTML = '';
  }

  function loadChapter(n) {
    n = Number(n);
    var seq = ++loadSeq;
    curChapter = n;
    syncPatchDayUI();
    if (document.body) document.body.classList.toggle('dump-ch5', n === 5);
    setCurDlg(dlgCache[n] !== undefined ? dlgCache[n] : null);
    if (els.heroChapter) els.heroChapter.textContent = 'ГЛАВА ' + n;
    if (dumpCache[n]) {
      setData(dumpCache[n]);
      scheduleIdle(function () { if (curChapter === n && loadSeq === seq) { loadDialogues(n); loadChoices(n); } });
      prefetchOtherDumps(n);
      return;
    }
    showLoading(n);
    if (dumpPending[n]) return;
    window.__DUMP = null;
    dumpPending[n] = true;
    var s = document.createElement('script');
    var timedOut = false;
    var timer = setTimeout(function () {
      timedOut = true;
      dumpPending[n] = false;
      if (curChapter === n && !dumpCache[n]) showError('Дамп Главы ' + n + ' грузится слишком долго. Проверьте соединение и выберите главу ещё раз.');
    }, 25000);
    s.async = true;
    s.src = 'chapters/ch' + n + '/dump.js';
    s.onload = function () {
      clearTimeout(timer);
      dumpPending[n] = false;
      var rows = (window.__DUMP && window.__DUMP.rows) || [];
      dumpCache[n] = rows;
      if (curChapter === n) {
        setData(rows);
        scheduleIdle(function () { if (curChapter === n) { loadDialogues(n); loadChoices(n); } });
        prefetchOtherDumps(n);
      }
    };
    s.onerror = function () {
      clearTimeout(timer);
      dumpPending[n] = false;
      if (!timedOut && curChapter === n) showError('Не удалось загрузить дамп Главы ' + n + '. Файл chapters/ch' + n + '/dump.js не найден.');
    };
    document.body.appendChild(s);
  }

  function buildChapterSelect() {
    if (!els.chapterSelect) return;
    var html = '';
    for (var i = 0; i < CHAPTERS.length; i++) {
      var c = CHAPTERS[i];
      html += '<option value="' + c.n + '"' + (c.available ? '' : ' disabled') + (c.n === DEFAULT_CHAPTER ? ' selected' : '') + '>' +
        c.label + (c.available ? '' : ' (скоро)') + '</option>';
    }
    els.chapterSelect.innerHTML = html;
    els.chapterSelect.addEventListener('change', function () {
      loadChapter(els.chapterSelect.value);
    });
  }


  function cleanText(s) {
    if (!s) return '';
    var t = String(s);
    var literals = [];
    function protectLiteral(ch) {
      var token = '\uE000' + literals.length + '\uE001';
      literals.push(ch);
      return token;
    }
    t = t.replace(/`([%#\/&\uFF05])/g, function (_, ch) { return protectLiteral(ch); });
    t = t.replace(/(^|[\s"'])#(?=\d)/g, function (_, prefix) { return prefix + protectLiteral('#'); });
    t = t.replace(/\\[Ee]~\d+/g, '');
    t = t.replace(/\\[A-Za-z][A-Za-z0-9]?/g, '');
    t = t.replace(/\^\d+(?:\.\d+)?/g, '');
    t = t.replace(/\^,/g, '');
    t = t.replace(/`/g, '');
    t = t.replace(/&/g, '\n');
    t = t.replace(/#/g, '\n');
    t = t.replace(/\/%+/g, '').replace(/\/(?=\s*$)/g, '');
    t = t.replace(/%{2,}\s*$/g, '');
    t = t.replace(/(^|[^\d])%\s*$/g, '$1');
    t = t.replace(/^[ \t]*(?:[*\uFF0A][ \t]*)+/gm, '');
    t = t.replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n');
    t = t.replace(/\uE000(\d+)\uE001/g, function (_, i) { return literals[Number(i)] || ''; });
    return t.trim();
  }

  function cleanForTable(s) {
    var t = cleanText(s);
    if (!t) return '';
    return t.replace(/\s+/g, ' ').trim();
  }

  function normForDup(s) {
    if (!s) return '';
    return String(s).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function wordRe(w) { return new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b'); }

  function stripOptMeta(c) {
    return String(c || '').replace(/\u0001[A-Za-z0-9_]+(?:\u0002[A-Za-z0-9_]+)*/g, '');
  }


  function condInfo(c, vars) {
    var flags = {};
    collectFlags(c, flags);
    for (var vn in vars) {
      if (!Object.prototype.hasOwnProperty.call(vars, vn)) continue;
      if (wordRe(vn).test(c)) vars[vn].forEach(function (f) { flags[f] = 1; });
    }
    var choices = [], m, re = /global\.choice\s*==\s*(\d+)/g;
    while ((m = re.exec(c))) choices.push(Number(m[1]));
    var om = String(c).match(/\u0001([A-Za-z0-9_]+(?:\u0002[A-Za-z0-9_]+)*)/);
    var optKey = om ? om[1] : null;
    return { flags: Object.keys(flags).map(Number).sort(function (a, b) { return a - b; }), choices: choices, optKey: optKey };
  }

  function flagMeaning(n) {
    var FI = (typeof window !== 'undefined' && window.__FLAGINFO) || {};
    return FI[n] || '';
  }
  function flagFull(n) {
    var F = (typeof window !== 'undefined' && window.__FLAGFULL) || {};
    return F[n] || null;
  }
  function flagBulb(n) {
    if (!flagFull(n)) return '';
    return '<button type="button" class="flag-bulb" data-flagdoc="' + n + '" title="Полное описание флага ' + n + '" aria-label="Полное описание флага"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.2 1 2.5h6c0-1.3.3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg></button>';
  }
  function closeFlagDoc() { var ov = document.getElementById('flagdocOverlay'); if (ov) { ov.style.display = 'none'; ov.innerHTML = ''; } }
  function openFlagDoc(n) {
    var f = flagFull(n); if (!f) return;
    var h = '<div class="flagdoc-card"><button class="flagdoc-x" type="button" aria-label="Закрыть">×</button>';
    h += '<h3><img src="../../save-editor/game-sprites/spr_heart_0.png" alt="">Флаг ' + n + (f.name ? ' <span class="flagdoc-code">' + escapeHtml(f.name) + '</span>' : '') + '</h3>';
    if (f.d) h += '<p class="flagdoc-d">' + escapeHtml(f.d) + '</p>';
    if (f.v) { h += '<div class="flagdoc-sect"><div class="flagdoc-h">Значения</div><ul class="flagdoc-vals">'; Object.keys(f.v).forEach(function (k) { h += '<li><b>' + escapeHtml(k) + '</b> — ' + escapeHtml(f.v[k]) + '</li>'; }); h += '</ul></div>'; }
    else if (f.mn != null || f.mx != null) { h += '<div class="flagdoc-sect"><div class="flagdoc-h">Диапазон</div><div class="flagdoc-vals">от ' + (f.mn != null ? f.mn : '?') + ' до ' + (f.mx != null ? f.mx : '?') + '</div></div>'; }
    if (f.obs && f.obs.length) h += '<div class="flagdoc-sect"><div class="flagdoc-h">Встречаются значения (из кода)</div><div class="flagdoc-obs">' + f.obs.map(escapeHtml).join(', ') + '</div></div>';
    if (f.det) h += '<div class="flagdoc-sect"><div class="flagdoc-h">Подробно</div><div class="flagdoc-det">' + escapeHtml(f.det) + '</div></div>';
    h += '</div>';
    var ov = document.getElementById('flagdocOverlay');
    if (!ov) { ov = document.createElement('div'); ov.id = 'flagdocOverlay'; ov.className = 'flagdoc-overlay'; document.body.appendChild(ov); ov.addEventListener('click', function (e) { if (e.target === ov) closeFlagDoc(); }); }
    ov.innerHTML = h; ov.style.display = 'flex';
    var x = ov.querySelector('.flagdoc-x'); if (x) x.addEventListener('click', closeFlagDoc);
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.flag-bulb'); if (b) { e.preventDefault(); e.stopPropagation(); openFlagDoc(Number(b.getAttribute('data-flagdoc'))); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var ov = document.getElementById('flagdocOverlay'); if (ov && ov.style.display !== 'none') { e.stopImmediatePropagation(); closeFlagDoc(); } } });
  function optText(key) {
    if (!key) return '';
    var labels = [], seen = {};
    String(key).split('\u0002').forEach(function (oneKey) {
      var row = keyText[oneKey] || dlgText[oneKey];
      if (!row) return;
      var t = cleanText(row[1]) || cleanText(row[2]);
      t = t.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
      if (t && !seen[t]) { seen[t] = 1; labels.push(t); }
    });
    return labels.join(' / ');
  }

  function condLabel(c, vars) {
    var info = condInfo(c, vars);
    if (!info.flags.length && !info.choices.length) return null;
    var parts = [];
    if (info.choices.length) {
      var ot = optText(info.optKey);
      info.choices.forEach(function (n) {
        var fallback = ot || choicesLookup(n);
        parts.push(fallback ? ('выбор игрока: «' + fallback + '»') : ('выбор игрока: значение ' + n));
      });
    }
    if (info.flags.length) {
      var bare = stripOptMeta(c);
      var sm = bare.match(/^\s*(?:global\.flag\[|scr_flag_get\()\s*(\d+)\s*[\])]?\s*(==|!=|>=|<=|>|<)\s*(-?\d+(?:\.\d+)?)\s*$/);
      if (sm) {
        var mean = flagMeaning(sm[1]);
        parts.push('флаг ' + sm[1] + (mean ? ' — ' + mean : '') + (sm[2] === '==' ? ' = ' : ' ' + sm[2] + ' ') + sm[3]);
      } else {
        info.flags.forEach(function (f) { var m2 = flagMeaning(f); parts.push('флаг ' + f + (m2 ? ' — ' + m2 : '')); });
      }
    }
    return parts.join(' · ');
  }

  function filterChain(cond, vars) {
    var out = [];
    (cond || []).forEach(function (c) { var l = condLabel(c, vars); if (l) out.push(l); });
    return out;
  }

  function collectFlags(text, set) {
    var m, re = /(?:global\.flag\[|scr_flag_get\()\s*(\d+)/g;
    while ((m = re.exec(text))) set[m[1]] = set[m[1]] || '';
  }

  function renderAffects(cond, vars) {
    var flags = {}, choiceOpts = {};
    (cond || []).forEach(function (c) {
      var info = condInfo(c, vars);
      info.flags.forEach(function (f) {
        var direct = new RegExp('(?:global\\.flag\\[|scr_flag_get\\()\\s*' + f + '\\b').test(c);
        if (!direct && flags[f] === undefined) {
          for (var vn in vars) { if (Object.prototype.hasOwnProperty.call(vars, vn) && wordRe(vn).test(c) && vars[vn].indexOf(f) >= 0) { flags[f] = 'через ' + vn; break; } }
        }
        if (flags[f] === undefined) flags[f] = '';
      });
      if (info.choices.length) { var ot = optText(info.optKey); info.choices.forEach(function (n) { if (choiceOpts[n] === undefined || (!choiceOpts[n] && ot)) choiceOpts[n] = ot || ''; }); }
    });
    var chips = [];
    Object.keys(flags).sort(function (a, b) { return a - b; }).forEach(function (f) {
      var mean = flagMeaning(f);
      var via = flags[f] ? ' <small style="opacity:.7">(' + escapeHtml(flags[f]) + ')</small>' : '';
      chips.push('<span class="aff-chip flag">Флаг ' + f + (mean ? ' — ' + escapeHtml(mean) : '') + via + flagBulb(f) + '</span>');
    });
    Object.keys(choiceOpts).sort(function (a, b) { return a - b; }).forEach(function (n) {
      var ot = choiceOpts[n];
      chips.push('<span class="aff-chip choice">Выбор игрока: ' + (function () { var fb = ot || choicesLookup(Number(n)); return fb ? '«' + escapeHtml(fb) + '»' : 'значение ' + n; })() + '</span>');
    });
    if (!chips.length) chips.push('<span class="aff-chip none">Без условий-выборов — показывается всегда</span>');
    return chips.join('');
  }

  function opLabel(op, val) {
    var o = op === '==' ? '=' : op === '!=' ? '≠' : op === '>=' ? '≥' : op === '<=' ? '≤' : op;
    return o + ' ' + val;
  }
  function opWords(op, val) {
    if (op === '==') return 'равен ' + val;
    if (op === '!=') return 'не равен ' + val;
    if (op === '>=') return val + ' или больше';
    if (op === '<=') return val + ' или меньше';
    if (op === '>') return 'больше ' + val;
    if (op === '<') return 'меньше ' + val;
    return op + ' ' + val;
  }
  function flagValueLabel(flagNum, op, val) {
    var f = flagFull(flagNum); if (!f || !f.v) return null;
    if (op === '==' && f.v[val]) return f.v[val];
    if (op === '>=' && f.v[val]) return f.v[val];
    if (op === '<=' && f.v[val]) return f.v[val];
    if (op === '>') { var vn = String(Number(val) + 1); if (f.v[vn]) return f.v[vn]; }
    if (op === '<') { var vp = String(Number(val) - 1); if (f.v[vp]) return f.v[vp]; }
    if (op === '!=') {
      var others = Object.keys(f.v).filter(function (k) { return k !== String(val); });
      if (others.length === 1 && f.v[others[0]]) return f.v[others[0]];
      if (others.length > 1 && others.length <= 4) {
        var lbls = others.map(function (k) { return f.v[k]; }).filter(Boolean);
        if (lbls.length === others.length) return lbls.join(' / ');
      }
    }
    if (op === '==' && val === '0' && f.v['0']) return f.v['0'];
    return null;
  }
  function flagHeadParen(head) {
    var m = head.match(/^Флаг (\d+) — (.+)$/);
    if (m) return 'Флаг ' + m[1] + ' («' + m[2] + '»)';
    return head;
  }

  function gateSentence(kind, head, item) {
    if (kind === 'choice') {
      if (/иначе|другой/i.test(item.value)) return 'Показывается при другом выборе игрока';
      if (/^значение\s/i.test(item.value)) return 'Показывается при одном из выборов игрока (' + item.value + ')';
      return 'Показывается, если игрок выбрал ' + item.value;
    }
    if (kind === 'flag' && item.op) {
      return 'Показывается, только если ' + flagHeadParen(head) + ' ' + opLabel(item.op, item.val);
    }
    if (kind === 'flag' && !item.op) {
      return 'Показывается при определённом значении ' + flagHeadParen(head);
    }
    if (kind === 'cond' && item.op && /^Зависит от /.test(head)) {
      var vname = head.replace(/^Зависит от /, '');
      return 'Показывается, только если ' + vname + ' ' + opWords(item.op, item.val);
    }
    if (/^иначе$/i.test(item.value || '')) return 'Показывается в остальных случаях (' + head + ')';
    return 'Показывается, только если: ' + head;
  }
  function humanizeCondShort(c) {
    var s = stripOptMeta(c).trim();
    if (!s) return '';
    s = s.replace(/global\.flag\[(\d+)\]/g, 'флаг $1').replace(/scr_flag_get\(\s*(\d+)\s*\)/g, 'флаг $1');
    s = s.replace(/global\./g, '').replace(/scr_/g, '');
    s = s.replace(/\s*==\s*/g, ' = ').replace(/\s*!=\s*/g, ' ≠ ').replace(/\s*>=\s*/g, ' ≥ ').replace(/\s*<=\s*/g, ' ≤ ');
    s = s.replace(/\s*&&\s*/g, ', ').replace(/\s*\|\|\s*/g, ' или ');
    s = s.replace(/\s+/g, ' ').trim();
    if (s.length > 80) s = s.slice(0, 77) + '…';
    return s;
  }
  var currentStateNum = null;
  function currentMenus() {
    if (typeof window === 'undefined') return [];
    if (window.__CHOICES_UNITS && currentUnitId && window.__CHOICES_UNITS[currentUnitId]) {
      var unitMenus = window.__CHOICES_UNITS[currentUnitId];
      if (unitMenus.length) return unitMenus;
    }
    if (window.__CHOICES && currentUnitObj && window.__CHOICES[currentUnitObj]) {
      return window.__CHOICES[currentUnitObj];
    }
    return [];
  }
  function choicesLookup(choiceVal, contextLine) {
    var menus = currentMenus();
    if (!menus || !menus.length) return null;
    if (currentStateNum != null) {
      var stateSeen = false;
      for (var k = 0; k < menus.length; k++) {
        if (menus[k].state === currentStateNum) stateSeen = true;
        if (menus[k].state === currentStateNum && menus[k].opts && menus[k].opts[choiceVal]) {
          return menus[k].opts[choiceVal];
        }
      }
      if (stateSeen || contextLine == null) return null;
    }
    var best = null;
    for (var i = 0; i < menus.length; i++) {
      var m = menus[i];
      if (contextLine == null || m.at <= contextLine) {
        if (!best || m.at > best.at) best = m;
      }
    }
    if (!best) best = menus[menus.length - 1];
    return (best && best.opts && best.opts[choiceVal]) || null;
  }
  function choiceOptionsAt(contextLine, stateNum) {
    var menus = currentMenus();
    if (!menus || !menus.length) return [];
    var wantedState = stateNum != null ? stateNum : currentStateNum;
    var pool = menus;
    if (wantedState != null) {
      var exact = menus.filter(function (m) { return m.state === wantedState; });
      if (exact.length) pool = exact;
      else {
        var unbound = menus.filter(function (m) { return m.state == null; });
        if (unbound.length) pool = unbound;
        else if (contextLine == null) return [];
      }
    }
    var best = null;
    for (var i = 0; i < pool.length; i++) {
      var m = pool[i];
      if (contextLine == null || m.at <= contextLine) {
        if (!best || m.at > best.at) best = m;
      }
    }
    if (!best) best = pool[pool.length - 1];
    return (best && best.opts) || [];
  }
  function missingChoiceLabel(items, contextLine, stateNum) {
    var used = {};
    (items || []).forEach(function (it) {
      if (it.choiceVal != null) used[String(it.choiceVal)] = 1;
    });
    var opts = [];
    (items || []).some(function (it) {
      if (it.choiceVal == null || !it.optKey) return false;
      var m = String(it.optKey).match(/^(.*_gml_)(\d+)(_\d+.*)$/);
      if (!m) return false;
      var baseLine = Number(m[2]) - Number(it.choiceVal), nearby = [];
      for (var idx = 0; idx < 4; idx++) nearby[idx] = optText(m[1] + (baseLine + idx) + m[3]);
      if (!nearby.some(Boolean)) return false;
      opts = nearby;
      return true;
    });
    if (!opts.some(Boolean)) opts = choiceOptionsAt(contextLine, stateNum);
    var missing = [];
    opts.forEach(function (label, idx) {
      if (label && !used[String(idx)]) missing.push({ idx: idx, label: label });
    });
    if (!missing.length) return null;
    return {
      value: missing.map(function (it) { return '«' + it.label + '»'; }).join(' / '),
      choiceVal: missing.length === 1 ? missing[0].idx : null
    };
  }
  function firstLineOf(branch) {
    var minLine = Infinity;
    function scan(b) {
      (b.lines || []).forEach(function (n) {
        var m = n.key && n.key.match(/_gml_(\d+)_\d+/);
        if (m) { var L = Number(m[1]); if (L < minLine) minLine = L; }
      });
      (b.children || []).forEach(scan);
    }
    scan(branch);
    return isFinite(minLine) ? minLine : null;
  }
  function nodeHasText(n) {
    var row = keyText[n.key] || dlgText[n.key];
    var en = row ? cleanText(row[1]) : (n.en != null ? cleanText(n.en) : '');
    var ja = row ? cleanText(row[2]) : (n.ja != null ? cleanText(n.ja) : '');
    return !!(en || ja);
  }
  function branchHasText(b) {
    if (!b) return false;
    if ((b.lines || []).some(nodeHasText)) return true;
    return (b.children || []).some(branchHasText);
  }
  function decisionOf(c, vars) {
    var info = condInfo(c, vars);
    if (info.choices.length) {
      var ot = optText(info.optKey) || choicesLookup(info.choices[0]);
      return { groupKey: 'choice', kind: 'choice', head: 'Выбор игрока', value: ot ? '«' + ot + '»' : ('значение ' + info.choices[0]), choiceVal: info.choices[0], optKey: info.optKey };
    }
    var bare = stripOptMeta(c);
    var sm = bare.match(/^\s*(?:global\.flag\[|scr_flag_get\()\s*(\d+)\s*[\])]?\s*(==|!=|>=|<=|>|<)\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (sm) {
      var mean = flagMeaning(sm[1]);
      return { groupKey: 'flag:' + sm[1], kind: 'flag', head: 'Флаг ' + sm[1] + (mean ? ' — ' + mean : ''), value: opLabel(sm[2], sm[3]), op: sm[2], val: sm[3] };
    }
    var bf = bare.match(/^\s*(!?)\s*(?:global\.flag\[|scr_flag_get\()\s*(\d+)\s*[\])]?\s*$/);
    if (bf) {
      var bop = bf[1] === '!' ? '==' : '!=';
      var bmean = flagMeaning(bf[2]);
      return { groupKey: 'flag:' + bf[2], kind: 'flag', head: 'Флаг ' + bf[2] + (bmean ? ' — ' + bmean : ''), value: opLabel(bop, '0'), op: bop, val: '0' };
    }
    if (info.flags.length === 1 && !info.choices.length) {
      var fid = info.flags[0];
      var vmean = flagMeaning(fid);
      var directRe = new RegExp('(?:global\\.flag\\[|scr_flag_get\\()\\s*' + fid + '\\s*[\\])]?\\s*(==|!=|>=|<=|>|<)\\s*(-?\\d+(?:\\.\\d+)?)');
      var dm = bare.match(directRe);
      if (dm) {
        var rest = bare.replace(directRe, '').replace(/^\s*(&&|\|\|)\s*/, '').replace(/\s*(&&|\|\|)\s*$/, '').trim();
        var restLabel = rest ? humanizeCondShort(rest) : '';
        return {
          groupKey: 'flag:' + fid + (rest ? '|' + bare : ''),
          kind: 'flag', head: 'Флаг ' + fid + (vmean ? ' — ' + vmean : ''),
          value: opLabel(dm[1], dm[2]) + (restLabel ? ' (' + restLabel + ')' : ''),
          op: dm[1], val: dm[2]
        };
      }
      for (var vn in vars) {
        if (!Object.prototype.hasOwnProperty.call(vars, vn)) continue;
        if ((vars[vn] || []).indexOf(fid) < 0) continue;
        var vre = new RegExp('\\b' + vn + '\\s*(==|!=|>=|<=|>|<)\\s*(-?\\d+(?:\\.\\d+)?)');
        var vmm = bare.match(vre);
        if (vmm) {
          return {
            groupKey: 'flag:' + fid,
            kind: 'flag', head: 'Флаг ' + fid + (vmean ? ' — ' + vmean : ''),
            value: opLabel(vmm[1], vmm[2]),
            op: vmm[1], val: vmm[2]
          };
        }
      }
      return {
        groupKey: 'flag:' + fid + '|' + bare, kind: 'flag',
        head: 'Флаг ' + fid + (vmean ? ' — ' + vmean : ''),
        value: humanizeCondShort(bare), op: null, val: null
      };
    }
    var humLab = humanizeCondShort(bare);
    var varOp = bare.match(/^\s*(!?)\s*([A-Za-z_]\w*(?:\.\w+)*)\s*(==|!=|>=|<=|>|<)\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (varOp && !varOp[1] && !/^global\.choice/.test(varOp[2])) {
      var vname = varOp[2];
      return {
        groupKey: 'var:' + vname,
        kind: 'cond',
        head: 'Зависит от ' + vname,
        value: opLabel(varOp[3], varOp[4]),
        op: varOp[3],
        val: varOp[4]
      };
    }
    return { groupKey: 'cond:' + bare, kind: 'cond', head: condLabel(c, vars) || humLab, value: humLab || 'выполнено' };
  }

  function splitCond(c) {
    var parts = [], depth = 0, cur = '';
    for (var i = 0; i < c.length; i++) {
      var ch = c[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      if (depth === 0 && ch === '&' && c[i + 1] === '&') { parts.push(cur.trim()); cur = ''; i++; continue; }
      cur += ch;
    }
    if (cur.trim()) parts.push(cur.trim());

    parts = parts.filter(function (p) { return p && !/^(?:global\.flag\[\d+\]|scr_flag_get\(\s*\d+\s*\))\s*>=\s*0$/.test(p); });
    var seen = {}, unique = [];
    parts.forEach(function (p) { if (!seen[p]) { seen[p] = 1; unique.push(p); } });
    return unique;
  }


  function isFlattenable(c) {
    var bare = stripOptMeta(c).trim();
    if (/^!?d_ex\(\)$/.test(bare)) return true;
    if (/^!?i_ex\b/.test(bare)) return true;
    if (/^global\.interact\s*(==|!=)\s*-?\d+$/.test(bare)) return true;
    if (/^global\.choice\s*!=\s*-1$/.test(bare)) return true;
    if (/^!?instance_exists/.test(bare)) return true;
    if (/^global\.(bmenuno|batstate|spellphase|specialbattle|bturn)\s*(==|!=|>=|<=|>|<)\s*-?\d+$/.test(bare)) return true;
    if (/^[A-Za-z_]\w*con\s*(==|!=|>=|<=|>|<)\s*-?[\d.]+$/.test(bare)) return true;
    if (/^(myinteract|talked|interact)\s*(==|!=|>=|<=|>|<)\s*-?[\d.]+$/.test(bare)) return true;
    return false;
  }

  function buildTree(nodes, vars) {
    var root = { children: [], map: {}, lines: [], firstIdx: Infinity, lastIdx: -1 };
    nodes.forEach(function (node, idx) {
      node._idx = idx;
      var conds = [], parts = [];
      (node.cond || []).forEach(function (c) { splitCond(c).forEach(function (p) { parts.push(p); }); });
      var exactChoice = parts.some(function (p) {
        return /^global\.choice\s*==\s*\d+/.test(stripOptMeta(p).trim());
      });
      parts.forEach(function (p) {
        var bare = stripOptMeta(p).trim();
        if (exactChoice && /^global\.choice\s*!=\s*\d+$/.test(bare)) return;
        if (!isFlattenable(p)) conds.push(p);
      });
      var cur = root;
      if (idx < cur.firstIdx) cur.firstIdx = idx;
      if (idx > cur.lastIdx) cur.lastIdx = idx;
      conds.forEach(function (c) {
        if (!cur.map[c]) { var ch = { cond: c, children: [], map: {}, lines: [], firstIdx: idx, lastIdx: idx }; cur.map[c] = ch; cur.children.push(ch); }
        cur = cur.map[c];
        if (idx < cur.firstIdx) cur.firstIdx = idx;
        if (idx > cur.lastIdx) cur.lastIdx = idx;
      });
      cur.lines.push(node);
    });
    return root;
  }

  function lineBoxHTML(node, focusKey) {
    var row = keyText[node.key] || dlgText[node.key];
    var en = row ? cleanText(row[1]) : (node.en != null ? cleanText(node.en) : '');
    var ja = row ? cleanText(row[2]) : (node.ja != null ? cleanText(node.ja) : '');
    var here = node.key === focusKey;
    return '<div class="fbox"><div class="dlg-line' + (here ? ' here' : '') + '">' +
      (node.speaker ? '<div class="spk">' + escapeHtml(node.speaker) + '</div>' : '') +
      '<div class="en">' + (en ? escapeHtml(en) : '<span class="empty-cell">—</span>') + '</div>' +
      (ja ? '<div class="ja">' + escapeHtml(ja) + '</div>' : '') +
      '<div class="kid">' + escapeHtml(node.key) + '</div></div></div>';
  }

  function plural(n, one, few, many) {
    var m = Math.abs(n) % 100, m2 = m % 10;
    if (m > 10 && m < 20) return many;
    if (m2 > 1 && m2 < 5) return few;
    if (m2 === 1) return one;
    return many;
  }


  function charRu(n) { return ({ kris: 'Крис', susie: 'Сьюзи', ralsei: 'Ральзей', noelle: 'Ноэль' })[n] || n; }
  function roomRu(rn) {
    var world = '';
    if (/^dw_/.test(rn)) { world = 'Мир тьмы'; rn = rn.slice(3); }
    else if (/^lw_/.test(rn)) { world = 'Мир света'; rn = rn.slice(3); }
    rn = rn.replace(/_/g, ' ').trim();
    return world ? (world + ' — ' + rn) : rn;
  }
  function humanizeCond(c) {
    c = stripOptMeta(c).trim();
    if (/^!?d_ex\(\)$/.test(c)) return null;
    if (/^global\.interact\s*==\s*0$/.test(c)) return null;
    if (/^global\.choice\s*!=\s*-1$/.test(c)) return null;
    if (/^!?instance_exists/.test(c)) return null;
    var m;
    if (m = c.match(/^room\s*(==|!=)\s*(?:room_)?(\w+)/)) return { label: (m[1] === '!=' ? 'Не в комнате: ' : 'В комнате: ') + roomRu(m[2]), meaningful: true };
    if (m = c.match(/^(?:[A-Za-z_]\w*\.)?(x|y)\s*(<=|>=|<|>|==)\s*(-?\d+)/)) return { label: 'В определённом месте комнаты', meaningful: true };
    if (m = c.match(/global\.chapter\s*(==|>=|<=|>|<)\s*(\d+)/)) return { label: 'Глава ' + m[1] + ' ' + m[2], meaningful: true };
    if (/scr_sideb_active\(\)/.test(c)) return { label: 'Weird Route активен', meaningful: true };
    if (/scr_sideb_get_phase/.test(c)) return { label: 'Weird Route (по фазе)', meaningful: true };
    if (m = c.match(/scr_havechar\(\s*"(\w+)"/)) return { label: charRu(m[1]) + ' в отряде', meaningful: true };
    if (m = c.match(/sprite_index\s*==\s*(?:spr_)?(\w+)/)) return { label: 'Осматриваешь: ' + m[1].replace(/^dw_|^lw_/, '').replace(/_/g, ' ').trim(), meaningful: true };
    if (m = c.match(/^(con|customcon|myinteract|talked|tempcon)\s*(==|>=|<=|>|<)\s*([\d.]+)/)) return { label: 'Состояние ' + m[3], meaningful: false };
    var cl = c.replace(/global\./g, '').replace(/scr_flag_get\((\d+)\)/g, 'флаг $1').replace(/scr_/g, '').replace(/\s+/g, ' ').trim();
    return { label: cl, meaningful: false };
  }

  function collapseLabeled(item, vars) {
    var labels = [item.h.label], cur = item.branch;
    while (cur.lines.length === 0) {
      var tr = [], grp = false;
      cur.children.forEach(function (ch) { var i = condInfo(ch.cond, vars); if (i.flags.length || i.choices.length) grp = true; else tr.push(ch); });
      if (grp || tr.length !== 1) break;
      var h = humanizeCond(tr[0].cond);
      if (!h) { cur = tr[0]; continue; }
      if (!h.meaningful) break;
      labels.push(h.label); cur = tr[0];
    }
    var uniq = [];
    labels.forEach(function (l) { if (uniq.indexOf(l) < 0) uniq.push(l); });
    return { label: uniq.join(' · '), branch: cur };
  }

  function renderInner(branch, focusKey, vars) {
    var html = '';
    var childMin = Infinity, childMax = -1;
    branch.children.forEach(function (ch) {
      if (ch.firstIdx != null && ch.firstIdx < childMin) childMin = ch.firstIdx;
      if (ch.lastIdx != null && ch.lastIdx > childMax) childMax = ch.lastIdx;
    });
    var preLines = [], postLines = [];
    branch.lines.forEach(function (n) {
      if (branch.children.length && n._idx != null && n._idx > childMax) postLines.push(n);
      else preLines.push(n);
    });
    preLines.forEach(function (n) { html += lineBoxHTML(n, focusKey); });
    var groups = [], gmap = {}, transparent = [];
    var lastGroup = null;
    var menuSeq = 0;
    branch.children.forEach(function (ch) {
      var info = condInfo(ch.cond, vars);
      if (info.flags.length || info.choices.length) {
        var d = decisionOf(ch.cond, vars);
        if (d.kind === 'choice' && /^значение /.test(d.value)) {
          var line = firstLineOf(ch);
          var ot2 = choicesLookup(info.choices[0], line);
          if (ot2) d.value = '«' + ot2 + '»';
        }
        var gk = d.groupKey;
        if (d.kind === 'choice' && gmap[gk] && gmap[gk].items.some(function (x) { return /иначе|другой/i.test(x.value || ''); })) {
          menuSeq++;
          gk = 'choice#' + menuSeq;
        }
        if (!gmap[gk]) { gmap[gk] = { head: d.head, kind: d.kind, flag: (d.kind === 'flag' ? Number(d.groupKey.slice(5)) : (info.flags.length ? info.flags[0] : null)), items: [] }; groups.push(gmap[gk]); }
        gmap[gk].items.push({ value: d.value, op: d.op, val: d.val, choiceVal: d.choiceVal, optKey: d.optKey, flagNum: gmap[gk].flag, branches: [ch] });
        lastGroup = gmap[gk];
      } else {
        var bareCond = stripOptMeta(ch.cond).trim();
        var vc = bareCond.match(/^([A-Za-z_]\w*(?:\.\w+)*)\s*(==|!=|>=|<=|>|<)\s*(-?\d+(?:\.\d+)?)\s*$/);
        if (vc && !/^global\.(choice|flag)\b/.test(vc[1]) && !/con$/.test(vc[1]) && vc[1] !== 'myinteract' && vc[1] !== 'talked') {
          var vgk = 'var:' + vc[1];
          if (!gmap[vgk]) { gmap[vgk] = { head: 'Зависит от ' + vc[1], kind: 'cond', flag: null, items: [] }; groups.push(gmap[vgk]); }
          gmap[vgk].items.push({ value: opLabel(vc[2], vc[3]), op: vc[2], val: vc[3], branches: [ch] });
          lastGroup = gmap[vgk];
          return;
        }
        if (bareCond === 'иначе' && lastGroup) {
          var hasElse = lastGroup.items.some(function (x) { return /иначе|другой/i.test(x.value || ''); });
          if (!hasElse) {
            var otherChoice = lastGroup.kind === 'choice' ? missingChoiceLabel(lastGroup.items, firstLineOf(ch)) : null;
            lastGroup.items.push({
              value: otherChoice ? otherChoice.value : (lastGroup.kind === 'choice' ? 'другой вариант' : 'иначе'),
              choiceVal: otherChoice ? otherChoice.choiceVal : null,
              branches: [ch]
            });
          } else {
            transparent.push(ch);
          }
          lastGroup = null;
        } else {
          transparent.push(ch);
          lastGroup = null;
        }
      }
    });


    groups.forEach(function (g) {
      if (g.kind === 'choice') return;
      g.items = g.items.filter(function (it) {
        return it.synthetic || (it.branches || []).some(branchHasText);
      });
    });
    groups = groups.filter(function (g) {
      if (g.kind === 'choice') return true;
      return g.items.some(function (it) { return !it.synthetic && (it.branches || []).some(branchHasText); });
    });

    groups.forEach(function (g) {
      if (g.kind !== 'flag') return;
      var eq = {};
      g.items.forEach(function (it) { if (it.op === '==') eq[it.val] = it; });
      var keep = [];
      g.items.forEach(function (it) {
        if (it.op === '!=') {
          var others = Object.keys(eq).filter(function (v) { return v !== String(it.val); });
          if (others.length === 1) { var tgt = eq[others[0]]; it.branches.forEach(function (b) { tgt.branches.push(b); }); return; }
        }
        if (it.op === '>=' || it.op === '>') {
          var thr = it.op === '>=' ? Number(it.val) : Number(it.val) + 1;
          var ff = g.flag != null ? flagFull(g.flag) : null;
          var hasDistinct = !!(ff && ff.v && ff.v[String(thr)]);
          var multipleEqVals = Object.keys(eq).length >= 2;
          if (thr > 0 && !hasDistinct && !multipleEqVals) {
            var keys = Object.keys(eq).map(Number);
            var target = null;
            if (eq[String(thr - 1)]) target = eq[String(thr - 1)];
            else if (eq[String(thr)]) target = eq[String(thr)];
            else {
              var lower = keys.filter(function (v) { return v < thr; }).sort(function (a, b) { return b - a; });
              if (lower.length) target = eq[String(lower[0])];
            }
            if (target) { it.branches.forEach(function (b) { target.branches.push(b); }); return; }
          }
        }
        if (it.op === '<=' || it.op === '<') {
          var thr2 = it.op === '<=' ? Number(it.val) : Number(it.val) - 1;
          var ff2 = g.flag != null ? flagFull(g.flag) : null;
          var hasDistinct2 = !!(ff2 && ff2.v && ff2.v[String(thr2)]);
          var multipleEqVals2 = Object.keys(eq).length >= 2;
          if (!hasDistinct2 && !multipleEqVals2) {
            var keys2 = Object.keys(eq).map(Number);
            var target2 = null;
            if (eq[String(thr2 + 1)]) target2 = eq[String(thr2 + 1)];
            else if (eq[String(thr2)]) target2 = eq[String(thr2)];
            else {
              var higher = keys2.filter(function (v) { return v > thr2; }).sort(function (a, b) { return a - b; });
              if (higher.length) target2 = eq[String(higher[0])];
            }
            if (target2) { it.branches.forEach(function (b) { target2.branches.push(b); }); return; }
          }
        }
        keep.push(it);
      });
      g.items = keep;
    });
    groups.forEach(function (g) {
      if (g.kind !== 'flag' || g.flag == null) return;
      var ff = flagFull(g.flag);
      if (!ff || !ff.v) return;
      var docKeys = Object.keys(ff.v);
      if (!docKeys.length || docKeys.length > 8) return;
      var coveredVals = {};
      g.items.forEach(function (it) {
        if (it.op === '==') coveredVals[String(it.val)] = true;
        if (/^-?\d+$/.test(it.val)) {
          var n = Number(it.val);
          docKeys.forEach(function (vk) {
            if (!/^-?\d+$/.test(vk)) return;
            var dn = Number(vk);
            if (it.op === '>=' && dn >= n) coveredVals[vk] = true;
            else if (it.op === '>' && dn > n) coveredVals[vk] = true;
            else if (it.op === '<=' && dn <= n) coveredVals[vk] = true;
            else if (it.op === '<' && dn < n) coveredVals[vk] = true;
            else if (it.op === '!=' && dn !== n) coveredVals[vk] = true;
          });
        }
        if (it.flagNum != null && it.op && it.op !== '!=') {
          var lab = flagValueLabel(it.flagNum, it.op, it.val);
          if (lab) {
            docKeys.forEach(function (vk) { if (ff.v[vk] === lab) coveredVals[vk] = true; });
          }
        }
      });
      var added = [];
      docKeys.forEach(function (vk) {
        if (coveredVals[vk]) return;
        added.push({ value: opLabel('==', vk), op: '==', val: vk, flagNum: g.flag, branches: [], synthetic: true });
      });
      if (added.length) {
        g.items = g.items.concat(added).sort(function (a, b) {
          var av = (a.op === '==' && /^-?\d+$/.test(a.val)) ? Number(a.val) : 9999;
          var bv = (b.op === '==' && /^-?\d+$/.test(b.val)) ? Number(b.val) : 9999;
          return av - bv;
        });
      }
    });
    var forkKids = [], flowKids = [];
    transparent.forEach(function (ch) {
      var h = humanizeCond(ch.cond);
      if (h && h.meaningful && branchHasText(ch)) forkKids.push({ h: h, branch: ch });
      else flowKids.push(ch);
    });
    flowKids.forEach(function (ch) { html += renderInner(ch, focusKey, vars); });
    if (forkKids.length) {
      var items = forkKids.map(function (it) { return collapseLabeled(it, vars); });
      if (items.length === 1) {
        html += '<div class="fbox decision gate fork-state"><span class="fork-ic"></span><span class="fork-title">Показывается, только если: ' + escapeHtml(items[0].label) + '</span></div>';
        html += '<div class="flow gate-flow">' + renderInner(items[0].branch, focusKey, vars) + '</div>';
      } else {
        html += '<div class="fbox decision fork-state"><span class="fork-ic"></span><span class="fork-title">Зависит от ситуации</span><span class="fork-n">' + items.length + ' ' + plural(items.length, 'ветка', 'ветки', 'веток') + '</span></div>';
        html += '<ul class="kids fork-state">';
        items.forEach(function (it) {
          html += '<li><div class="kid-label">' + escapeHtml(it.label) + '</div><div class="flow">' + renderInner(it.branch, focusKey, vars) + '</div></li>';
        });
        html += '</ul>';
      }
    }
    groups.forEach(function (g) {
      var n = g.items.length;
      if (n === 1) {
        var it1 = g.items[0], body1 = '';
        it1.branches.forEach(function (b) { body1 += renderInner(b, focusKey, vars); });
        html += '<div class="fbox decision gate fork-' + g.kind + '"><span class="fork-ic"></span><span class="fork-title">' + escapeHtml(gateSentence(g.kind, g.head, it1)) + '</span>' + (g.flag ? flagBulb(g.flag) : '') + '</div>';
        html += '<div class="flow gate-flow">' + (body1 || '<div class="col-end">Ветка заканчивается после выбора</div>') + '</div>';
        return;
      }
      var cnt = g.kind === 'choice' ? plural(n, 'вариант', 'варианта', 'вариантов') : plural(n, 'ветка', 'ветки', 'веток');
      var htitle = g.kind === 'flag' ? escapeHtml(flagHeadParen(g.head)) + ' — что показывается при разных значениях' : escapeHtml(g.head);
      html += '<div class="fbox decision fork-' + g.kind + '"><span class="fork-ic"></span><span class="fork-title">' + htitle + '</span>' + (g.flag ? flagBulb(g.flag) : '') + '<span class="fork-n">' + n + ' ' + cnt + '</span></div>';
      html += '<ul class="kids fork-' + g.kind + '">';
      g.items.forEach(function (it) {
        var body = '';
        it.branches.forEach(function (b) { body += renderInner(b, focusKey, vars); });
        var lab;
        if (g.kind === 'flag' && it.op) {
          lab = opLabel(it.op, it.val);
        } else { lab = it.value; }
        var emptyMsg = it.synthetic
          ? '<div class="col-end synthetic">Нет особого диалога в этой ветке — далее общее продолжение</div>'
          : '<div class="col-end">Ветка заканчивается после выбора</div>';
        html += '<li><div class="kid-label' + (it.synthetic ? ' synthetic' : '') + '">' + escapeHtml(lab) + '</div><div class="flow">' + (body || emptyMsg) + '</div></li>';
      });
      html += '</ul>';
    });
    if (postLines.length && branch.children.length) {
      html += '<div class="post-merge-bar"><span>Далее (общий поток)</span></div>';
    }
    postLines.forEach(function (n) { html += lineBoxHTML(n, focusKey); });
    return html;
  }

  function stateVarsOf(unit) {
    var cnt = {}, values = {};
    function add(name, value, weight) {
      cnt[name] = (cnt[name] || 0) + (weight || 1);
      if (value != null) {
        if (!values[name]) values[name] = {};
        values[name][String(value)] = 1;
      }
    }
    function scan(conds) {
      (conds || []).forEach(function (c) {
        var bare = stripOptMeta(c);
        var re = /\b([A-Za-z_]\w*)\s*==\s*(-?\d+(?:\.\d+)?)/g;
        var m;
        while ((m = re.exec(bare))) {
          var name = m[1];
          if (/con$/.test(name) || name === 'myinteract' || name === 'talked') {
            add(name, m[2], 1);
          }
        }
      });
    }
    (unit.nodes || []).forEach(function (n) { scan(n.cond); });
    if (unit.transitions && unit.transitions.length) {
      unit.transitions.forEach(function (tr) {
        add(tr.var, tr.from, 2);
        scan(tr.guard);
      });
    } else {
      (unit.consets || []).forEach(function (s) { scan(s.cond); });
    }
    var vars = Object.keys(cnt).filter(function (v) { return cnt[v] >= 2; });
    vars.sort(function (a, b) {
      var d = cnt[b] - cnt[a];
      if (d) return d;
      if (a === 'con') return -1;
      if (b === 'con') return 1;
      return a.localeCompare(b);
    });
    if (vars.length > 1) {
      vars = vars.filter(function (v) {
        var distinct = values[v] ? Object.keys(values[v]).length : 0;
        return !/^(customcon|tempcon)$/.test(v) || distinct > 1;
      });
    }
    return vars;
  }
  function stateVarOf(unit) {
    var vars = stateVarsOf(unit);
    return vars.length ? vars[0] : null;
  }
  function splitStateCond(cond, sv) {
    var st = null, rest = [];
    var re = new RegExp('^' + sv + '\\s*==\\s*(-?\\d+(?:\\.\\d+)?)$');
    (cond || []).forEach(function (c) {
      splitCond(c).forEach(function (atom) {
        var bare = stripOptMeta(atom).trim();
        var m = bare.match(re);
        if (m) st = Number(m[1]); else rest.push(atom);
      });
    });
    return { state: st, rest: rest };
  }
  function buildStateGraph(unit, sv) {
    var states = {};
    function ensure(v) { if (!states[v]) states[v] = { lines: [], exits: [] }; return states[v]; }
    (unit.nodes || []).forEach(function (n) {
      var s = splitStateCond(n.cond, sv);
      var key = s.state == null ? '__root' : s.state;
      ensure(key).lines.push({ key: n.key, speaker: n.speaker, en: n.en, ja: n.ja, cond: s.rest });
    });
    if (unit.transitions && unit.transitions.length) {
      unit.transitions.forEach(function (tr) {
        if (tr.var !== sv) return;
        var from = tr.from == null ? '__root' : tr.from;
        ensure(from).exits.push({ to: tr.to, guard: tr.guard || [], line: tr.line, order: tr.order });
      });
    } else {
      (unit.consets || []).forEach(function (cs) {
        if (cs.var !== sv) return;
        var s = splitStateCond(cs.cond, sv);
        var from = s.state == null ? '__root' : s.state;
        ensure(from).exits.push({ to: cs.to, guard: s.rest });
      });
    }
    return states;
  }
  function exitGuardKind(guard, vars) {
    for (var i = 0; i < guard.length; i++) {
      var c = guard[i];
      var bare = stripOptMeta(c);
      var info = condInfo(c, vars);
      var choiceEq = bare.match(/^\s*global\.choice\s*==\s*(\d+)\s*$/);
      if (choiceEq) return { kind: 'choice', val: Number(choiceEq[1]), optKey: info.optKey };
      var choiceNot = bare.match(/^\s*global\.choice\s*!=\s*(\d+)\s*$/);
      if (choiceNot) {
        var opts = choiceOptionsAt(null, currentStateNum), alternatives = [];
        opts.forEach(function (label, idx) {
          if (label && idx !== Number(choiceNot[1])) alternatives.push({ idx: idx, label: label });
        });
        if (alternatives.length === 1) {
          return { kind: 'choice', val: alternatives[0].idx, label: '«' + alternatives[0].label + '»' };
        }
      }
      var sm = bare.match(/^\s*(?:global\.flag\[|scr_flag_get\()\s*(\d+)\s*[\])]?\s*(==|!=|>=|<=|>|<)\s*(-?\d+)\s*$/);
      if (sm) return { kind: 'flag', f: Number(sm[1]), op: sm[2], val: sm[3] };
    }
    for (var j = guard.length - 1; j >= 0; j--) {
      var bj = stripOptMeta(guard[j]).trim();
      if (!bj) continue;
      if (bj === 'иначе') return { kind: 'cond', isElse: true, distinct: null };
      if (/^global\.choice\b/.test(bj)) continue;
      if (isFlattenable(bj)) continue;
      return { kind: 'cond', isElse: false, distinct: bj };
    }
    return null;
  }
  function copyVisited(v) { var o = {}; for (var k in v) o[k] = 1; return o; }
  function stateHasText(states, N, seen) {
    seen = seen || {};
    if (seen[N]) return false; seen[N] = 1;
    var st = states[N]; if (!st) return false;
    if ((st.lines || []).some(nodeHasText)) return true;
    return (st.exits || []).some(function (e) { return e.to !== -1 && e.to !== 0 && stateHasText(states, e.to, seen); });
  }
  function firstLineOfState(states, N) {
    var st = states[N], minLine = Infinity;
    if (!st) return null;
    (st.lines || []).forEach(function (n) {
      var m = n.key && n.key.match(/_gml_(\d+)_\d+/);
      if (m) minLine = Math.min(minLine, Number(m[1]));
    });
    return isFinite(minLine) ? minLine : null;
  }
  function forkHTML(kind, head, n, items) {
    var cnt = kind === 'choice' ? plural(n, 'вариант', 'варианта', 'вариантов') : plural(n, 'ветка', 'ветки', 'веток');
    var h = '<div class="fbox decision fork-' + kind + '"><span class="fork-ic"></span><span class="fork-title">' + escapeHtml(head) + '</span><span class="fork-n">' + n + ' ' + cnt + '</span></div>';
    h += '<ul class="kids fork-' + kind + '">';
    items.forEach(function (it) {
      var debugAttrs = it.choiceVal != null ? ' data-choice-val="' + escapeHtml(String(it.choiceVal)) + '"' + (it.optKey ? ' data-opt-key="' + escapeHtml(it.optKey) + '"' : '') : '';
      h += '<li' + debugAttrs.replace(/\u0002/g, '|') + '><div class="kid-label">' + escapeHtml(it.label) + '</div><div class="flow">' + (it.body || '<div class="col-end">Ветка заканчивается после выбора</div>') + '</div></li>';
    });
    h += '</ul>';
    return h;
  }
  function renderStateBody(state, focusKey, vars) {
    if (!state || !state.lines.length) return '';
    var nodes = state.lines.map(function (l) { return { key: l.key, speaker: l.speaker, en: l.en, ja: l.ja, cond: l.cond }; });
    return renderInner(buildTree(nodes, vars), focusKey, vars);
  }
  function renderStateNode(N, states, sv, focusKey, vars, path, rendered, depth) {
    if (path[N] || depth > 80) return '';

    if (rendered[N]) {
      var stx = states[N] || {};
      var lc = (stx.lines || []).filter(nodeHasText).length;
      return '<div class="post-merge-bar"><span>Общее продолжение (состояние ' + N +
        (lc ? ', ' + lc + ' ' + plural(lc, 'строка', 'строки', 'строк') : '') + ') — показано выше</span></div>';
    }
    path[N] = 1; rendered[N] = 1;
    var st = states[N];
    if (!st) return '';
    var prevState = currentStateNum;
    currentStateNum = (typeof N === 'number') ? N : null;
    var html = renderStateBody(st, focusKey, vars);
    var choiceExits = [], flagGroups = {}, flagOrder = [], condExits = [], plain = [];
    (st.exits || []).forEach(function (e) {
      if (e.to === -1) return;
      var g = exitGuardKind(e.guard, vars);
      if (!g) { plain.push(e); return; }

      if ((g.kind === 'flag' || (g.kind === 'cond' && !g.isElse)) && !stateHasText(states, e.to)) return;
      if (g.kind === 'choice') choiceExits.push({ e: e, g: g });
      else if (g.kind === 'flag') { var fk = 'flag:' + g.f; if (!flagGroups[fk]) { flagGroups[fk] = { f: g.f, items: [] }; flagOrder.push(fk); } flagGroups[fk].items.push({ e: e, g: g }); }
      else condExits.push({ e: e, g: g });
    });
    if (choiceExits.length && condExits.some(function (x) { return x.g.isElse; })) {
      var choiceContextLine = null;
      choiceExits.forEach(function (x) {
        var line = firstLineOfState(states, x.e.to);
        if (line != null && (choiceContextLine == null || line < choiceContextLine)) choiceContextLine = line;
      });
      var missingExitChoice = missingChoiceLabel(choiceExits.map(function (x) { return { choiceVal: x.g.val, optKey: x.g.optKey }; }), choiceContextLine, (typeof N === 'number' ? N : null));
      if (missingExitChoice) {
        var remainingCondExits = [];
        condExits.forEach(function (x) {
          if (x.g.isElse) {
            choiceExits.push({ e: x.e, g: { kind: 'choice', val: missingExitChoice.choiceVal, label: missingExitChoice.value } });
          } else {
            remainingCondExits.push(x);
          }
        });
        condExits = remainingCondExits;
      }
    }
    var choiceMenuLine = null;
    if (choiceExits.length) {
      var usedChoices = {};
      choiceExits.forEach(function (x) {
        if (x.g.val != null) usedChoices[String(x.g.val)] = 1;
        if (x.e.line != null && (choiceMenuLine == null || x.e.line < choiceMenuLine)) choiceMenuLine = x.e.line;
      });
      var knownOptions = choiceOptionsAt(choiceMenuLine, (typeof N === 'number' ? N : null));
      knownOptions.forEach(function (label, idx) {
        if (label && !usedChoices[String(idx)]) choiceExits.push({ e: { to: -1, line: choiceMenuLine }, g: { kind: 'choice', val: idx, label: '«' + label + '»' } });
      });
    }
    if (choiceExits.length) {
      var ct = {}; choiceExits.forEach(function (x) { ct[x.e.to] = 1; });
      if (Object.keys(ct).length === 1) { plain.push({ to: choiceExits[0].e.to }); choiceExits = []; }
    }
    flagOrder = flagOrder.filter(function (fk) {
      var grp = flagGroups[fk], ft = {}; grp.items.forEach(function (x) { ft[x.e.to] = 1; });
      if (Object.keys(ft).length === 1) { plain.push({ to: grp.items[0].e.to }); return false; }
      return true;
    });
    if (condExits.length) {
      var dt = {}; condExits.forEach(function (x) { dt[x.e.to] = 1; });
      if (Object.keys(dt).length === 1) { plain.push({ to: condExits[0].e.to }); condExits = []; }
    }
    if (choiceExits.length) {
      var groupedChoiceExits = [], groupedChoiceMap = {};
      choiceExits.forEach(function (x) {
        var key = x.g.val != null ? String(x.g.val) : ('label:' + (x.g.label || ''));
        if (!groupedChoiceMap[key]) { groupedChoiceMap[key] = { items: [] }; groupedChoiceExits.push(groupedChoiceMap[key]); }
        groupedChoiceMap[key].items.push(x);
      });
      choiceExits = groupedChoiceExits;
      rendered.__f = (rendered.__f || 0) + 1;
      html += forkHTML('choice', 'Выбор игрока', choiceExits.length, choiceExits.map(function (x) {
        var first = x.items[0], g = first.g;
        var stateOpts = choiceOptionsAt(choiceMenuLine, (typeof N === 'number' ? N : null));
        var ot = g.label || optText(g.optKey) || (stateOpts && stateOpts[g.val]) || choicesLookup(g.val, choiceMenuLine);
        var lab = g.label || (ot ? '«' + ot + '»' : 'значение ' + g.val);
        var useful = x.items.filter(function (it) { return stateHasText(states, it.e.to); });
        if (!useful.length) useful = [first];
        var seenTargets = {}, body = '';
        useful.forEach(function (it) {
          if (seenTargets[it.e.to]) return;
          seenTargets[it.e.to] = 1;
          body += renderStateNode(it.e.to, states, sv, focusKey, vars, copyVisited(path), rendered, depth + 1);
        });
        return { label: lab, body: body, choiceVal: g.val, optKey: g.optKey };
      }));
    }
    flagOrder.forEach(function (fk) {
      var grp = flagGroups[fk];
      var mean = flagMeaning(grp.f);
      rendered.__f = (rendered.__f || 0) + 1;
      html += forkHTML('flag', 'Флаг ' + grp.f + (mean ? ' — ' + mean : ''), grp.items.length, grp.items.map(function (x) {
        return { label: opLabel(x.g.op, x.g.val), body: renderStateNode(x.e.to, states, sv, focusKey, vars, copyVisited(path), rendered, depth + 1) };
      }));
    });
    if (condExits.length) {
      rendered.__f = (rendered.__f || 0) + 1;
      var elseSeenC = 0;
      html += forkHTML('cond', 'Развилка по условию', condExits.length, condExits.map(function (x) {
        var lab;
        if (x.g.isElse) { elseSeenC++; lab = elseSeenC > 1 ? ('иначе (' + elseSeenC + ')') : 'иначе'; }
        else lab = x.g.distinct ? ('если: ' + humanizeCondShort(x.g.distinct)) : 'условие выполнено';
        return { label: lab, body: renderStateNode(x.e.to, states, sv, focusKey, vars, copyVisited(path), rendered, depth + 1) };
      }));
    }
    plain.forEach(function (e) { html += renderStateNode(e.to, states, sv, focusKey, vars, path, rendered, depth + 1); });
    currentStateNum = prevState;
    return html;
  }
  function renderGraph(unit, focusKey, forcedStateVar) {
    var vars = unit.vars || {};
    var sv = forcedStateVar || stateVarOf(unit);
    if (!sv) return null;
    var states = buildStateGraph(unit, sv);
    var keys = Object.keys(states).filter(function (k) { return k !== '__root'; });
    if (!keys.length) return null;
    var targets = {};
    keys.forEach(function (k) { states[k].exits.forEach(function (e) { if (e.to !== -1 && e.to !== 0) targets[e.to] = 1; }); });
    if (states['__root']) states['__root'].exits.forEach(function (e) { if (e.to !== -1 && e.to !== 0) targets[e.to] = 1; });
    var html = '', path = {}, rendered = {};
    if (states['__root']) html += renderStateNode('__root', states, sv, focusKey, vars, path, rendered, 0);
    var roots = keys.map(Number).filter(function (v) { return !targets[v] && !rendered[v]; }).sort(function (a, b) { return a - b; });
    if (!roots.length) { roots = keys.map(Number).filter(function (v) { return !rendered[v]; }); if (!roots.length) roots = [Math.min.apply(null, keys.map(Number))]; }
    function entryMarker(stateNum) {
      var st = states[stateNum] || {};
      var lcount = (st.lines || []).length;
      var hint = lcount ? ' (' + lcount + ' ' + plural(lcount, 'строка', 'строки', 'строк') + ' диалога)' : '';
      return '<div class="entry-bar"><span class="entry-bar-ic"></span><span class="entry-bar-title">Альтернативная точка входа · состояние ' + stateNum + '</span><span class="entry-bar-sub">' + hint + '</span></div>';
    }
    function hasContent(stateNum, seen) {
      if (!seen) seen = {};
      if (seen[stateNum]) return false;
      seen[stateNum] = 1;
      var st = states[stateNum];
      if (!st) return false;
      if (st.lines && st.lines.length) return true;
      return (st.exits || []).some(function (e) { return e.to !== -1 && e.to !== 0 && hasContent(e.to, seen); });
    }
    roots.forEach(function (r) {
      if (rendered[r]) return;
      if (hasContent(r)) html += entryMarker(r);
      html += renderStateNode(r, states, sv, focusKey, vars, path, rendered, 0);
    });
    keys.map(Number).sort(function (a, b) { return a - b; }).forEach(function (v) {
      if (!rendered[v] && states[v].lines.length) {
        html += entryMarker(v);
        html += renderStateNode(v, states, sv, focusKey, vars, {}, rendered, 0);
      }
    });
    if (!rendered.__f) return null;
    return html || null;
  }

  function renderBranches(unit, focusKey) {
    var nodes = unit.nodes || [];
    var vars = unit.vars || {};
    if (!nodes.length) return '<div class="dlg-empty">Для этой строки нет реконструированного диалога.</div>';
    var dynamicNote = '';
    if (unit.stateExprs && unit.stateExprs.length) {
      var dynamicSeen = {}, dynamicRows = [];
      unit.stateExprs.forEach(function (x) {
        var label = x.var + ' = ' + x.expr;
        if (dynamicSeen[label]) return;
        dynamicSeen[label] = 1;
        dynamicRows.push('<code>' + escapeHtml(label) + '</code>');
      });
      dynamicNote = '<div class="dynamic-state-note">Точка входа задаётся параметрами экземпляра в игре: ' + dynamicRows.join(', ') + '. Ни одна возможная ветка ниже не скрыта.</div>';
    }
    var stateVars = stateVarsOf(unit);
    if (stateVars.length > 1) {
      var byVar = {}, common = [];
      stateVars.forEach(function (sv) { byVar[sv] = []; });
      nodes.forEach(function (n) {
        var owner = null;
        for (var i = 0; i < stateVars.length; i++) {
          if (splitStateCond(n.cond, stateVars[i]).state != null) { owner = stateVars[i]; break; }
        }
        if (owner) byVar[owner].push(n); else common.push(n);
      });
      var sections = [];
      if (common.length) {
        sections.push('<div class="state-machine-bar"><span>Общие реплики</span></div>' +
          renderInner(buildTree(common, vars), focusKey, vars));
      }
      var machineNumber = 0;
      stateVars.forEach(function (sv) {
        var machineNodes = byVar[sv];
        if (!machineNodes.length) return;
        machineNumber++;
        var machine = {};
        for (var k in unit) machine[k] = unit[k];
        machine.nodes = machineNodes;
        if (unit.transitions) machine.transitions = unit.transitions.filter(function (tr) { return tr.var === sv; });
        if (unit.consets) machine.consets = unit.consets.filter(function (tr) { return tr.var === sv; });
        var graph = renderGraph(machine, focusKey, sv);
        var body = graph || renderInner(buildTree(machineNodes, vars), focusKey, vars);
        sections.push('<div class="state-machine-bar"><span>Независимый сценарий ' + machineNumber + '</span></div>' + body);
      });
      if (sections.length) return dynamicNote + '<div class="flow">' + sections.join('') + '</div>';
    }
    var g = renderGraph(unit, focusKey, stateVars[0]);
    if (g) return dynamicNote + '<div class="flow">' + g + '</div>';
    return dynamicNote + '<div class="flow">' + renderInner(buildTree(nodes, vars), focusKey, vars) + '</div>';
  }

  function setApplies(setCond, lineCond) {
    var a = setCond || [], b = lineCond || [], n = Math.min(a.length, b.length);
    for (var i = 0; i < n; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  function renderEffects(focusNode, unit) {
    var sets = (unit && unit.sets) || [];
    if (!sets.length) return '';
    var lc = focusNode ? (focusNode.cond || []) : [];
    var seen = {}, chips = [];
    sets.forEach(function (s) {
      if (!setApplies(s.cond, lc)) return;
      var k = s.f + '=' + s.v;
      if (seen[k]) return; seen[k] = 1;
      var mean = flagMeaning(s.f);
      chips.push('<span class="aff-chip set">Флаг ' + s.f + (mean ? ' — ' + escapeHtml(mean) : '') + ' <b>= ' + escapeHtml(s.v) + '</b></span>');
    });
    return chips.join('');
  }

  function deriveUnitId(key) {
    var i = key.indexOf('_slash_');
    if (i < 0) return null;
    var obj = key.slice(0, i);
    var rest = key.slice(i + 7).replace(/_gml_\d+_\d+.*$/, '').replace(/_+$/, '');
    if (!rest || rest === obj) return 'gml_GlobalScript_' + obj;
    return 'gml_Object_' + obj + '_' + rest;
  }
  function resolveUnitId(key) {
    if (curDlg && curDlg.keyToUnit && curDlg.keyToUnit[key]) return curDlg.keyToUnit[key];
    var d = deriveUnitId(key);
    if (d && curDlg && curDlg.units && curDlg.units[d]) return d;
    return null;
  }
  function singleLineHTML(key) {
    var row = keyText[key] || dlgText[key];
    var en = row ? cleanText(row[1]) : '';
    var ja = row ? cleanText(row[2]) : '';
    return '<div class="flow"><div class="fbox"><div class="dlg-line here">' +
      '<div class="en">' + (en ? escapeHtml(en) : '<span class="empty-cell">—</span>') + '</div>' +
      (ja ? '<div class="ja">' + escapeHtml(ja) + '</div>' : '') +
      '<div class="kid">' + escapeHtml(key) + '</div></div></div></div>';
  }

  function indexedCollection(name) {
    var m = String(name || '').match(/^(.*)\[(\d+)\]$/);
    return m ? { base: m[1], index: Number(m[2]) } : null;
  }

  function stateSceneScope(unit, focus) {
    var vars = stateVarsOf(unit);
    for (var vi = 0; vi < vars.length; vi++) {
      var sv = vars[vi];
      var focusState = splitStateCond(focus.cond, sv).state;
      if (focusState == null) continue;
      var present = {}, adjacency = {};
      (unit.nodes || []).forEach(function (n) {
        var state = splitStateCond(n.cond, sv).state;
        if (state != null) present[String(state)] = 1;
      });
      function link(a, b) {
        a = String(a);
        b = String(b);
        if (!adjacency[a]) adjacency[a] = [];
        if (!adjacency[b]) adjacency[b] = [];
        if (adjacency[a].indexOf(b) < 0) adjacency[a].push(b);
        if (adjacency[b].indexOf(a) < 0) adjacency[b].push(a);
      }
      (unit.transitions || []).forEach(function (tr) {
        if (tr.var !== sv || tr.from == null) return;
        if (present[String(tr.from)] && present[String(tr.to)]) link(tr.from, tr.to);
      });
      if (!unit.transitions || !unit.transitions.length) {
        (unit.consets || []).forEach(function (cs) {
          if (cs.var !== sv) return;
          var from = splitStateCond(cs.cond, sv).state;
          if (from != null && present[String(from)] && present[String(cs.to)]) link(from, cs.to);
        });
      }
      var selected = {}, queue = [String(focusState)];
      while (queue.length) {
        var current = queue.shift();
        if (selected[current]) continue;
        selected[current] = 1;
        (adjacency[current] || []).forEach(function (next) {
          if (!selected[next]) queue.push(next);
        });
      }
      var sceneNodes = (unit.nodes || []).filter(function (n) {
        var state = splitStateCond(n.cond, sv).state;
        return state != null && selected[String(state)];
      });
      if (!sceneNodes.length) continue;
      var sceneTransitions = (unit.transitions || []).filter(function (tr) {
        return tr.var === sv && tr.from != null && selected[String(tr.from)];
      });
      var sceneConsets = (unit.consets || []).filter(function (cs) {
        if (cs.var !== sv) return false;
        var from = splitStateCond(cs.cond, sv).state;
        return from != null && selected[String(from)];
      });
      return {
        nodes: sceneNodes,
        transitions: sceneTransitions,
        consets: sceneConsets,
        kind: 'scene',
        stateVar: sv,
        states: Object.keys(selected).map(Number).sort(function (a, b) { return a - b; })
      };
    }
    return null;
  }

  function scriptCaseOf(node) {
    var found = null;
    (node.cond || []).some(function (condition) {
      return splitCond(condition).some(function (atom) {
        var match = stripOptMeta(atom).trim().match(/^(arg|argument)(\d+)\s*==\s*(-?\d+(?:\.\d+)?)$/);
        if (!match) return false;
        found = { name: match[1] + match[2], index: Number(match[2]), value: Number(match[3]), rawValue: match[3] };
        return true;
      });
    });
    return found;
  }

  function optionKeysOf(node) {
    var keys = [];
    (node.cond || []).forEach(function (condition) {
      var matcher = /\u0001([A-Za-z0-9_]+(?:\u0002[A-Za-z0-9_]+)*)/g;
      var match;
      while ((match = matcher.exec(String(condition)))) {
        match[1].split('\u0002').forEach(function (key) {
          if (keys.indexOf(key) < 0) keys.push(key);
        });
      }
    });
    return keys;
  }

  var scriptCaseIndexes = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function scriptCaseKey(scriptCase) {
    return 'arg' + scriptCase.index + '=' + scriptCase.value;
  }

  function scriptCaseIndex(unit) {
    if (scriptCaseIndexes && scriptCaseIndexes.has(unit)) return scriptCaseIndexes.get(unit);
    var index = { cases: {}, references: {} };
    (unit.nodes || []).forEach(function (node) {
      var scriptCase = scriptCaseOf(node);
      if (!scriptCase) return;
      var key = scriptCaseKey(scriptCase);
      if (!index.cases[key]) index.cases[key] = { scriptCase: scriptCase, nodes: [] };
      index.cases[key].nodes.push(node);
      optionKeysOf(node).forEach(function (optionKey) {
        if (!index.references[optionKey]) index.references[optionKey] = [];
        if (index.references[optionKey].indexOf(key) < 0) index.references[optionKey].push(key);
      });
    });
    if (scriptCaseIndexes) scriptCaseIndexes.set(unit, index);
    return index;
  }

  function scriptCaseScope(unit, focus) {
    if (unit.ev !== 'script') return null;
    var index = scriptCaseIndex(unit);
    var referencedCases = index.references[focus.key] || [];
    var scriptCase = referencedCases.length === 1 ? index.cases[referencedCases[0]].scriptCase : scriptCaseOf(focus);
    if (!scriptCase) return null;
    var indexedCase = index.cases[scriptCaseKey(scriptCase)];
    var scoped = indexedCase ? indexedCase.nodes : [];
    if (scoped.length < 2) return null;
    return {
      nodes: scoped,
      kind: 'scriptCase',
      caseName: scriptCase.name,
      caseValue: scriptCase.rawValue,
      entry: referencedCases.length === 1 ? focus : null
    };
  }

  function sourceLinesAreNear(left, right) {
    var a = Number(left.line), b = Number(right.line);
    return isFinite(a) && isFinite(b) && b >= a && b - a <= 2;
  }

  function conditionPathStartsWith(path, prefix) {
    if (prefix.length > path.length) return false;
    for (var i = 0; i < prefix.length; i++) {
      if (path[i] !== prefix[i]) return false;
    }
    return true;
  }

  function sequenceScope(unit, focus) {
    if (focus.group == null) return null;
    var nodes = unit.nodes || [];
    var at = nodes.indexOf(focus);
    if (at < 0) return null;
    var start = at, end = at;
    while (start > 0 && nodes[start - 1].group === focus.group) start--;
    while (end + 1 < nodes.length && nodes[end + 1].group === focus.group) end++;
    var signature = JSON.stringify(focus.cond || []);
    for (var own = start; own <= end; own++) {
      if (JSON.stringify(nodes[own].cond || []) !== signature) {
        var focusPath = focus.cond || [];
        var lineage = nodes.slice(start, end + 1).filter(function (node) {
          var path = node.cond || [];
          return conditionPathStartsWith(path, focusPath) || conditionPathStartsWith(focusPath, path);
        });
        return { nodes: lineage.length ? lineage : [focus], kind: 'lineage' };
      }
    }
    if (!(focus.cond || []).length) return { nodes: nodes.slice(start, end + 1), kind: 'dialog' };
    var expanded = false;
    while (start > 0) {
      var previousEnd = start - 1;
      var previousGroup = nodes[previousEnd].group;
      if (previousGroup == null || JSON.stringify(nodes[previousEnd].cond || []) !== signature) break;
      var previousStart = previousEnd;
      while (previousStart > 0 && nodes[previousStart - 1].group === previousGroup) previousStart--;
      var previousMatches = true;
      for (var pi = previousStart; pi <= previousEnd; pi++) {
        if (JSON.stringify(nodes[pi].cond || []) !== signature) { previousMatches = false; break; }
      }
      if (!previousMatches || !sourceLinesAreNear(nodes[previousEnd], nodes[start])) break;
      start = previousStart;
      expanded = true;
    }
    while (end + 1 < nodes.length) {
      var nextStart = end + 1;
      var nextGroup = nodes[nextStart].group;
      if (nextGroup == null || JSON.stringify(nodes[nextStart].cond || []) !== signature) break;
      var nextEnd = nextStart;
      while (nextEnd + 1 < nodes.length && nodes[nextEnd + 1].group === nextGroup) nextEnd++;
      var nextMatches = true;
      for (var ni = nextStart; ni <= nextEnd; ni++) {
        if (JSON.stringify(nodes[ni].cond || []) !== signature) { nextMatches = false; break; }
      }
      if (!nextMatches || !sourceLinesAreNear(nodes[end], nodes[nextStart])) break;
      end = nextEnd;
      expanded = true;
    }
    return { nodes: nodes.slice(start, end + 1), kind: expanded ? 'sequence' : 'dialog' };
  }

  function dialogScope(unit, focus) {
    if (!unit || !focus) return { nodes: (unit && unit.nodes) || [], kind: 'block' };
    var nodes = unit.nodes || [];
    if (focus.collectionRef) {
      var target = null;
      for (var refIdx = 0; refIdx < nodes.length; refIdx++) {
        if (nodes[refIdx].collectionName === focus.collectionRef && nodes[refIdx].collection) {
          target = nodes[refIdx];
          break;
        }
      }
      if (target) {
        var referenced = nodes.filter(function (n) { return n.collection === target.collection; });
        if (referenced.length) return {
          nodes: referenced,
          kind: 'collection',
          name: focus.collectionRef,
          type: target.collectionType || focus.collectionRefType || null,
          entry: focus
        };
      }
    }
    if (focus.collection) {
      var indexed = indexedCollection(focus.collectionName);
      if (indexed && focus.collectionType === 'textArray') {
        var family = nodes.filter(function (n) {
          var ni = indexedCollection(n.collectionName);
          return ni && ni.base === indexed.base && n.collectionType === focus.collectionType;
        });
        var familyNames = {};
        family.forEach(function (n) { familyNames[n.collectionName] = 1; });
        if (Object.keys(familyNames).length > 1) {
          return {
            nodes: family,
            kind: 'collectionFamily',
            name: indexed.base,
            type: 'textArrayFamily'
          };
        }
      }
      var collected = nodes.filter(function (n) { return n.collection === focus.collection; });
      if (collected.length) return {
        nodes: collected,
        kind: 'collection',
        name: focus.collectionName || focus.collection,
        type: focus.collectionType || null
      };
    }
    var stateScene = stateSceneScope(unit, focus);
    if (stateScene && stateScene.nodes.length > 1) return stateScene;
    var scriptCase = scriptCaseScope(unit, focus);
    if (scriptCase) return scriptCase;
    var sequence = sequenceScope(unit, focus);
    if (sequence) return sequence;

    var at = nodes.indexOf(focus);
    if (at < 0) return { nodes: nodes, kind: 'block' };
    var signature = JSON.stringify(focus.cond || []);
    var start = at, end = at;
    while (start > 0 && JSON.stringify(nodes[start - 1].cond || []) === signature) start--;
    while (end + 1 < nodes.length && JSON.stringify(nodes[end + 1].cond || []) === signature) end++;
    return { nodes: nodes.slice(start, end + 1), kind: 'branch' };
  }

  function collectionTitle(name, type) {
    if (type === 'rhythmLyrics') return 'Текст песни';
    if (type === 'customLyrics') return name ? 'Текст песни «' + name + '»' : 'Текст песни';
    if (type === 'textArrayFamily') return 'Диалоговая последовательность «' + name + '»';
    if (type === 'textArray') return 'Текстовый массив «' + name + '»';
    if (type === 'pushSequence') return 'Последовательность «' + name + '»';
    if (name === 'stopActions') return 'Ветка «Stop»';
    if (name === 'proceedActions') return 'Ветка «Proceed»';
    return 'Сценарная ветка ' + name;
  }

  function renderCollection(unit, focusKey, name, type, entry) {
    var byIndex = {}, order = [];
    (unit.nodes || []).forEach(function (n) {
      var idx = n.collectionIndex != null ? n.collectionIndex : 0;
      if (!byIndex[idx]) { byIndex[idx] = []; order.push(idx); }
      byIndex[idx].push(n);
    });
    order.sort(function (a, b) { return a - b; });
    var title = collectionTitle(name, type);
    var itemLabel = type === 'functionArray' ? 'шаг ' : 'строка ';
    var entryHtml = entry ?
      '<div class="state-machine-bar"><span>Выбор игрока</span></div>' +
      '<div class="flow">' + lineBoxHTML(entry, focusKey) + '</div>' : '';
    return entryHtml + order.map(function (idx) {
      var stepUnit = { obj: unit.obj, ev: unit.ev, vars: unit.vars, sets: unit.sets, nodes: byIndex[idx] };
      return '<div class="state-machine-bar"><span>' + escapeHtml(title) + ' · ' + itemLabel + (Number(idx) + 1) + '</span></div>' +
        renderBranches(stepUnit, focusKey);
    }).join('');
  }

  function renderCollectionFamily(unit, focusKey, name) {
    var groups = [], byCollection = {};
    (unit.nodes || []).forEach(function (n) {
      var key = n.collection || n.collectionName;
      if (!byCollection[key]) {
        byCollection[key] = { name: n.collectionName || key, nodes: [] };
        groups.push(byCollection[key]);
      }
      byCollection[key].nodes.push(n);
    });
    var title = collectionTitle(name, 'textArrayFamily');
    return groups.map(function (group) {
      var stepUnit = { obj: unit.obj, ev: unit.ev, vars: unit.vars, sets: unit.sets, nodes: group.nodes };
      return '<div class="state-machine-bar"><span>' + escapeHtml(title) + ' · ' + escapeHtml(group.name) + '</span></div>' +
        renderBranches(stepUnit, focusKey);
    }).join('');
  }

  function centerFocusedDialogLine() {
    var h = els.dlgBody.querySelector('.dlg-line.here');
    if (!h) return;
    var bodyRect = els.dlgBody.getBoundingClientRect();
    var lineRect = h.getBoundingClientRect();
    els.dlgBody.scrollTop += lineRect.top - bodyRect.top - (bodyRect.height - lineRect.height) / 2;
    els.dlgBody.scrollLeft += lineRect.left - bodyRect.left - (bodyRect.width - lineRect.width) / 2;
  }

  function openDialog(key) {
    if (!curDlg) return;
    var unitId = resolveUnitId(key);
    var unit = unitId ? curDlg.units[unitId] : null;
    currentUnitId = unitId || null;
    currentUnitObj = unit ? unit.obj : null;
    var focus = null;
    if (unit) { for (var i = 0; i < unit.nodes.length; i++) { if (unit.nodes[i].key === key) { focus = unit.nodes[i]; break; } } }

    if (unit) {

      var scope = dialogScope(unit, focus);
      var renderUnit = unit;
      var scoped = scope.nodes.length < unit.nodes.length;
      if (scoped) {
        renderUnit = { obj: unit.obj, ev: unit.ev, vars: unit.vars, sets: unit.sets, nodes: scope.nodes };
        if (scope.transitions) renderUnit.transitions = scope.transitions;
        if (scope.consets) renderUnit.consets = scope.consets;
      }
      els.dlgObj.textContent = unit.obj || unitId;
      els.dlgEv.textContent = unit.ev ? unit.ev.replace(/_/g, ' ') : '';
      var scopeLabel = scope.kind === 'collection' ? ' · ' + collectionTitle(scope.name, scope.type) :
        (scope.kind === 'collectionFamily' ? ' · ' + collectionTitle(scope.name, scope.type) :
          (scope.kind === 'scene' ? ' в связанной сцене' :
            (scope.kind === 'scriptCase' ? ' в сценарном блоке ' + scope.caseName + ' = ' + scope.caseValue :
              (scope.kind === 'sequence' ? ' в последовательности реплик' :
                (scope.kind === 'lineage' ? ' в пути условий выбранной реплики' :
                  (scope.kind === 'dialog' ? ' в выбранном диалоге' : (scope.kind === 'branch' ? ' в ветке выбранной реплики' : ' в этом блоке')))))));
      var scopeCountLabel = scope.type === 'rhythmLyrics' || scope.type === 'customLyrics' ? ' строк песни' :
        (scope.type === 'textArray' ? ' строк в массиве' :
          (scope.type === 'textArrayFamily' ? ' строк последовательности' :
            (scope.type === 'pushSequence' ? ' строк последовательности' : ' строк диалога')));
      els.dlgMeta.textContent = renderUnit.nodes.length + scopeCountLabel + scopeLabel + ' · ' + unitId;
      els.dlgAffects.innerHTML = renderAffects(focus ? focus.cond : [], unit.vars || {});
      var effects = renderEffects(focus, unit);
      els.dlgEffects.innerHTML = effects;
      els.dlgEffectsWrap.hidden = !effects;
      var body = scope.kind === 'collection' ? renderCollection(renderUnit, key, scope.name, scope.type, scope.entry) :
        (scope.kind === 'collectionFamily' ? renderCollectionFamily(renderUnit, key, scope.name) : renderBranches(renderUnit, key));
      if (scope.kind === 'scriptCase' && scope.entry) {
        body = '<div class="state-machine-bar"><span>Выбор игрока</span></div><div class="flow">' +
          lineBoxHTML(scope.entry, key) + '</div>' + body;
      }
      if (!focus) {
        body = '<div class="dlg-note">Эта строка не размечена как отдельная реплика в коде — показан весь диалог объекта; искомая строка:</div>' + singleLineHTML(key) + body;
      }
      els.dlgBody.innerHTML = body;
      els.dlgBody.scrollTop = 0;
      els.dlgBody.scrollLeft = 0;
      var pmb = els.dlgBody.querySelectorAll('.post-merge-bar');
      for (var i = 0; i < pmb.length; i++) {
        var prev = pmb[i].previousElementSibling;
        if (prev && prev.tagName === 'UL' && prev.classList.contains('kids')) prev.classList.add('kids-merge');
      }
    } else {
      var di = deriveUnitId(key) || key;
      els.dlgObj.textContent = di.replace(/^gml_(Object|GlobalScript)_/, '');
      els.dlgEv.textContent = '';
      els.dlgMeta.textContent = 'Отдельная строка · ' + key;
      els.dlgAffects.innerHTML = '<span class="aff-chip none">Без условий-выборов</span>';
      els.dlgEffects.innerHTML = '';
      els.dlgEffectsWrap.hidden = true;
      els.dlgBody.innerHTML = '<div class="dlg-note">Эта строка не входит в реконструированный диалог (системная/служебная строка, меню или текст без кода в этой главе).</div>' + singleLineHTML(key);
    }
    els.dlgModal.hidden = false;
    document.body.classList.add('dialog-open');
    document.body.style.overflow = 'hidden';
    setTimeout(function () {
      centerFocusedDialogLine();
    }, 0);
  }

  function closeDialog() {
    els.dlgModal.hidden = true;
    document.body.classList.remove('dialog-open');
    document.body.style.overflow = '';
  }

  document.addEventListener('click', function (e) {
    var target = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
    var objBtn = target && target.closest('.obj-btn');
    if (objBtn) {
      e.preventDefault();
      e.stopPropagation();
      var obj = objBtn.getAttribute('data-obj');
      if (!obj) return;
      setObjectFilter(obj, true);
      return;
    }
  }, true);

  els.tbody.addEventListener('click', function (e) {
    var badge = e.target.closest('.dlg-btn');
    if (!badge) return;
    var tr = badge.closest('tr');
    if (!tr) return;
    var key = tr.getAttribute('data-key');
    if (key) openDialog(key);
  });
  els.dlgClose.addEventListener('click', closeDialog);
  els.dlgModal.addEventListener('click', function (e) { if (e.target === els.dlgModal) closeDialog(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !els.dlgModal.hidden) closeDialog(); });

  buildChapterSelect();
  buildPatchDaySelect();

  var saved = loadSaved();
  if (saved && saved.chapter) {
    restoring = true;
    state.q = saved.q || '';
    state.scope = Object.assign({ a: true, b: true, c: true }, saved.scope || {});
    state.cols = Object.assign({ a: true, b: true, c: true }, saved.cols || {});
    state.mode = Object.assign(state.mode, saved.mode || {});
    delete state.mode.empty;
    state.object = saved.object || '';
    state.patchDay = patchDayInfo(saved.patchDay) ? saved.patchDay : state.patchDay;
    state.condFlags = saved.condFlags || [];
    state.weirdRoute = !!saved.weirdRoute;
    state.perPage = saved.perPage || 100;
    savedPage = saved.page || 1;
    savedScroll = saved.scroll || 0;
    if (els.q) els.q.value = state.q;
    if (els.perPage) els.perPage.value = String(state.perPage);
    if (els.flagCond) els.flagCond.value = (state.condFlags || []).join(' ');
    syncChipUI();
    syncPatchDayUI();
    var wl0 = document.querySelector('label[data-cond="weird"]');
    if (wl0) { wl0.classList.toggle('on', state.weirdRoute); var wb0 = wl0.querySelector('input'); if (wb0) wb0.checked = state.weirdRoute; }
    if (els.chapterSelect) els.chapterSelect.value = String(saved.chapter);
    applyColumns();
    loadChapter(saved.chapter);
  } else {
    syncPatchDayUI();
    applyColumns();
    loadChapter(DEFAULT_CHAPTER);
  }

  (function () {
    var ts = document.querySelector('.table-scroll');
    if (ts) ts.addEventListener('scroll', doSave, { passive: true });
    window.addEventListener('pagehide', function () { if (!restoring) saveState(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && !restoring) saveState(); });
  })();
})();
