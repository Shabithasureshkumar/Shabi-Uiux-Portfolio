/* Shabitha Portfolio · shared motion utilities. No dependencies.
   - Reveal: [data-reveal] (and its [data-stagger] children) fade/rise in when scrolled into view.
     Anything already on screen at load is shown immediately; nothing is hidden without JS.
   - Pointer depth: [data-depth] sets --pf-px / --pf-py (-1..1) for layered parallax (fine pointers only).
   - Spotlight: .pf-spot elements get --mx / --my for a glowing border that follows the pointer.
   - Scroll parallax: [data-parallax="0.08"] moves gently with scroll (desktop only).
   All motion is skipped when the visitor prefers reduced motion. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;
  root.classList.add('pf-motion');

  // ---- Reveal + stagger ----
  var items = [];
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.style.setProperty('--pf-i', Math.min(i, 8));
      if (!child.hasAttribute('data-reveal')) child.setAttribute('data-reveal', group.getAttribute('data-stagger') || '');
    });
  });
  document.querySelectorAll('[data-reveal]').forEach(function (el) {
    el.classList.add('pf-reveal');
    var kind = el.getAttribute('data-reveal');
    if (kind) el.classList.add('pf-reveal--' + kind);
    var r = el.getBoundingClientRect();
    if (r.top > window.innerHeight * 0.9) { el.classList.add('pf-pending'); items.push(el); }
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.remove('pf-pending'); io.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  items.forEach(function (el) { io.observe(el); });

  // ---- Spotlight cards ----
  if (finePointer) {
    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest && e.target.closest('.pf-spot');
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  // ---- Pointer depth (hero layers) ----
  if (finePointer) {
    document.querySelectorAll('[data-depth]').forEach(function (zone) {
      var target = zone.querySelector('[data-depth-target]') || zone;
      var raf = 0, px = 0, py = 0;
      zone.addEventListener('pointermove', function (e) {
        var r = zone.getBoundingClientRect();
        px = ((e.clientX - r.left) / r.width) * 2 - 1;
        py = ((e.clientY - r.top) / r.height) * 2 - 1;
        zone.style.setProperty('--pf-cx', (e.clientX - r.left) + 'px');
        zone.style.setProperty('--pf-cy', (e.clientY - r.top) + 'px');
        if (!raf) raf = requestAnimationFrame(function () {
          target.style.setProperty('--pf-px', px.toFixed(3));
          target.style.setProperty('--pf-py', py.toFixed(3));
          raf = 0;
        });
      }, { passive: true });
      zone.addEventListener('pointerleave', function () {
        target.style.setProperty('--pf-px', 0); target.style.setProperty('--pf-py', 0);
      });
    });
  }

  // ---- Scroll parallax (desktop) ----
  var para = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  if (para.length && window.innerWidth >= 768) {
    var ticking = false;
    var update = function () {
      var vh = window.innerHeight;
      para.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.06;
        var offset = (r.top + r.height / 2 - vh / 2) * -speed;
        el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
      });
      ticking = false;
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }
})();
