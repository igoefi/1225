(function () {
  var de = document.documentElement;
  var FADE = 450;
  var strictPreload = de.classList.contains('pt-strict');
  var generalProgress = !strictPreload;
  var progressText = null;
  var trackedUrls = {};
  var loadedUrls = {};
  var trackedTotal = 0;
  var loadedTotal = 0;
  var mutationObserver = null;
  var resourceObserver = null;
  var revealGuard = null;
  var pageComplete = document.readyState === 'complete';
  var GIF_HISTORY_KEY = 'pt-gif-history-v1';
  var GIF_HISTORY_SIZE = 5;
  var CHAPTER_TRANSITION_KEY = 'dess1225:chapter-transition';
  var skipEntryGif = takeChapterTransition();
  if (strictPreload) skipEntryGif = false;
  var BLOCKED_GIFS = {
    '04-spamton-1-n-5D5Qn7h03FrD2KiY.gif': true,
    '04-spamton-1-n-5D5Qn7h03FrD2KiY-8eee18.gif': true,
    '06-spamton-3-n-LbXtgvThkyV7r1SU.gif': true,
    '06-spamton-3-n-LbXtgvThkyV7r1SU-6ea9d1.gif': true,
    '25-mettaton-1-n-nfH9RCzvDWQURU2R.gif': true,
    '25-mettaton-1-n-nfH9RCzvDWQURU2R-bb9415.gif': true,
    '31-queen-1-n-qWNP1ZH6tD6QbRQN.gif': true,
    '31-queen-1-n-qWNP1ZH6tD6QbRQN-61114e.gif': true
  };

  function injectProgressStyle() {
    if (document.getElementById('pt-progress-style')) return;
    var style = document.createElement('style');
    style.id = 'pt-progress-style';
    style.textContent =
      '@font-face{font-family:PTDessMain;src:url("' + base + 'assets/fonts/main.ttf") format("truetype");font-display:swap}' +
      '#pt-progress{position:fixed;left:50%;top:calc(50% + 92px);z-index:2147483602;display:grid;justify-items:center;gap:10px;min-width:190px;transform:translateX(-50%);color:#fff;font:14px/1.2 DessMain,PTDessMain,"Courier New",monospace;text-align:center;opacity:1;transition:opacity .45s ease;pointer-events:none}' +
      'html.pt-anim.pt-loaded #pt-progress{opacity:0;pointer-events:none}' +
      'html.pt-anim.pt-gone #pt-progress{display:none}' +
      '@media(prefers-reduced-motion:reduce){#pt-progress{transition:opacity .12s linear}}';
    (document.head || de).appendChild(style);
  }

  function ensureProgress() {
    var progress = document.getElementById('pt-progress');
    if (!progress) {
      progress = document.createElement('div');
      progress.id = 'pt-progress';
      progress.setAttribute('role', 'status');
      progress.setAttribute('aria-live', 'polite');
      progress.innerHTML = '<span></span>';
      de.appendChild(progress);
    }
    progressText = progress.querySelector('span');
  }

  function progressUrl(value) {
    if (!value) return '';
    try {
      var url = new URL(String(value), document.baseURI);
      if (!/^https?:$/.test(url.protocol)) return '';
      url.hash = '';
      return url.href;
    } catch (_) {
      return '';
    }
  }

  function updateProgress() {
    if (!progressText) return;
    progressText.textContent = trackedTotal
      ? 'ЗАГРУЗКА ' + Math.min(loadedTotal, trackedTotal) + ' / ' + trackedTotal
      : 'ЗАГРУЗКА…';
  }

  function markLoaded(url) {
    if (!url || !trackedUrls[url] || loadedUrls[url]) return;
    loadedUrls[url] = true;
    loadedTotal += 1;
    updateProgress();
  }

  function trackUrl(value, node) {
    var url = progressUrl(value);
    if (!url) return;
    if (!trackedUrls[url]) {
      trackedUrls[url] = true;
      trackedTotal += 1;
      updateProgress();
    }
    if (!node || node.__ptProgressBound) return;
    node.__ptProgressBound = true;
    node.addEventListener('load', function () { markLoaded(url); }, { once: true });
    node.addEventListener('error', function () { markLoaded(url); }, { once: true });
    if ((node.tagName === 'IMG' && node.complete) || (node.tagName === 'LINK' && node.sheet)) {
      markLoaded(url);
    }
  }

  function scanResources(root) {
    if (!root || root.nodeType !== 1) return;
    var nodes = [];
    if (root.matches && root.matches('script[src],link[href],img[src],audio[src],video[src],source[src],iframe[src]')) {
      nodes.push(root);
    }
    if (root.querySelectorAll) {
      nodes = nodes.concat(Array.prototype.slice.call(
        root.querySelectorAll('script[src],link[href],img[src],audio[src],video[src],source[src],iframe[src]'),
      ));
    }
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.id === 'pt-gif') continue;
      trackUrl(node.src || node.href, node);
    }
  }

  function markPerformanceEntries(entries) {
    for (var i = 0; i < entries.length; i++) {
      var url = progressUrl(entries[i].name);
      if (!url) continue;
      trackUrl(url);
      markLoaded(url);
    }
  }

  function finishProgressTracking() {
    pageComplete = true;
    markPerformanceEntries(performance.getEntriesByType ? performance.getEntriesByType('resource') : []);
    loadedTotal = trackedTotal;
    updateProgress();
    if (mutationObserver) mutationObserver.disconnect();
    if (resourceObserver) resourceObserver.disconnect();
    if (revealGuard) revealGuard.disconnect();
  }

  function startGeneralProgress() {
    if (!generalProgress) return;
    injectProgressStyle();
    ensureProgress();
    scanResources(document.documentElement);
    markPerformanceEntries(performance.getEntriesByType ? performance.getEntriesByType('resource') : []);

    if (window.MutationObserver) {
      mutationObserver = new MutationObserver(function (records) {
        for (var i = 0; i < records.length; i++) {
          for (var j = 0; j < records[i].addedNodes.length; j++) scanResources(records[i].addedNodes[j]);
        }
      });
      mutationObserver.observe(document.documentElement, { childList: true, subtree: true });

      revealGuard = new MutationObserver(function () {
        if (!pageComplete && de.classList.contains('pt-loaded')) {
          de.classList.remove('pt-loaded');
          de.classList.remove('pt-gone');
        }
      });
      revealGuard.observe(de, { attributes: true, attributeFilter: ['class'] });
    }

    if (window.PerformanceObserver) {
      try {
        resourceObserver = new PerformanceObserver(function (list) {
          markPerformanceEntries(list.getEntries());
        });
        resourceObserver.observe({ entryTypes: ['resource'] });
      } catch (_) {}
    }
    updateProgress();
  }

  if (skipEntryGif) {
    de.classList.add('pt-loaded');
    de.classList.add('pt-gone');
  }

  function takeChapterTransition() {
    try {
      var raw = sessionStorage.getItem(CHAPTER_TRANSITION_KEY);
      if (!raw) return false;
      sessionStorage.removeItem(CHAPTER_TRANSITION_KEY);
      var data = JSON.parse(raw);
      if (!data || !data.at || Date.now() - Number(data.at) > 15000) return false;
      if (data.route) {
        var target = new URL(String(data.route), window.location.origin + '/');
        if (target.pathname !== window.location.pathname) return false;
      }
      return true;
    } catch (_) {
      try { sessionStorage.removeItem(CHAPTER_TRANSITION_KEY); } catch (__) {}
      return false;
    }
  }

  var base = '';
  try {
    var s = document.currentScript;
    if (!s) {
      var all = document.getElementsByTagName('script');
      for (var i = all.length - 1; i >= 0; i--) {
        if (/page-transition\.js(\?|$)/.test(all[i].src)) { s = all[i]; break; }
      }
    }
    if (s && s.src) base = s.src.replace(/assets\/js\/page-transition\.js(?:\?.*)?$/, '');
  } catch (e) {}

  function gifName(src) {
    return String(src || '').split(/[\\/]/).pop();
  }

  function readGifHistory() {
    try {
      var value = JSON.parse(sessionStorage.getItem(GIF_HISTORY_KEY) || '[]');
      if (!Array.isArray(value)) return [];
      var clean = [];
      for (var i = 0; i < value.length; i++) {
        var name = gifName(value[i]);
        if (name && clean.indexOf(name) === -1) clean.push(name);
      }
      return clean.slice(-GIF_HISTORY_SIZE);
    } catch (_) {
      return [];
    }
  }

  function rememberGif(name, history) {
    var next = history.slice();
    var oldIndex = next.indexOf(name);
    if (oldIndex !== -1) next.splice(oldIndex, 1);
    next.push(name);
    next = next.slice(-GIF_HISTORY_SIZE);
    try { sessionStorage.setItem(GIF_HISTORY_KEY, JSON.stringify(next)); } catch (_) {}
  }

  function injectGif() {
    if (skipEntryGif) return;
    if (document.getElementById('pt-gif')) return;
    var list = window.__PTGIFS;
    if (!list || !list.length) return;
    var allowed = [];
    for (var i = 0; i < list.length; i++) {
      var name = String(list[i]).split('/').pop();
      if (!BLOCKED_GIFS[name]) allowed.push(list[i]);
    }
    if (!allowed.length) return;
    var history = readGifHistory();
    var choices = [];
    for (var j = 0; j < allowed.length; j++) {
      if (history.indexOf(gifName(allowed[j])) === -1) choices.push(allowed[j]);
    }
    if (!choices.length) {
      history = [];
      choices = allowed.slice();
    }
    var pick = choices[(Math.random() * choices.length) | 0];
    rememberGif(gifName(pick), history);
    var img = document.createElement('img');
    img.id = 'pt-gif';
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.src = base + pick;
    de.appendChild(img);
  }
  if (document.body) injectGif();
  else document.addEventListener('DOMContentLoaded', injectGif);
  startGeneralProgress();

  function hide() {
    if (generalProgress) finishProgressTracking();
    de.classList.add('pt-loaded');
    if (de.__ptT) clearTimeout(de.__ptT);
    de.__ptT = setTimeout(function () { de.classList.add('pt-gone'); }, FADE + 80);
  }
  function show() {
    de.classList.remove('pt-gone');
    void de.offsetWidth;
    de.classList.remove('pt-loaded');
  }
  if (document.readyState === 'complete') scheduleHide();
  else window.addEventListener('load', function () { scheduleHide(); });

  function scheduleHide() {
    if (skipEntryGif) {
      hide();
      return;
    }
    var p = window.__ptPreload;
    if (p && p.then) {
      var done = false;
      var go = function () { if (!done) { done = true; hide(); } };
      p.then(go);
      if (!strictPreload) setTimeout(go, 6000);
    } else {
      if (!strictPreload) setTimeout(hide, 1000);
    }
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download')) return;
    if (/^(#|mailto:|tel:|javascript:)/i.test(href)) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (_) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && (url.hash || url.search === location.search)) return;
    show();
  }, true);

  window.addEventListener('pageshow', function (ev) { if (ev.persisted) hide(); });
  window.addEventListener('pagehide', function () { show(); });
})();
