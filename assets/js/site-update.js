(() => {
  'use strict';

  const REPOSITORY = 'Desss1225/1225';
  const COMMIT_API = `https://api.github.com/repos/${REPOSITORY}/commits/main`;
  const useLocalFeedbackApi = new URLSearchParams(location.search).get('feedback-api') === 'local';
  const FEEDBACK_API = useLocalFeedbackApi
    ? 'http://127.0.0.1:10000'
    : 'https://api-for-dess1225.onrender.com';
  const COMMIT_KEY = 'dess1225:site-commit';
  const COMMIT_SHORT_KEY = 'dess1225:site-commit-short';
  const COMMIT_CHECKED_KEY = 'dess1225:site-commit-checked-at';
  const RELOAD_KEY = 'dess1225:site-update-reload';
  const MIN_COMMIT_AGE_MS = 120000;
  const MAX_MESSAGE_LENGTH = 500;

  const PATCH_NOTES = [
    'К каждой главе добавлена уникальная обработка диалоговых строк. По этой причине функция «Показать диалог» теперь, можно сказать, официально доработана.',
    'Обратная связь добавлена. Отправляйте сюда свои ошибки, пожелания и то, что хотите увидеть или прочитать от Dess1225.'
  ];

  const storage = {
    get(key) {
      try {
        return localStorage.getItem(key) || '';
      } catch {
        return '';
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {}
    }
  };

  const session = {
    get(key) {
      try {
        return sessionStorage.getItem(key) || '';
      } catch {
        return '';
      }
    },
    set(key, value) {
      try {
        sessionStorage.setItem(key, value);
      } catch {}
    },
    remove(key) {
      try {
        sessionStorage.removeItem(key);
      } catch {}
    }
  };

  const ready = callback => {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', callback, { once: true });
    } else {
      callback();
    }
  };

  const countCharacters = value => Array.from(String(value || '')).length;

  const saveCommit = sha => {
    storage.set(COMMIT_KEY, sha);
    storage.set(COMMIT_SHORT_KEY, sha.slice(0, 7));
    storage.set(COMMIT_CHECKED_KEY, new Date().toISOString());
  };

  const addStyles = () => {
    if (document.getElementById('dess-site-update-styles')) return;
    const style = document.createElement('style');
    style.id = 'dess-site-update-styles';
    style.textContent = `
      .dess-ui-hidden{display:none!important}
      .dess-feedback-fab{position:fixed;right:16px;bottom:16px;z-index:8000;min-height:42px;padding:9px 14px;border:3px solid #fff;background:#000;color:#fff;box-shadow:4px 4px 0 #000;font:14px/1.25 'DTMBold','UTBold','DessMain',monospace;letter-spacing:.04em;cursor:pointer}
      .dess-feedback-fab:hover,.dess-feedback-fab:focus{outline:none;border-color:#f9ff10;color:#f9ff10}
      .dess-update-toast{position:fixed;top:18px;right:18px;z-index:9000;width:min(520px,calc(100vw - 36px));max-height:calc(100vh - 36px);overflow:auto;padding:20px 22px 18px;border:4px solid #f9ff10;background:#050609;color:#fff;box-shadow:0 0 0 3px #000,0 12px 36px rgba(0,0,0,.72);font:15px/1.5 'DTMMono','UTMono','DessMain',monospace}
      .dess-update-toast h2,.dess-feedback-dialog h2{margin:0 42px 12px 0;color:#f9ff10;font:20px/1.25 'DTMBold','UTBold','DessMain',monospace;text-transform:uppercase}
      .dess-update-toast ul{margin:0 0 16px;padding-left:22px}.dess-update-toast li+li{margin-top:10px}
      .dess-update-sha{margin:0 0 14px;color:#7f8ca3;font-size:12px}
      .dess-ui-button{min-height:40px;padding:8px 13px;border:2px solid #58e8ff;background:#000;color:#58e8ff;font:14px/1.2 'DTMBold','UTBold','DessMain',monospace;cursor:pointer}
      .dess-ui-button:hover,.dess-ui-button:focus{outline:none;background:#58e8ff;color:#000}
      .dess-ui-close{position:absolute;top:10px;right:10px;width:34px;height:34px;padding:0;border:2px solid #697184;background:#000;color:#fff;font-size:0;line-height:0;cursor:pointer}
      .dess-ui-close::before,.dess-ui-close::after{content:"";position:absolute;left:50%;top:50%;width:13px;height:2px;background:currentColor;transform-origin:center;pointer-events:none}
      .dess-ui-close::before{transform:translate(-50%,-50%) rotate(45deg)}.dess-ui-close::after{transform:translate(-50%,-50%) rotate(-45deg)}
      .dess-ui-close:hover,.dess-ui-close:focus{outline:none;border-color:#f9ff10;color:#f9ff10}
      .dess-feedback-overlay{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:18px;background:rgba(0,0,0,.84)}
      .dess-feedback-dialog{position:relative;width:min(620px,100%);padding:22px;border:4px solid #58e8ff;background:#050609;color:#fff;box-shadow:0 0 0 3px #000,0 18px 48px rgba(0,0,0,.8);font:15px/1.5 'DTMMono','UTMono','DessMain',monospace}
      .dess-feedback-dialog p{margin:0 0 12px;color:#b9c0ce}
      .dess-feedback-dialog textarea{display:block;width:100%;min-height:170px;resize:vertical;padding:12px;border:3px solid #697184;background:#000;color:#fff;outline:none;font:16px/1.45 'DTMMono','UTMono','DessMain',monospace;box-sizing:border-box}
      .dess-feedback-dialog textarea:focus{border-color:#f9ff10;box-shadow:0 0 10px rgba(249,255,16,.2)}
      .dess-feedback-meta{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:8px;color:#8f99ab;font-size:13px}
      .dess-feedback-count.is-limit{color:#ff6577}
      .dess-feedback-actions{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:16px}
      .dess-feedback-status{min-height:22px;margin-top:12px;color:#f9ff10}.dess-feedback-status.is-error{color:#ff6577}.dess-feedback-status.is-success{color:#68ff9a}
      .dess-feedback-submit[disabled]{cursor:wait;opacity:.55}
      @media(max-width:600px){.dess-update-toast{top:10px;right:10px;width:calc(100vw - 20px);max-height:calc(100vh - 20px);padding:18px 16px}.dess-feedback-fab{right:10px;bottom:10px;max-width:calc(100vw - 20px)}.dess-feedback-dialog{padding:20px 15px}.dess-feedback-actions{align-items:stretch;flex-direction:column}.dess-feedback-actions .dess-ui-button{width:100%}}
    `;
    document.head.appendChild(style);
  };

  let feedbackOverlay = null;
  let feedbackTextarea = null;
  let feedbackCounter = null;
  let feedbackStatus = null;
  let feedbackSubmit = null;
  let feedbackOpener = null;

  const setFeedbackStatus = (message, kind = '') => {
    if (!feedbackStatus) return;
    feedbackStatus.textContent = message;
    feedbackStatus.className = `dess-feedback-status${kind ? ` is-${kind}` : ''}`;
  };

  const updateCounter = () => {
    if (!feedbackTextarea || !feedbackCounter) return;
    const characters = Array.from(feedbackTextarea.value);
    if (characters.length > MAX_MESSAGE_LENGTH) {
      feedbackTextarea.value = characters.slice(0, MAX_MESSAGE_LENGTH).join('');
    }
    const length = countCharacters(feedbackTextarea.value);
    feedbackCounter.textContent = `${length} / ${MAX_MESSAGE_LENGTH}`;
    feedbackCounter.classList.toggle('is-limit', length >= MAX_MESSAGE_LENGTH);
  };

  const closeFeedback = () => {
    if (!feedbackOverlay) return;
    feedbackOverlay.classList.add('dess-ui-hidden');
    document.body.style.removeProperty('overflow');
    setFeedbackStatus('');
    if (feedbackOpener && document.contains(feedbackOpener)) feedbackOpener.focus();
  };

  const openFeedback = opener => {
    feedbackOpener = opener || document.activeElement;
    feedbackOverlay.classList.remove('dess-ui-hidden');
    document.body.style.overflow = 'hidden';
    updateCounter();
    requestAnimationFrame(() => feedbackTextarea.focus());
  };

  const submitFeedback = async event => {
    event.preventDefault();
    const message = feedbackTextarea.value.trim();
    const length = countCharacters(message);
    if (!message) {
      setFeedbackStatus('Введите сообщение.', 'error');
      feedbackTextarea.focus();
      return;
    }
    if (length > MAX_MESSAGE_LENGTH) {
      setFeedbackStatus(`Максимум ${MAX_MESSAGE_LENGTH} символов.`, 'error');
      return;
    }

    feedbackSubmit.disabled = true;
    setFeedbackStatus('Отправка...');
    try {
      const response = await fetch(`${FEEDBACK_API}/api/feedback`, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          page: location.href,
          commit: storage.get(COMMIT_KEY),
          language: navigator.language || ''
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        throw new Error(data.error || `Ошибка API: ${response.status}`);
      }
      feedbackTextarea.value = '';
      updateCounter();
      setFeedbackStatus('Сообщение отправлено. Спасибо!', 'success');
    } catch (error) {
      setFeedbackStatus(error.message || 'Не удалось отправить сообщение.', 'error');
    } finally {
      feedbackSubmit.disabled = false;
    }
  };

  const createFeedbackUi = () => {
    if (document.querySelector('.dess-feedback-fab')) return;
    addStyles();

    const button = document.createElement('button');
    button.className = 'dess-feedback-fab';
    button.type = 'button';
    button.textContent = 'ОБРАТНАЯ СВЯЗЬ';
    button.addEventListener('click', () => openFeedback(button));
    document.body.appendChild(button);

    feedbackOverlay = document.createElement('div');
    feedbackOverlay.className = 'dess-feedback-overlay dess-ui-hidden';
    feedbackOverlay.setAttribute('role', 'presentation');
    feedbackOverlay.innerHTML = `
      <section class="dess-feedback-dialog" role="dialog" aria-modal="true" aria-labelledby="dess-feedback-title">
        <button class="dess-ui-close" type="button" aria-label="Закрыть"></button>
        <h2 id="dess-feedback-title">Обратная связь</h2>
        <p>Сообщите об ошибке или напишите, что хотите увидеть или прочитать от Dess1225.</p>
        <form>
          <textarea aria-label="Сообщение" placeholder="Введите сообщение..." spellcheck="true"></textarea>
          <div class="dess-feedback-meta"><span>Максимум 500 символов</span><span class="dess-feedback-count">0 / 500</span></div>
          <div class="dess-feedback-status" role="status" aria-live="polite"></div>
          <div class="dess-feedback-actions">
            <button class="dess-ui-button dess-feedback-submit" type="submit">ОТПРАВИТЬ</button>
          </div>
        </form>
      </section>
    `;
    document.body.appendChild(feedbackOverlay);

    feedbackTextarea = feedbackOverlay.querySelector('textarea');
    feedbackCounter = feedbackOverlay.querySelector('.dess-feedback-count');
    feedbackStatus = feedbackOverlay.querySelector('.dess-feedback-status');
    feedbackSubmit = feedbackOverlay.querySelector('.dess-feedback-submit');
    feedbackTextarea.addEventListener('input', updateCounter);
    feedbackOverlay.querySelector('form').addEventListener('submit', submitFeedback);
    feedbackOverlay.querySelector('.dess-ui-close').addEventListener('click', closeFeedback);
    feedbackOverlay.addEventListener('click', event => {
      if (event.target === feedbackOverlay) closeFeedback();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !feedbackOverlay.classList.contains('dess-ui-hidden')) {
        closeFeedback();
      }
    });
  };

  const showUpdateNotice = sha => {
    if (document.querySelector('.dess-update-toast')) return;
    addStyles();
    const toast = document.createElement('aside');
    toast.className = 'dess-update-toast';
    toast.setAttribute('role', 'dialog');
    toast.setAttribute('aria-labelledby', 'dess-update-title');
    toast.innerHTML = `
      <button class="dess-ui-close" type="button" aria-label="Закрыть"></button>
      <h2 id="dess-update-title">Обновление источника</h2>
      <p class="dess-update-sha">Версия сайта: ${sha.slice(0, 7)}</p>
      <ul>${PATCH_NOTES.map(note => `<li>${note}</li>`).join('')}</ul>
      <button class="dess-ui-button dess-update-feedback" type="button">ОБРАТНАЯ СВЯЗЬ</button>
    `;
    toast.querySelector('.dess-ui-close').addEventListener('click', () => toast.remove());
    toast.querySelector('.dess-update-feedback').addEventListener('click', event => {
      openFeedback(event.currentTarget);
    });
    document.body.appendChild(toast);
  };

  const refreshForCommit = sha => {
    session.set(RELOAD_KEY, sha);
    const nextUrl = new URL(location.href);
    nextUrl.searchParams.set('dess-update', sha.slice(0, 7));
    location.replace(nextUrl.href);
  };

  const checkCommit = async () => {
    try {
      const response = await fetch(COMMIT_API, {
        cache: 'no-store',
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (!response.ok) return;
      const data = await response.json();
      const sha = typeof data.sha === 'string' ? data.sha.toLowerCase() : '';
      const committedAt = Date.parse(data?.commit?.committer?.date || '');
      if (!/^[0-9a-f]{40}$/.test(sha)) return;
      if (Number.isFinite(committedAt) && Date.now() - committedAt < MIN_COMMIT_AGE_MS) {
        return;
      }

      const savedSha = storage.get(COMMIT_KEY).toLowerCase();
      const reloadSha = session.get(RELOAD_KEY).toLowerCase();
      if (!savedSha) {
        saveCommit(sha);
        if (reloadSha === sha) {
          session.remove(RELOAD_KEY);
          ready(() => showUpdateNotice(sha));
        }
        return;
      }
      if (savedSha === sha) {
        storage.set(COMMIT_CHECKED_KEY, new Date().toISOString());
        if (reloadSha) session.remove(RELOAD_KEY);
        return;
      }
      if (reloadSha === sha) {
        saveCommit(sha);
        session.remove(RELOAD_KEY);
        ready(() => showUpdateNotice(sha));
        return;
      }
      refreshForCommit(sha);
    } catch {}
  };

  ready(() => {
    createFeedbackUi();
    const preview = new URLSearchParams(location.search).get('site-update-preview');
    if (preview === '1') {
      showUpdateNotice(storage.get(COMMIT_KEY) || '18612792c37a608d3b558d9c463d0c4bae4d8910');
    }
  });
  checkCommit();
})();
