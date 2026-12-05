/* Shabitha Portfolio · Projects (LimeDuo-style scroll choreography)
   - Hero: pinned; copy lifts away, the layered stack separates into labelled layers, then re-stacks.
   - Band: slides sideways with scroll.
   - Featured: pinned scene. Visible featured projects sit on a ring; for each one the ring turns it
     to the front, a colour flood opens from it, the giant word fades in, real screens rise in layers
     and the details appear bottom-left. Re-built when a filter changes the visible projects.
   - Behance panel: media panels wipe in and screenshots settle as they enter.
   - Chrome: progress line, section rail number, cursor disc over Behance media.
   Reduced motion → nothing is pinned or animated; the static layout from projects.css is used. */
(function () {
  var doc = document, root = doc.documentElement;
  if (!doc.querySelector('[data-pf-page="projects"]')) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktop = window.matchMedia('(min-width: 1024px) and (min-height: 700px)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }
  function prog(el) {           // 0 → 1 while a tall pinned element scrolls through
    var r = el.getBoundingClientRect(), span = r.height - innerHeight;
    return span > 0 ? clamp(-r.top / span, 0, 1) : 0;
  }

  var hero = doc.querySelector('[data-ld-hero]');
  var band = doc.querySelector('[data-ld-band]');
  // band: continuous marquee (two identical halves) + pause button, as on the reference
  if (band) {
    var half = band.innerHTML; band.innerHTML = half + half;
    var pauseBtn = doc.querySelector('[data-ld-pause]');
    if (pauseBtn) pauseBtn.addEventListener('click', function () {
      var on = band.parentElement.classList.toggle('is-paused');
      pauseBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); pauseBtn.setAttribute('aria-label', on ? 'Play animation' : 'Pause animation');
      pauseBtn.innerHTML = on ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="6" width="3.5" height="12" rx="1"/><rect x="13.5" y="6" width="3.5" height="12" rx="1"/></svg>';
    });
  }
  var works = doc.querySelector('[data-ld-works]');
  var scene = works && works.querySelector('.pf-ld-scene');
  var dotsBox = works && works.querySelector('.pf-ld-dots');
  var progress = doc.querySelector('.pf-ld-progress');
  var rail = doc.querySelector('.pf-ld-rail');
  var railNum = rail && rail.querySelector('b');
  var allSlots = works ? [].slice.call(works.querySelectorAll('[data-ld-slot]')) : [];
  var slots = [];
  var sections = [hero, doc.querySelector('.pf-filters-wrap'), works, doc.querySelector('.pf-ld-services'), doc.querySelector('.pf-ld-cta')].filter(Boolean);

  /* ----- static reveal for showcase blocks & Behance panels (works on every screen size) ----- */
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); e.target.classList.remove('pf-ld-wait'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .12 });
    allSlots.forEach(function (s) { io.observe(s); });
    [].forEach.call(doc.querySelectorAll('.pf-ld-services .pf-bcard'), function (c) {
      if (c.getBoundingClientRect().top > innerHeight) { c.classList.add('pf-ld-wait'); io.observe(c); }
    });
  } else allSlots.forEach(function (s) { s.classList.add('is-in'); });

  /* ----- featured scene setup ----- */
  function media(s) { return s.querySelector('.pf-fcard__media, .pf-pcard__cover'); }
  var nav = doc.querySelector('.pf-nav');
  var stack = doc.querySelector('.pf-ld-stack'), gap = doc.querySelector('.pf-ld-h1__gap');
  function layoutHero() {
    root.style.setProperty('--ld-sbw', (innerWidth - root.clientWidth) + 'px');
    if (!hero) return;
    var pin = desktop.matches;
    // the hero sits under the (sticky) nav like LimeDuo's full-bleed opening frame
    hero.style.marginTop = pin && nav ? -nav.offsetHeight + 'px' : '';
    // centre the layered stack in the gap between "My" and "Creative"
    if (stack && gap && pin) {
      var g = gap.getBoundingClientRect(), sc = hero.querySelector('.pf-ld-hero__scene').getBoundingClientRect();
      stack.style.left = (g.left - sc.left + g.width / 2).toFixed(1) + 'px';
    } else if (stack) stack.style.left = '';
  }
  function setupWorks() {
    if (!works) return;
    slots = allSlots.filter(function (s) { return s.style.display !== 'none'; });
    var live = !reduce && desktop.matches && slots.length > 0;
    works.classList.toggle('is-live', live);
    works.style.setProperty('--ld-n', slots.length || 1);
    allSlots.forEach(function (s) { var m = media(s); if (m) m.style.transform = ''; s.style.removeProperty('--ld-f'); });
    if (dotsBox) dotsBox.innerHTML = live ? slots.map(function () { return '<i></i>'; }).join('') : '';
  }

  function frameWorks() {
    if (!works || !works.classList.contains('is-live')) return;
    var n = slots.length, step = 360 / Math.max(n, 3), R = Math.min(innerWidth * .3, 460);
    var P = prog(works.querySelector('.pf-ld-track'));
    var t = P * (n + .55) - .55;                       // −0.55 … n  (intro, then one segment per project)
    var seg = clamp(Math.floor(t), 0, n - 1), u = t - seg;
    var turn = t < 0 ? 0 : seg + (seg < n - 1 ? smooth((u - .82) / .18) : 0);
    var openF = smooth(u / .22);
    var closeF = seg < n - 1 ? 1 - smooth((u - .82) / .14) : 1 - smooth((u - .86) / .14);
    var f = t < 0 ? 0 : Math.min(openF, closeF);
    scene.style.setProperty('--ld-intro', (1 - smooth((t + .25) / .25)).toFixed(3));
    scene.style.setProperty('--ld-halo', (turn % 1).toFixed(3));
    scene.style.setProperty('--ld-disc', smooth((f - .55) / .45).toFixed(3));
    scene.style.setProperty('--ld-fa', f.toFixed(3));
    slots.forEach(function (s, j) {
      var active = j === seg && t >= 0;
      var ff = active ? f : 0;
      var sv = active ? smooth((u - .18) / .22) * closeF : 0;
      var bv = active ? smooth((u - .26) / .2) * closeF : 0;
      s.style.setProperty('--ld-f', ff.toFixed(4));
      s.style.setProperty('--ld-s', sv.toFixed(4));
      s.style.setProperty('--ld-b', bv.toFixed(4));
      s.style.setProperty('--ld-z', active ? 5 : 1);
      // object on the ring
      var th = (j - turn) * step * Math.PI / 180;
      var x = Math.sin(th) * R, z = (Math.cos(th) - 1) * R, y = (1 - Math.cos(th)) * -40;
      var focus = active ? ff : 0;
      // when its screens rise, the object slides right and grows a little (layered composition)
      var shiftX = focus * innerWidth * (s.querySelector('.pf-ld-site') ? .2 : 0) * sv;
      var sc = 1 + focus * .22;
      var ry = -Math.sin(th) * 28 + focus * -10;
      var m = media(s);
      if (m) m.style.transform = 'translate(-50%,-50%) translate3d(' + (x + shiftX).toFixed(1) + 'px,' + y.toFixed(1) + 'px,' + z.toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg) rotateX(' + (6 - focus * 6).toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      if (m) m.style.opacity = (Math.cos(th) < -.2 ? .35 : 1);
    });
    if (dotsBox) [].forEach.call(dotsBox.children, function (d, j) { d.classList.toggle('is-on', j === Math.round(clamp(turn, 0, n - 1))); });
  }

  /* ----- hero, band, chrome ----- */
  function frame() {
    ticking = false;
    var y = scrollY, H = root.scrollHeight - innerHeight;
    if (progress) progress.style.setProperty('--ld-sp', (H > 0 ? y / H : 0).toFixed(4));
    if (rail) {
      rail.style.setProperty('--ld-sp', (H > 0 ? y / H : 0).toFixed(4));
      var idx = 0; sections.forEach(function (s, i) { if (s.getBoundingClientRect().top < innerHeight * .5) idx = i; });
      railNum.textContent = ('0' + (idx + 1)).slice(-2);
    }
    if (reduce) return;
    if (hero && desktop.matches) {
      var p = prog(hero);
      hero.style.setProperty('--ld-out', smooth(p / .16).toFixed(3));
      var ex = p < .62 ? smooth((p - .12) / .3) : 1 - smooth((p - .62) / .26);
      hero.style.setProperty('--ld-ex', ex.toFixed(3));
      hero.style.setProperty('--ld-spin', smooth(p).toFixed(3));
      hero.style.setProperty('--ld-lift', smooth((p - .85) / .15).toFixed(3));
    }
    if (band) {
      var br = band.getBoundingClientRect();
      if (br.bottom > -200 && br.top < innerHeight + 200) band.style.setProperty('--ld-band', (-(innerHeight - br.top) * .55).toFixed(1) + 'px');
    }
    frameWorks();
  }
  var ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', function () { layoutHero(); setupWorks(); onScroll(); });
  if (desktop.addEventListener) desktop.addEventListener('change', function () { layoutHero(); setupWorks(); onScroll(); });

  // filters: the page's own filter script runs first (same click), then the scene is rebuilt
  [].forEach.call(doc.querySelectorAll('.filter-btn'), function (b) {
    b.addEventListener('click', function () { setTimeout(function () { setupWorks(); onScroll(); }, 0); });
  });

  /* ----- cursor disc ----- */
  if (fine && !reduce) {
    var cur = doc.querySelector('.pf-ld-cursor');
    if (cur) {
      addEventListener('pointermove', function (e) {
        cur.style.setProperty('--cx', e.clientX + 'px'); cur.style.setProperty('--cy', e.clientY + 'px');
        cur.classList.add('is-on');
        cur.classList.toggle('is-big', !!(e.target.closest && e.target.closest('[data-ld-cursor]')));
      }, { passive: true });
      doc.addEventListener('pointerleave', function () { cur.classList.remove('is-on'); });
    }
  }

  // keyboard: bring a featured project to the front when focus moves into it
  if (works) works.addEventListener('focusin', function (e) {
    if (!works.classList.contains('is-live')) return;
    var j = slots.indexOf(e.target.closest('[data-ld-slot]'));
    if (j < 0) return;
    var track = works.querySelector('.pf-ld-track'), r = track.getBoundingClientRect();
    var P = (j + .5 + .55) / (slots.length + .55);
    scrollTo({ top: scrollY + r.top + P * (r.height - innerHeight), behavior: 'instant' });
  });

  layoutHero(); setupWorks(); frame();
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { layoutHero(); });
})();
