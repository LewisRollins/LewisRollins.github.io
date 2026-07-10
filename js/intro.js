(function () {
  var html = document.documentElement;
  // The <head> inline script already decided whether this is safe to run
  // (reduced-motion, deep-link, session-seen, and rAF support are all
  // handled there). If the class isn't present, do nothing at all.
  if (!html.classList.contains('intro-active')) return;

  var wrapper = document.querySelector('.intro-wrapper');
  var stage = document.querySelector('.intro-stage');
  if (!wrapper || !stage || !wrapper.contains(stage)) return;

  var wire = stage.querySelector('.wire');
  var pulse = stage.querySelector('.pulse');
  var chestFlash = stage.querySelector('.chest-flash');
  var nodeA = stage.querySelector('.node-a');
  var nodeB = stage.querySelector('.node-b');
  var armLeft = stage.querySelector('.arm-left');
  var armRight = stage.querySelector('.arm-right');
  var legLeft = stage.querySelector('.leg-left');
  var legRight = stage.querySelector('.leg-right');

  // The site content the intro "delivers" at the end of the scrub.
  var reveals = [
    { el: document.querySelector('.hero-lede'), start: 0.82, end: 0.94 },
    { el: document.querySelector('.hero-cta'), start: 0.86, end: 0.98 }
  ].filter(function (r) { return r.el; });

  var assemblyParts = [
    { el: stage.querySelector('.input-pin'), start: 0.490, end: 0.520 },
    { el: stage.querySelector('.head'), start: 0.500, end: 0.545 },
    { el: stage.querySelector('.visor'), start: 0.508, end: 0.553 },
    { el: stage.querySelector('.torso'), start: 0.512, end: 0.557 },
    { el: stage.querySelector('.shoulder-left'), start: 0.524, end: 0.569 },
    { el: stage.querySelector('.shoulder-right'), start: 0.524, end: 0.569 },
    { el: stage.querySelector('.hip-left'), start: 0.528, end: 0.573 },
    { el: stage.querySelector('.hip-right'), start: 0.528, end: 0.573 },
    { el: armLeft, start: 0.536, end: 0.581 },
    { el: armRight, start: 0.536, end: 0.581 },
    { el: stage.querySelector('.hand-left'), start: 0.540, end: 0.585 },
    { el: stage.querySelector('.hand-right'), start: 0.540, end: 0.585 },
    { el: legLeft, start: 0.548, end: 0.593 },
    { el: legRight, start: 0.548, end: 0.593 },
    { el: stage.querySelector('.foot-left'), start: 0.552, end: 0.597 },
    { el: stage.querySelector('.foot-right'), start: 0.552, end: 0.597 },
    { el: stage.querySelector('.shadow'), start: 0.565, end: 0.610 }
  ].filter(function (p) { return p.el; });

  var wireLength = 0;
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
    if (wire && wire.getTotalLength) {
      wireLength = wire.getTotalLength();
      wire.style.strokeDasharray = String(wireLength);
    }
    introDistance = wrapper.offsetHeight - window.innerHeight;
  }

  function updateFrame() {
    if (!active) return;
    var scrollY = window.scrollY || window.pageYOffset;
    var progress = introDistance > 0 ? clamp01(scrollY / introDistance) : 1;

    if (Math.abs(progress - lastProgress) < 0.001) return;
    lastProgress = progress;

    // Phase 1 (0 - 0.25): from the clean landing, the node graph draws itself in.
    var drawT = remap(progress, 0, 0.25, 0, 1);
    if (wire) wire.style.strokeDashoffset = String(wireLength * (1 - drawT));
    if (nodeA) nodeA.style.opacity = String(remap(progress, 0, 0.10, 0, 1));
    if (nodeB) nodeB.style.opacity = String(remap(progress, 0.10, 0.25, 0, 1));

    // Phase 2 (0.25 - 0.5): pulse travels the wire toward the robot.
    var pulseOpacity = 0;
    if (progress > 0.25 && progress < 0.5) {
      pulseOpacity = Math.min(remap(progress, 0.25, 0.27, 0, 1), remap(progress, 0.48, 0.50, 1, 0));
    }
    if (pulse) {
      pulse.style.opacity = String(pulseOpacity);
      pulse.style.offsetDistance = remap(progress, 0.25, 0.5, 0, 100) + '%';
    }

    // Flash where the pulse plugs into the robot, right at the phase boundary.
    if (chestFlash) {
      var flash = Math.max(0, 1 - Math.abs(progress - 0.49) / 0.03);
      chestFlash.style.opacity = String(flash * 0.9);
      chestFlash.style.transform = 'scale(' + (1 + flash * 0.8) + ')';
    }

    // Phase 3 (0.5 - 0.61): robot assembles, staggered per part.
    assemblyParts.forEach(function (part) {
      part.el.style.opacity = String(remap(progress, part.start, part.end, 0, 1));
    });

    // Phase 3b (0.65 - 0.82): a couple of walk-cycle steps, ramping in and back out.
    var walkLocal = remap(progress, 0.65, 0.82, 0, 1);
    var envelope = Math.sin(Math.min(walkLocal, 1) * Math.PI);
    var stepAngle = Math.sin(walkLocal * Math.PI * 4) * 18 * envelope;
    if (legLeft) legLeft.style.transform = 'rotate(' + stepAngle + 'deg)';
    if (legRight) legRight.style.transform = 'rotate(' + (-stepAngle) + 'deg)';
    if (armLeft) armLeft.style.transform = 'rotate(' + (-stepAngle * 0.8) + 'deg)';
    if (armRight) armRight.style.transform = 'rotate(' + (stepAngle * 0.8) + 'deg)';

    // Phase 4 (0.82 - 1.0): stage eases out while the actual site content
    // (lede + CTA row) fades in beneath it — the intro delivers the page.
    stage.style.opacity = String(remap(progress, 0.82, 1.0, 1, 0));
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
