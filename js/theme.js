/* Shabitha Portfolio · lamp theme switch (shared by all pages). No dependencies.
   The initial theme is set by a tiny inline script in each page's <head> (no flash).
   Stored choice: localStorage "pf-theme" = "dark" | "light". First visit: dark. */
(function () {
  var KEY = 'pf-theme';
  var root = document.documentElement;
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var META = { dark: '#170F15', light: '#FFF4F7' };

  function current() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  function syncUI() {
    var t = current();
    var label = t === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
    var btns = document.querySelectorAll('[data-pf-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-label', label);
      btns[i].setAttribute('title', label);
      btns[i].setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', META[t]);
  }

  function apply(t, persist) {
    root.setAttribute('data-theme', t);
    if (persist) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    syncUI();
  }

  function toggle(btn) {
    var next = current() === 'light' ? 'dark' : 'light';
    if (reduce.matches) { apply(next, true); return; }

    var r = btn.getBoundingClientRect();
    var x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2);
    root.style.setProperty('--pf-lx', x + 'px');
    root.style.setProperty('--pf-ly', y + 'px');

    // Warm light spreading from the lamp (ON) or fading away (OFF)
    var glow = document.createElement('div');
    glow.className = 'pf-lamp-glow ' + (next === 'light' ? 'pf-lamp-glow--on' : 'pf-lamp-glow--off');
    glow.setAttribute('aria-hidden', 'true');
    document.body.appendChild(glow);
    setTimeout(function () { glow.remove(); }, 1000);

    if (document.startViewTransition) {
      root.classList.add('pf-vt-theme');
      var vt = document.startViewTransition(function () { apply(next, true); });
      vt.ready.then(function () {
        var rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        root.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + rad + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 750, easing: 'cubic-bezier(.16,1,.3,1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(function () {});
      vt.finished.then(function () { root.classList.remove('pf-vt-theme'); }, function () { root.classList.remove('pf-vt-theme'); });
    } else {
      root.classList.add('pf-theme-anim');
      apply(next, true);
      setTimeout(function () { root.classList.remove('pf-theme-anim'); }, 700);
    }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-pf-theme-toggle]');
    if (btn) { e.preventDefault(); toggle(btn); }
  });

  // Keep every open tab in sync
  window.addEventListener('storage', function (e) {
    if (e.key === KEY && (e.newValue === 'light' || e.newValue === 'dark')) apply(e.newValue, false);
  });

  syncUI();
})();
