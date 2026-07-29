(() => {
  const waves = document.querySelectorAll("[data-letter-wave]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  waves.forEach((wave) => {
    const letters = Array.from(
      wave.querySelectorAll(".note-letter-wave__char")
    );

    if (letters.length < 2 || reduceMotion.matches) {
      return;
    }

    let index = 0;
    let direction = 1;
    let previous = null;

    const lightNextLetter = () => {
      previous?.classList.remove("is-lit");
      letters[index].classList.add("is-lit");
      previous = letters[index];

      if (index === letters.length - 1) {
        direction = -1;
      } else if (index === 0) {
        direction = 1;
      }

      index += direction;
    };

    lightNextLetter();
    window.setInterval(lightNextLetter, 65);
  });
})();
