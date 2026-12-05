/* Shabitha Portfolio · About (Maker-style scroll choreography)
   One rAF-throttled scroll handler drives every effect through CSS variables:
   --mk-h  hero progress     → planet sinks/grows, headline lifts and fades
   --mk-y  mosaic columns    → each column drifts at its own speed (data-mk-speed)
   --mk-x  milestones rail   → cards glide sideways while the section passes (desktop only)
   --mk-q  philosophy bloom  → background scrubs (parallax + slow turn)
   --mk-g  skills cards      → scale 0.8 → 1 and fade in, staggered
   Reduced motion: nothing moves; the rail stays a normal horizontally scrollable list. */
(function () {
  var doc = document;
  if (!doc.querySelector('[data-pf-page="about"]')) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The footer sits underneath the page (revealed at the end). If keyboard focus moves into it
  // before it is revealed, jump to the end so the focused link is never hidden behind content.
  var footer = doc.querySelector('.pf-footer');
  if (footer) footer.addEventListener('focusin', function () {
    if (getComputedStyle(footer).position !== 'sticky') return;
    var max = doc.documentElement.scrollHeight - innerHeight;
    if (scrollY < max - 2) scrollTo({ top: max, behavior: 'instant' });
  });

  // intro curtain: mark seen, remove after it lifts
  if (doc.documentElement.hasAttribute('data-mk-intro')) {
    try { sessionStorage.setItem('pf-mk-intro', '1'); } catch (e) {}
    setTimeout(function () { doc.documentElement.removeAttribute('data-mk-intro'); }, 2700);
  }
  // milestones: duplicate the cards (hidden from assistive tech) and run a continuous marquee
  var mrail = doc.querySelector('[data-mk-rail]');
  if (mrail && !reduce) {
    var mtrack = mrail.querySelector('.pf-mk-rail__track');
    [].slice.call(mtrack.children).forEach(function (c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.setAttribute('inert', ''); k.removeAttribute('id'); mtrack.appendChild(k); });
    mrail.classList.add('is-marquee'); mrail.removeAttribute('data-mk-rail');
    var setDur = function () { mtrack.style.setProperty('--mk-dur', Math.round(mtrack.scrollWidth / 2 / 51) + 's'); };
    setDur(); addEventListener('resize', setDur);
  }

  if (reduce) return;

  var hero = doc.querySelector('.pf-mk-hero');
  var cols = [];   // reference founder grid is static (tiles only fade/slide in), so no column drift
  var mosaic = doc.querySelector('.pf-mk-mosaic');
  var rail = doc.querySelector('[data-mk-rail]');
  var track = rail && rail.querySelector('.pf-mk-rail__track');
  var quote = doc.querySelector('[data-mk-scrub]');
  var quoteSec = quote && quote.closest('section');
  var guestsSec = doc.querySelector('[data-mk-guests]');
  var guests = guestsSec ? [].slice.call(guestsSec.querySelectorAll('[data-mk-guest]')) : [];
  var wide = window.matchMedia('(min-width: 1024px)');

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function progress(el, startFrac, endFrac) {        // 0 when el top hits startFrac·vh, 1 when el bottom passes endFrac·vh
    var r = el.getBoundingClientRect(), vh = innerHeight;
    var start = vh * startFrac, end = vh * endFrac;
    return clamp((start - r.top) / ((start - end) + r.height), 0, 1);
  }

  function setRailMode() {
    if (!rail) return;
    var driven = wide.matches && track.scrollWidth > rail.clientWidth + 40;
    rail.classList.toggle('is-driven', driven);
    rail.setAttribute('tabindex', driven ? '-1' : '0');
    if (!driven) track.style.removeProperty('--mk-x');
  }

  var ticking = false;
  function frame() {
    ticking = false;
    var vh = innerHeight;
    if (hero) hero.style.setProperty('--mk-h', clamp(scrollY / (hero.offsetHeight || 1), 0, 1).toFixed(3));
    if (mosaic) {
      var mr = mosaic.getBoundingClientRect();
      if (mr.bottom > -200 && mr.top < vh + 200) {
        var off = (mr.top + mr.height / 2) - vh / 2;
        cols.forEach(function (c) { c.style.setProperty('--mk-y', (off * parseFloat(c.getAttribute('data-mk-speed'))).toFixed(1) + 'px'); });
      }
    }
    if (rail && rail.classList.contains('is-driven')) {
      var p = progress(rail, .45, .05);
      var max = track.scrollWidth - rail.clientWidth;
      track.style.setProperty('--mk-x', (-p * max).toFixed(1) + 'px');
    }
    if (quote) quoteSec.style.setProperty('--mk-q', progress(quoteSec, 1, 0).toFixed(3));
    if (guestsSec) {
      var g = progress(guestsSec, .95, .6);
      guests.forEach(function (el, i) { el.style.setProperty('--mk-g', clamp(g * 1.6 - i * .14, 0, 1).toFixed(3)); });
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', function () { setRailMode(); onScroll(); });
  if (wide.addEventListener) wide.addEventListener('change', setRailMode);
  setRailMode(); frame();
})();
