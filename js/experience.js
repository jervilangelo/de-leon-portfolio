/* Shared loading and pointer enhancements for the static pages. */
(function () {
  "use strict";

  var root = document.documentElement;
  var motion = matchMedia("(prefers-reduced-motion: no-preference)");
  var entry = performance.getEntriesByType("navigation")[0];
  var activation = window.navigation && window.navigation.activation;
  var sameSiteEntry = activation && activation.from
    ? new URL(activation.from.url).origin === location.origin
    : document.referrer && new URL(document.referrer).origin === location.origin;
  var showBoot = motion.matches && (!entry || entry.type === "reload" || (entry.type === "navigate" && !sameSiteEntry));
  var bootTimer;
  var bootPainted = false;
  var pendingTimer;

  function clearBoot() {
    clearTimeout(bootTimer);
    delete root.dataset.pageBoot;
  }

  function clearPending() {
    clearTimeout(pendingTimer);
    delete root.dataset.pagePending;
  }

  if (showBoot) {
    root.dataset.pageBoot = "waiting";
    bootTimer = setTimeout(clearBoot, 3500);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { bootPainted = true; });
    });
  }

  function startPending(url) {
    if (!motion.matches || url.origin !== location.origin ||
        (/\.[^/]+$/.test(url.pathname) && !url.pathname.endsWith(".html"))) return false;
    clearPending();
    root.dataset.pagePending = "";
    pendingTimer = setTimeout(clearPending, 8000);
    return true;
  }

  function watchNavigation(event) {
    if (!event.hashChange && event.downloadRequest == null && startPending(new URL(event.destination.url))) {
      event.signal.addEventListener("abort", clearPending, { once: true });
    }
  }

  if (window.navigation) {
    window.navigation.addEventListener("navigate", watchNavigation);
    window.navigation.addEventListener("navigateerror", clearPending);
    window.navigation.addEventListener("navigatesuccess", clearPending);
  }

  function resetPageState() {
    clearPending();
    clearBoot();
  }

  window.addEventListener("pagehide", resetPageState);
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) resetPageState();
  });
  motion.addEventListener("change", resetPageState);

  document.addEventListener("DOMContentLoaded", function () {
    if (root.dataset.pageBoot === "waiting" && bootPainted) {
      clearTimeout(bootTimer);
      root.dataset.pageBoot = "ready";
      bootTimer = setTimeout(clearBoot, 180);
    } else {
      clearBoot();
    }
    if (!window.navigation) {
      window.addEventListener("click", function (event) {
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
            event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
        var link = event.target.closest("a[href]");
        if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
        var url = new URL(link.href);
        if (url.pathname !== location.pathname || url.search !== location.search) startPending(url);
      });
    }
    installCursor();
  });

  function installCursor() {
    var finePointer = matchMedia("(any-hover: hover) and (any-pointer: fine) and (forced-colors: none)");
    var interactive = "a[href], button:not(:disabled), summary, [role=button], [data-cursor-label]";
    var native = "input, textarea, select, label, [contenteditable], [draggable=true], video[controls], iframe, dialog, [role=slider]";
    var text = "p, h1, h2, h3, h4, h5, h6, span, small, b, strong, em, td, th, pre, code, blockquote, address, li";
    var cursor = document.createElement("div");
    var dot = document.createElement("span");
    var ring = document.createElement("span");
    var label = document.createElement("span");
    var frame = 0;
    var target = null;
    var lastHit = null;
    var mouseX, mouseY, dotX, dotY, ringX, ringY, previousTime;

    cursor.className = "site-cursor";
    cursor.setAttribute("aria-hidden", "true");
    dot.className = "site-cursor-dot";
    ring.className = "site-cursor-ring";
    label.className = "site-cursor-label";
    ring.append(label);
    cursor.append(dot, ring);
    document.body.append(cursor);

    function setTarget(next) {
      if (target === next) return;
      if (target) delete target.dataset.cursorTarget;
      target = next;
      if (target) target.dataset.cursorTarget = "";
      label.textContent = target ? target.dataset.cursorLabel || "" : "";
      cursor.dataset.state = label.textContent ? "label" : target ? "action" : "default";
    }

    function hide() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastHit = null;
      setTarget(null);
      delete cursor.dataset.active;
      delete root.dataset.cursorActive;
    }

    function position(element, x, y) {
      element.style.transform = "translate3d(" + x + "px," + y + "px,0)";
    }

    function animate(time) {
      var elapsed = Math.min((time - previousTime) || 16, 32);
      previousTime = time;
      var dotEase = 1 - Math.exp(-elapsed / 24);
      var ringEase = 1 - Math.exp(-elapsed / 65);
      dotX += (mouseX - dotX) * dotEase;
      dotY += (mouseY - dotY) * dotEase;
      ringX += (mouseX - ringX) * ringEase;
      ringY += (mouseY - ringY) * ringEase;
      var settled = Math.hypot(mouseX - ringX, mouseY - ringY) < 0.3 &&
        Math.hypot(mouseX - dotX, mouseY - dotY) < 0.3;
      position(dot, settled ? mouseX : dotX, settled ? mouseY : dotY);
      position(ring, settled ? mouseX : ringX, settled ? mouseY : ringY);
      frame = settled ? 0 : requestAnimationFrame(animate);
    }

    function move(event) {
      if (event.pointerType !== "mouse" || event.buttons || document.hidden || root.dataset.pageBoot ||
          !finePointer.matches || !motion.matches || !(event.target instanceof Element)) {
        hide();
        return;
      }
      if (lastHit !== event.target) {
        var action = event.target.closest(interactive);
        if (event.target.closest(native) || (!action && event.target.closest(text))) {
          hide();
          return;
        }
        lastHit = event.target;
        setTarget(action);
      }
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!cursor.hasAttribute("data-active")) {
        dotX = ringX = mouseX;
        dotY = ringY = mouseY;
        position(dot, dotX, dotY);
        position(ring, ringX, ringY);
        cursor.dataset.active = "";
        root.dataset.cursorActive = "";
      }
      if (!frame) {
        previousTime = performance.now();
        frame = requestAnimationFrame(animate);
      }
    }

    document.addEventListener("pointermove", move, { passive: true });
    root.addEventListener("pointerleave", hide);
    document.addEventListener("pointercancel", hide);
    document.addEventListener("pointerdown", hide, { passive: true });
    document.addEventListener("keydown", hide);
    window.addEventListener("scroll", hide, { passive: true, capture: true });
    window.addEventListener("blur", hide);
    window.addEventListener("pagehide", hide);
    document.addEventListener("visibilitychange", hide);
    motion.addEventListener("change", hide);
    finePointer.addEventListener("change", hide);
  }
})();
