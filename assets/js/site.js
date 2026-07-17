(() => {
  const LAST_ROUTE_KEY = 'dess1225:last-route';

  const readLastRoute = () => {
    try {
      return localStorage.getItem(LAST_ROUTE_KEY) || '';
    } catch {
      return '';
    }
  };

  const writeLastRoute = route => {
    if (!route || route === 'index.html') return;
    try {
      localStorage.setItem(LAST_ROUTE_KEY, route);
    } catch {}
  };

  const currentRoute = document.body.dataset.route;
  if (currentRoute) writeLastRoute(currentRoute);

  const sound = name => {
    const url = `assets/images/chapterselect/${name}.wav`;
    try {
      const audio = new Audio(url);
      audio.volume = name === 'menumove' ? 0.35 : 0.5;
      audio.play().catch(() => {});
    } catch {}
  };

  document.querySelectorAll('a[data-route]').forEach(link => {
    link.addEventListener('click', () => writeLastRoute(link.dataset.route));
  });

  const launchMenu = document.querySelector('[data-launch-menu]');
  if (launchMenu) {
    const fitStage = () => {
      const scale = Math.min((innerWidth - 20) / 640, (innerHeight - 20) / 480, 1);
      launchMenu.style.setProperty('--cs-scale', String(Math.max(0.2, scale)));
    };
    fitStage();
    addEventListener('resize', fitStage, { passive: true });

    const choices = [...launchMenu.querySelectorAll('a[data-route]')];
    const exitButton = launchMenu.querySelector('[data-cs-exit]');
    const lastRoute = readLastRoute();
    const lastOutput = document.querySelector('[data-last-route]');
    let lastSelected = null;
    let focus = 'list';
    let confirmOpen = false;
    let confirmChoice = 0;
    let selectedIndex = 0;

    const select = (choice, playSound) => {
      confirmOpen = false;
      confirmChoice = 0;
      selectedIndex = Math.max(0, choices.indexOf(choice));
      choices.forEach(item => {
        const selected = item === choice;
        item.classList.toggle('is-selected', selected);
        item.classList.remove('is-confirming');
        item.setAttribute('aria-selected', String(selected));
        item.querySelectorAll('[data-choice]').forEach(option => option.classList.remove('is-choice'));
      });
      if (exitButton) exitButton.classList.remove('is-selected');
      focus = 'list';
      if (lastOutput) {
        const label = choice.querySelector('.cs-label')?.textContent || '';
        const title = choice.querySelector('.cs-title')?.textContent || '';
        lastOutput.textContent = `${label} / ${title}`;
      }
      if (playSound && lastSelected && lastSelected !== choice) sound('menumove');
      lastSelected = choice;
    };

    const currentChoice = () => choices[selectedIndex] || choices[0];

    const setConfirmChoice = index => {
      confirmChoice = index;
      const choice = currentChoice();
      choice.classList.add('is-confirming');
      choice.querySelectorAll('[data-choice]').forEach((option, optionIndex) => {
        option.classList.toggle('is-choice', optionIndex === confirmChoice);
      });
    };

    const openConfirm = () => {
      confirmOpen = true;
      setConfirmChoice(0);
      sound('swing');
    };

    const closeConfirm = () => {
      confirmOpen = false;
      currentChoice().classList.remove('is-confirming');
      currentChoice().querySelectorAll('[data-choice]').forEach(option => option.classList.remove('is-choice'));
      sound('menumove');
    };

    const activateChoice = () => {
      const choice = currentChoice();
      writeLastRoute(choice.dataset.route);
      sound('select');
      location.href = choice.href;
    };

    select(choices.find(choice => choice.dataset.route === lastRoute) || choices[0], false);

    choices.forEach(choice => {
      choice.addEventListener('mouseenter', () => select(choice, true));
      choice.addEventListener('focus', () => select(choice, true));
      choice.addEventListener('click', event => {
        event.preventDefault();
        if (choice !== currentChoice()) {
          select(choice, true);
          return;
        }
        if (!confirmOpen) {
          openConfirm();
          return;
        }
        activateChoice();
      });
    });

    if (exitButton) {
      exitButton.addEventListener('mouseenter', () => {
        focus = 'footer';
        confirmOpen = false;
        choices.forEach(item => {
          item.classList.remove('is-selected', 'is-confirming');
          item.querySelectorAll('[data-choice]').forEach(option => option.classList.remove('is-choice'));
        });
        exitButton.classList.add('is-selected');
        sound('menumove');
      });
      exitButton.addEventListener('click', () => {
        focus = 'list';
        exitButton.classList.remove('is-selected');
        select(currentChoice(), false);
      });
    }

    document.addEventListener('keydown', event => {
      const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Spacebar', 'Escape', 'Backspace'];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      if (confirmOpen) {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          setConfirmChoice(confirmChoice ? 0 : 1);
          sound('menumove');
          return;
        }
        if (event.key === 'Escape' || event.key === 'Backspace') {
          closeConfirm();
          return;
        }
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
          if (confirmChoice === 0) activateChoice();
          else closeConfirm();
          return;
        }
      }
      const current = Math.max(0, choices.findIndex(choice => choice.classList.contains('is-selected')));
      if (focus === 'footer') {
        if (event.key === 'ArrowUp') {
          select(choices[current] || choices[choices.length - 1], true);
        }
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
          focus = 'list';
          if (exitButton) exitButton.classList.remove('is-selected');
          select(choices[current] || choices[0], false);
        }
        return;
      }
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
        openConfirm();
        return;
      }
      if (event.key === 'ArrowDown' && current === choices.length - 1 && exitButton) {
        focus = 'footer';
        choices[current].classList.remove('is-selected');
        exitButton.classList.add('is-selected');
        sound('menumove');
        return;
      }
      const step = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : choices.length - 1;
      const next = (current + step) % choices.length;
      choices[next].focus();
      select(choices[next], true);
    });
  }

})();
