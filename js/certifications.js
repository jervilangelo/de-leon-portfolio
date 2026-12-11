/* Certifications page motion. Every badge is a plain link: without this script, or without GSAP,
   the page is complete and every credential is visible and clickable. */
(function () {
  "use strict";
  var root = document.documentElement;
  var page = document.querySelector(".certs");
  if (!page) return;

  // Set in the head when motion is allowed; cleared by a timer if this script is late.
  var entering = root.classList.contains("cert-motion");
  function release() { root.classList.remove("cert-motion"); }

  if (typeof window.gsap === "undefined" || typeof window.ScrollTrigger === "undefined") {
    release();
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  var mm = gsap.matchMedia();
  mm.add({
    motion: "(prefers-reduced-motion: no-preference)",
    fine: "(hover: hover) and (pointer: fine)"
  }, function (context) {
    var c = context.conditions;
    if (c.motion && entering) entrance();
    entering = false;   // the entrance plays once per visit, never again after a media change
    release();
    if (c.motion && c.fine) return tilt();
  }, page);

  /* ---------- entrance: title, then text, then figures and index; groups as they scroll in ---------- */
  function entrance() {
    var startAt = performance.now();
    // The first-visit loading screen fades over ~180ms; start once it is gone.
    var delay = root.dataset.pageBoot ? 0.24 : 0.04;
    var intro = gsap.timeline({ delay: delay, defaults: { ease: "power3.out", duration: 0.7 } });
    intro
      .from(".cert-intro h1", { autoAlpha: 0, y: 32 })
      .from(".cert-intro .lead", { autoAlpha: 0, y: 20 }, 0.08)
      .from(".cert-figures > div", { autoAlpha: 0, y: 16, stagger: 0.06 }, 0.16)
      .from(".cert-index li", { autoAlpha: 0, y: 12, duration: 0.5, stagger: 0.035 }, 0.2);

    // Groups already on screen wait for most of the intro, so the page reads top to bottom.
    var introLead = delay + 0.32;

    page.querySelectorAll(".cert-group").forEach(function (group, i) {
      var head = group.querySelector(".cert-group-head");
      var items = group.querySelectorAll(".cert");
      var stages = group.querySelectorAll(".cert-stage");
      var note = group.querySelector(".cert-unlinked");
      var tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
      tl.from(head, { autoAlpha: 0, y: 20, duration: 0.6 })
        .from(items, { autoAlpha: 0, y: 28, duration: 0.7, stagger: 0.07 }, 0.1)
        .from(stages, { scale: 0.92, transformOrigin: "50% 100%", duration: 0.9, ease: "expo.out", stagger: 0.07 }, 0.1);
      if (note) tl.from(note, { autoAlpha: 0, y: 16, duration: 0.6 }, "-=0.5");

      ScrollTrigger.create({
        trigger: group,
        start: "top 88%",
        once: true,
        onEnter: function () {
          var wait = Math.max(0, introLead - (performance.now() - startAt) / 1000);
          // Neighbouring groups in the same row follow each other by a beat.
          tl.delay(wait + (i % 3) * 0.08).play();
        }
      });
    });

    // Late web fonts can move the groups; measure the triggers again once they are in.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }

  /* ---------- hover: the badge lifts and turns toward the pointer, over a soft contact shadow ---------- */ // taste-skill-ignore
  function tilt() {
    var off = [];
    page.querySelectorAll("a.cert-link").forEach(function (link) {
      var stage = link.querySelector(".cert-stage");
      var badge = link.querySelector(".cert-badge");
      var contact = link.querySelector(".cert-shadow"); // taste-skill-ignore: visible only while lifted
      if (!badge) return;
      gsap.set(badge, { transformPerspective: 700, transformOrigin: "50% 70%" });
      var to = function (target, prop, duration) { return gsap.quickTo(target, prop, { duration: duration, ease: "power3.out" }); };
      var rotX = to(badge, "rotationX", 0.5), rotY = to(badge, "rotationY", 0.5);
      var lift = to(badge, "y", 0.3), grow = to(badge, "scale", 0.3);
      var shade = to(contact, "opacity", 0.3), spread = to(contact, "scaleX", 0.3); // taste-skill-ignore
      var box = null, scrolled = 0;

      function enter(e) {
        if (e.pointerType !== "mouse") return;
        box = stage.getBoundingClientRect();
        scrolled = window.scrollY;
        lift(-6); grow(1.04); shade(1); spread(0.82);
      }
      function move(e) {
        if (!box || e.pointerType !== "mouse") return;
        // Scrolling under a resting pointer moves the badge: measure it again.
        if (window.scrollY !== scrolled) { box = stage.getBoundingClientRect(); scrolled = window.scrollY; }
        var px = gsap.utils.clamp(-0.5, 0.5, (e.clientX - box.left) / box.width - 0.5);
        var py = gsap.utils.clamp(-0.5, 0.5, (e.clientY - box.top) / box.height - 0.5);
        rotY(px * 14);
        rotX(py * -14);
      }
      function leave() {
        box = null;
        rotX(0); rotY(0); lift(0); grow(1); shade(0); spread(1);
      }
      link.addEventListener("pointerenter", enter);
      link.addEventListener("pointermove", move, { passive: true });
      link.addEventListener("pointerleave", leave);
      off.push(function () {
        link.removeEventListener("pointerenter", enter);
        link.removeEventListener("pointermove", move);
        link.removeEventListener("pointerleave", leave);
      });
    });
    return function () { off.forEach(function (fn) { fn(); }); };
  }
})();
