/* Shabitha Portfolio · shared navigation helpers (Stage 1). No dependencies. */
(function () {
  var nav = document.querySelector('.pf-nav');
  if (nav) {
    var onScroll = function () { nav.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // The page's own script toggles .hidden on #mobile-menu; keep ARIA state in sync with it.
  var btn = document.getElementById('mobile-menu-btn');
  var menu = document.getElementById('mobile-menu');
  if (btn && menu) {
    var sync = function () { btn.setAttribute('aria-expanded', menu.classList.contains('hidden') ? 'false' : 'true'); };
    new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['class'] });
    sync();
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.classList.contains('hidden')) { menu.classList.add('hidden'); btn.focus(); }
    });
  }

  var year = document.querySelector('[data-pf-year]');
  if (year) year.textContent = String(new Date().getFullYear());
})();
