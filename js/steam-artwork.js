(function () {
  const strip = document.getElementById("steam-workshop-art");
  const button = document.querySelector(".steam-art-toggle");
  if (!strip || !button) return;

  const stills = Array.from(strip.querySelectorAll("[data-animated-src]"));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let state = "paused";
  let playback = 0;
  let observer;

  function pause() {
    playback += 1;
    state = "paused";
    strip.replaceChildren(...stills);
    button.textContent = "Play animation";
  }

  async function play() {
    const attempt = ++playback;
    state = "loading";
    button.textContent = "Cancel loading";
    try {
      const gifs = await Promise.all(stills.map(async (still) => {
        const gif = new Image(Number(still.getAttribute("width")), Number(still.getAttribute("height")));
        gif.alt = "";
        gif.src = still.dataset.animatedSrc;
        await gif.decode();
        return gif;
      }));
      if (attempt !== playback) return;
      // Reveal the five decoded files together so no panel runs ahead while loading.
      strip.replaceChildren(...gifs);
      state = "playing";
      button.textContent = "Pause animation";
    } catch {
      if (attempt !== playback) return;
      pause();
      button.textContent = "Retry animation";
    }
  }

  button.hidden = false;
  button.addEventListener("click", () => {
    observer?.disconnect();
    if (state === "paused") play();
    else pause();
  });
  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) pause();
  });

  if (!reducedMotion.matches && "IntersectionObserver" in window) {
    observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (!reducedMotion.matches && state === "paused") play();
    }, { rootMargin: "160px" });
    observer.observe(strip);
  }
})();
