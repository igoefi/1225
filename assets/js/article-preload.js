(function () {
  'use strict';

  var resolvePreload;
  var retryButton = null;
  var statusText = null;
  var completed = 0;
  var total = 0;
  var initialTotal = 0;

  window.__ptPreload = new Promise(function (resolve) {
    resolvePreload = resolve;
  });

  function addUrl(target, value) {
    if (!value) return;
    try {
      var url = new URL(String(value), document.baseURI);
      if (!/^https?:$/.test(url.protocol)) return;
      url.hash = '';
      target.add(url.href);
    } catch (_) {}
  }

  function addCssUrls(target, value) {
    if (!value || value === 'none') return;
    var matcher = /url\(\s*(['"]?)(.*?)\1\s*\)/g;
    var match;
    while ((match = matcher.exec(value))) addUrl(target, match[2]);
  }

  function collectResources() {
    var urls = new Set();

    document.querySelectorAll('img[src], audio[src], video[src], source[src]').forEach(function (node) {
      if (node.id === 'pt-gif') return;
      if (node.tagName === 'IMG') {
        node.loading = 'eager';
        node.decoding = 'sync';
      }
      addUrl(urls, node.currentSrc || node.getAttribute('src'));
    });

    document.querySelectorAll('img[srcset], source[srcset]').forEach(function (node) {
      String(node.getAttribute('srcset') || '').split(',').forEach(function (candidate) {
        addUrl(urls, candidate.trim().split(/\s+/)[0]);
      });
    });

    document.querySelectorAll('video[poster]').forEach(function (node) {
      addUrl(urls, node.getAttribute('poster'));
    });

    var styledNodes = [document.documentElement, document.body].concat(
      Array.prototype.slice.call(document.body.querySelectorAll('*')),
    );
    styledNodes.forEach(function (node) {
      if (!node || node.id === 'pt-gif' || node.id === 'pt-progress') return;
      ['', '::before', '::after'].forEach(function (pseudo) {
        var style;
        try {
          style = getComputedStyle(node, pseudo || null);
        } catch (_) {
          return;
        }
        addCssUrls(urls, style.backgroundImage);
        addCssUrls(urls, style.borderImageSource);
        addCssUrls(urls, style.maskImage);
        addCssUrls(urls, style.webkitMaskImage);
      });
    });

    (window.__ARTICLE_PRELOAD_URLS || []).forEach(function (value) {
      addUrl(urls, value);
    });

    return Array.from(urls);
  }

  function ensureProgress() {
    var progress = document.getElementById('pt-progress');
    if (!progress) {
      progress = document.createElement('div');
      progress.id = 'pt-progress';
      progress.setAttribute('role', 'status');
      progress.setAttribute('aria-live', 'polite');
      progress.innerHTML = '<span></span><button type="button" hidden>ПОВТОРИТЬ</button>';
      document.documentElement.appendChild(progress);
    }
    statusText = progress.querySelector('span');
    retryButton = progress.querySelector('button');
  }

  function showProgress(message) {
    ensureProgress();
    statusText.textContent = message || ('ЗАГРУЗКА ' + completed + ' / ' + total);
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var image = new Image();
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
  }

  function loadResource(url) {
    var parsed = new URL(url);
    if (/\.(?:avif|gif|ico|jpe?g|png|svg|webp)$/i.test(parsed.pathname)) {
      return loadImage(url);
    }
    if (parsed.origin !== location.origin) return loadImage(url);

    return fetch(url, {
      cache: 'force-cache',
      credentials: 'same-origin',
    }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.blob();
    });
  }

  function loadWithRetry(url, attempts) {
    return loadResource(url).catch(function (error) {
      if (attempts > 1) return loadWithRetry(url, attempts - 1);
      throw error;
    });
  }

  function loadBatch(urls) {
    var cursor = 0;
    var failed = [];
    var workerCount = Math.min(6, Math.max(1, urls.length));

    function worker() {
      var index = cursor++;
      if (index >= urls.length) return Promise.resolve();
      var url = urls[index];
      return loadWithRetry(url, 2)
        .catch(function () {
          failed.push(url);
        })
        .then(function () {
          completed += 1;
          showProgress();
          return worker();
        });
    }

    var workers = [];
    for (var index = 0; index < workerCount; index += 1) workers.push(worker());
    return Promise.all(workers).then(function () {
      return failed;
    });
  }

  function waitForDomImages() {
    var images = Array.prototype.slice.call(
      document.querySelectorAll('img[src]:not(#pt-gif)'),
    );

    return Promise.all(images.map(function (image) {
      image.loading = 'eager';
      image.decoding = 'sync';

      return new Promise(function (resolve) {
        function finishImage() {
          image.removeEventListener('load', finishImage);
          image.removeEventListener('error', failImage);
          if (!image.naturalWidth) {
            resolve(image.currentSrc || image.src);
            return;
          }
          if (typeof image.decode === 'function') {
            image.decode().catch(function () {}).then(function () {
              resolve('');
            });
          } else {
            resolve('');
          }
        }

        function failImage() {
          image.removeEventListener('load', finishImage);
          image.removeEventListener('error', failImage);
          resolve(image.currentSrc || image.src);
        }

        if (image.complete) {
          finishImage();
        } else {
          image.addEventListener('load', finishImage, { once: true });
          image.addEventListener('error', failImage, { once: true });
        }
      });
    })).then(function (results) {
      return results.filter(Boolean);
    });
  }

  function finish() {
    waitForDomImages().then(function (failedImages) {
      if (failedImages.length) {
        document.documentElement.dataset.articleAssetErrors = String(failedImages.length);
        showProgress('НЕ ЗАГРУЖЕНО: ' + failedImages.length);
        retryButton.hidden = false;
        retryButton.onclick = function () {
          retryButton.onclick = null;
          total = failedImages.length;
          completed = 0;
          run(failedImages);
        };
        return;
      }

      Promise.resolve(document.fonts && document.fonts.ready)
        .catch(function () {})
        .then(function () {
          delete document.documentElement.dataset.articleAssetErrors;
          document.documentElement.dataset.articleAssetsLoaded = String(initialTotal);
          resolvePreload();
        });
    });
  }

  function run(urls) {
    retryButton.hidden = true;
    showProgress();
    loadBatch(urls).then(function (failed) {
      if (!failed.length) {
        finish();
        return;
      }

      document.documentElement.dataset.articleAssetErrors = String(failed.length);
      showProgress('НЕ ЗАГРУЖЕНО: ' + failed.length);
      retryButton.hidden = false;
      retryButton.onclick = function () {
        retryButton.onclick = null;
        total = failed.length;
        completed = 0;
        run(failed);
      };
    });
  }

  function start() {
    ensureProgress();
    var resources = collectResources();
    total = resources.length;
    initialTotal = total;
    document.documentElement.dataset.articleAssetCount = String(initialTotal);
    if (!total) {
      finish();
      return;
    }
    run(resources);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
