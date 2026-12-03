(function () {
  const shelf = document.getElementById("reading-shelf");
  const template = document.getElementById("reading-book-template");
  const shelfControls = document.querySelector(".reading-shelf-controls");
  const [previous, next] = shelfControls.querySelectorAll("button");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  function updateShelfControls() {
    previous.disabled = shelf.scrollLeft < 2;
    next.disabled = shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 2;
  }

  function scrollShelf(direction) {
    shelf.scrollBy({
      left: direction * shelf.clientWidth * 0.85,
      behavior: reduce.matches ? "auto" : "smooth"
    });
  }

  previous.addEventListener("click", () => scrollShelf(-1));
  next.addEventListener("click", () => scrollShelf(1));
  shelf.addEventListener("scroll", updateShelfControls, { passive: true });
  window.addEventListener("resize", updateShelfControls);
  shelfControls.hidden = false;
  updateShelfControls();

  if (!template || !CSS.supports("transform-style", "preserve-3d")) return;

  shelf.querySelectorAll(".reading-entry").forEach((entry) => {
    const stage = entry.querySelector(".reading-stage");
    const title = entry.querySelector("h3").textContent;
    const author = entry.querySelector(".reading-author").textContent;

    const fragment = template.content.cloneNode(true);
    const book = fragment.querySelector(".reading-book");
    const trigger = fragment.querySelector(".reading-cover-trigger");

    book.querySelector(".reading-board").append(stage.querySelector(".reading-front-art"));
    book.querySelector(".reading-back span").textContent = title;
    book.querySelector(".reading-spine span").textContent = title;
    book.querySelector(".reading-page span").textContent = title;
    book.querySelector(".reading-page small").textContent = author;

    function show(view) {
      book.dataset.bookView = view;
      trigger.setAttribute("aria-label", (view === "open" ? "Close " : "Open ") + title);
    }

    function flip() {
      show(book.dataset.bookView === "front" ? "back" : "front");
    }

    trigger.addEventListener("click", () => {
      show(book.dataset.bookView === "open" ? "front" : "open");
    });
    trigger.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        flip();
      } else if (event.key === "Escape") {
        show("front");
      }
    });
    show("front");
    stage.append(fragment);
  });

  const about = document.querySelector(".about-page");
  const hover = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let tracking;

  function stopTracking() {
    tracking?.classList.remove("is-tracking");
    tracking = undefined;
  }

  about.addEventListener("pointermove", (event) => {
    if (!hover.matches || event.pointerType !== "mouse") return;
    const entry = event.target.closest(".reading-entry");
    const stage = entry?.querySelector(".reading-stage");
    if (stage !== tracking) stopTracking();
    if (!stage) return;

    const bounds = entry.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    stage.style.setProperty("--reading-yaw", (-30 + x * 25) + "deg");
    stage.style.setProperty("--reading-pitch", (8 - y * 14) + "deg");
    stage.style.setProperty("--reading-shadow", (-57 + x * 14) + "%");
    stage.classList.add("is-tracking");
    tracking = stage;
  });
  about.addEventListener("pointerleave", stopTracking);
  shelf.addEventListener("scroll", stopTracking, { passive: true });
  hover.addEventListener("change", stopTracking);
})();
