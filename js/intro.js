(function () {
  var html = document.documentElement;
  // The <head> inline script already decided whether this is safe to run
  // (reduced-motion, deep-link, session-seen, and rAF support are all
  // handled there). If the class isn't present, do nothing at all.
  if (!html.classList.contains('intro-active')) return;

  var wrapper = document.querySelector('.intro-wrapper');
  var stage = document.querySelector('.intro-stage');
  if (!wrapper || !stage || !wrapper.contains(stage)) return;

  // Everything is mirrored around the portal's vertical axis, so most
  // elements come in symmetric pairs driven by the same values.
  var rings = [stage.querySelector('.ring-left'), stage.querySelector('.ring-right')].filter(Boolean);
  var wires = [stage.querySelector('.wire-left'), stage.querySelector('.wire-right')].filter(Boolean);
  var pulses = [stage.querySelector('.pulse-left'), stage.querySelector('.pulse-right')].filter(Boolean);
  var portFlashes = [stage.querySelector('.port-flash-left'), stage.querySelector('.port-flash-right')].filter(Boolean);
  var nodes = [stage.querySelector('.node-left'), stage.querySelector('.node-right')].filter(Boolean);
  var ringInner = stage.querySelector('.ring-inner');
  var portalGlow = stage.querySelector('.portal-glow');
  var armLeft = stage.querySelector('.arm-left');
  var armRight = stage.querySelector('.arm-right');
  var legLeft = stage.querySelector('.leg-left');
  var legRight = stage.querySelector('.leg-right');
  var heroBg = document.querySelector('.hero-bg');

  // The site content the intro "delivers" at the end of the scrub.
  var reveals = [
    { el: document.querySelector('.hero-lede'), start: 0.84, end: 0.94 },
    { el: document.querySelector('.hero-cta'), start: 0.87, end: 0.98 }
  ].filter(function (r) { return r.el; });

  var assemblyParts = [
    { el: stage.querySelector('.head'), start: 0.520, end: 0.565 },
    { el: stage.querySelector('.visor'), start: 0.528, end: 0.573 },
    { el: stage.querySelector('.torso'), start: 0.532, end: 0.577 },
    { el: stage.querySelector('.shoulder-left'), start: 0.544, end: 0.589 },
    { el: stage.querySelector('.shoulder-right'), start: 0.544, end: 0.589 },
    { el: stage.querySelector('.hip-left'), start: 0.548, end: 0.593 },
    { el: stage.querySelector('.hip-right'), start: 0.548, end: 0.593 },
    { el: armLeft, start: 0.556, end: 0.601 },
    { el: armRight, start: 0.556, end: 0.601 },
    { el: stage.querySelector('.hand-left'), start: 0.560, end: 0.605 },
    { el: stage.querySelector('.hand-right'), start: 0.560, end: 0.605 },
    { el: legLeft, start: 0.568, end: 0.613 },
    { el: legRight, start: 0.568, end: 0.613 },
    { el: stage.querySelector('.foot-left'), start: 0.572, end: 0.617 },
    { el: stage.querySelector('.foot-right'), start: 0.572, end: 0.617 },
    { el: stage.querySelector('.shadow'), start: 0.585, end: 0.630 }
  ].filter(function (p) { return p.el; });

  var drawables = []; // rings + wires with measured lengths
  var introDistance = 0;
  var lastProgress = -1;
  var mq = window.matchMedia('(min-width: 900px)');
  var active = mq.matches;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function remap(v, inMin, inMax, outMin, outMax) {
    var t = clamp01((v - inMin) / (inMax - inMin));
    return outMin + t * (outMax - outMin);
  }

  function measure() {
    drawables = [];
    rings.forEach(function (el) {
      var len = el.getTotalLength();
      el.style.strokeDasharray = String(len);
      drawables.push({ el: el, len: len, start: 0.0, end: 0.20 });
    });
    wires.forEach(function (el) {
      var len = el.getTotalLength();
      el.style.strokeDasharray = String(len);
      drawables.push({ el: el, len: len, start: 0.12, end: 0.26 });
    });
    introDistance = wrapper.offsetHeight - window.innerHeight;
  }

  function updateFrame() {
    if (!active) return;
    var scrollY = window.scrollY || window.pageYOffset;
    var progress = introDistance > 0 ? clamp01(scrollY / introDistance) : 1;

    if (Math.abs(progress - lastProgress) < 0.001) return;
    lastProgress = progress;

    // Phase 1 (0 - 0.26): the portal ring draws down both sides at once,
    // the two side nodes fade in, then their wires draw toward the ring.
    drawables.forEach(function (d) {
      var t = remap(progress, d.start, d.end, 0, 1);
      d.el.style.strokeDashoffset = String(d.len * (1 - t));
    });
    nodes.forEach(function (n) {
      n.style.opacity = String(remap(progress, 0.04, 0.16, 0, 1));
    });

    // Phase 2 (0.26 - 0.48): mirrored pulses travel both wires into the portal.
    var pulseOpacity = 0;
    if (progress > 0.26 && progress < 0.48) {
      pulseOpacity = Math.min(remap(progress, 0.26, 0.28, 0, 1), remap(progress, 0.46, 0.48, 1, 0));
    }
    pulses.forEach(function (p) {
      p.style.opacity = String(pulseOpacity);
      p.style.offsetDistance = remap(progress, 0.26, 0.48, 0, 100) + '%';
    });

    // Both ports flash as the pulses plug into the ring.
    var flash = Math.max(0, 1 - Math.abs(progress - 0.47) / 0.03);
    portFlashes.forEach(function (f) {
      f.style.opacity = String(flash * 0.9);
      f.style.transform = 'scale(' + (1 + flash * 0.8) + ')';
    });

    // Portal ignition (0.46 - 0.56): the glow disc and inner ring wake up.
    if (portalGlow) portalGlow.style.opacity = String(remap(progress, 0.46, 0.56, 0, 0.12));
    if (ringInner) ringInner.style.opacity = String(remap(progress, 0.46, 0.56, 0, 0.35));

    // Phase 3 (0.52 - 0.63): robot materialises inside the ring, staggered.
    assemblyParts.forEach(function (part) {
      part.el.style.opacity = String(remap(progress, part.start, part.end, 0, 1));
    });

    // Phase 3b (0.66 - 0.84): a couple of walk-cycle steps, ramping in and back out.
    var walkLocal = remap(progress, 0.66, 0.84, 0, 1);
    var envelope = Math.sin(Math.min(walkLocal, 1) * Math.PI);
    var stepAngle = Math.sin(walkLocal * Math.PI * 4) * 18 * envelope;
    if (legLeft) legLeft.style.transform = 'rotate(' + stepAngle + 'deg)';
    if (legRight) legRight.style.transform = 'rotate(' + (-stepAngle) + 'deg)';
    if (armLeft) armLeft.style.transform = 'rotate(' + (-stepAngle * 0.8) + 'deg)';
    if (armRight) armRight.style.transform = 'rotate(' + (stepAngle * 0.8) + 'deg)';

    // Phase 4 (0.84 - 1.0): stage eases out while the actual site content
    // fades in — the background render arrives first, then the lede and CTAs.
    stage.style.opacity = String(remap(progress, 0.84, 1.0, 1, 0));
    if (heroBg) heroBg.style.opacity = String(remap(progress, 0.80, 0.96, 0, 1));
    reveals.forEach(function (r) {
      var t = remap(progress, r.start, r.end, 0, 1);
      r.el.style.opacity = String(t);
      r.el.style.visibility = t > 0.01 ? 'visible' : 'hidden';
      r.el.style.transform = 'translateY(' + (16 * (1 - t)) + 'px)';
    });

    if (progress >= 0.995) {
      try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
    }
  }

  var ticking = false;
  function onScroll() {
    if (!active || ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      updateFrame();
      ticking = false;
    });
  }

  function evaluateActive() {
    active = mq.matches;
    if (active) {
      measure();
      lastProgress = -1;
      updateFrame();
    } else {
      // Below the breakpoint the CSS hiding rules no longer apply, so clear
      // any inline state the scrub left behind — the static hero must show
      // everything.
      stage.style.opacity = '';
      if (heroBg) heroBg.style.opacity = '';
      reveals.forEach(function (r) {
        r.el.style.opacity = '';
        r.el.style.visibility = '';
        r.el.style.transform = '';
      });
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', evaluateActive);
  if (mq.addEventListener) mq.addEventListener('change', evaluateActive);

  evaluateActive();
})();
