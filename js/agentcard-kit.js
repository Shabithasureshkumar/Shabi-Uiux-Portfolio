/* Shabitha Portfolio · Agentcard kit · interactions (Home + Contact, recreated from agentcard.com)
   loader · universe + rails (agentcard-gl.js) · CRT grain screens · pullable card trails · keycap counter ·
   live email preview + project-type tabs · auto-advancing preference tabs with chat · paper-unfold FAQ with
   draggable stickers that travel into a row · scanline footer glyphs · reveals.
   Reduced motion: no loader, no autoplay, no scroll scenes; everything is shown in its final state. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  if (!doc.querySelector('[data-ac-kit]')) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var GL = window.PFContactGL;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || doc).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function onVisible(el, cb, opts) { if (!('IntersectionObserver' in window)) { cb(true); return; } new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, opts || {}).observe(el); }
  root.classList.add('ct-js');

  /* ---------- 1. loader ---------- */
  var loader = $('[data-ct-loader]');
  if (loader && root.hasAttribute('data-ct-intro')) {
    try { sessionStorage.setItem('pf-ct-intro', '1'); } catch (e) {}
    var done = false, finish = function () { if (done) return; done = true; loader.classList.add('is-done'); setTimeout(function () { root.removeAttribute('data-ct-intro'); }, 500); };
    // Agentcard exit: the pink field breaks into pixels that clear from the edges inward, the wordmark goes last
    var dissolve = function () {
      if (done) return;
      var cv = doc.createElement('canvas'), w = cv.width = innerWidth, h = cv.height = innerHeight, x = cv.getContext('2d');
      var sz = Math.max(18, Math.round(Math.min(w, h) / 22)), cells = [];
      for (var yy = 0; yy < h; yy += sz) for (var xx = 0; xx < w; xx += sz) { var dx = (xx + sz / 2 - w / 2) / w, dy = (yy + sz / 2 - h / 2) / h; cells.push({ x: xx, y: yy, t: 1 - Math.hypot(dx, dy) * 1.4 + Math.random() * .45 }); }
      cv.className = 'ct-loader__px'; loader.insertBefore(cv, loader.firstChild); loader.classList.add('is-px');
      var t0 = performance.now(), D = 650;
      (function step(now) {
        var p = (now - t0) / D; x.clearRect(0, 0, w, h); x.fillStyle = '#C24E80';
        cells.forEach(function (c) { if (c.t > p * 1.5 - .25) x.fillRect(c.x, c.y, sz, sz); });
        if (p < 1) requestAnimationFrame(step); else finish();
      })(t0);
    };
    setTimeout(dissolve, 1950);
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (n) { window.addEventListener(n, function () { done = false; finish(); done = true; }, { once: true, passive: true }); });
  }

  /* mobile glass bar sits under the announcement, then sticks 8px from the top (Agentcard phone header) */
  var navTop = function () { root.style.setProperty('--ct-navtop', Math.max(8, 44 - scrollY) + 'px'); };
  navTop(); window.addEventListener('scroll', navTop, { passive: true });

  /* ---------- 2. WebGL scenes ---------- */
  if (GL) {
    var hero = $('[data-ct-universe]'); if (hero) GL.universe(hero);
    var rails = $('.ct-rails__pin'); if (rails) GL.rails(rails);
  }

  /* ---------- 3. CRT grain screens (low-res noise + drifting pink blobs) ---------- */
  $$('.ct-grain').forEach(function (cv, idx) {
    var w = 64, h = 40; cv.width = w; cv.height = h;
    var x = cv.getContext('2d'), img = x.createImageData(w, h), d = img.data, t = idx * 17, timer = 0;
    var blobs = [[.25, .35, 18, [217, 108, 150]], [.75, .7, 20, [168, 61, 104]], [.55, .2, 14, [120, 40, 90]]];
    function draw() {
      t += 1;
      for (var yy = 0; yy < h; yy++) {
        var shift = (Math.sin(yy * .7 + t * .3) > .93) ? 3 : 0;
        for (var xx = 0; xx < w; xx++) {
          var r = 8, g = 4, b = 7;
          for (var k = 0; k < blobs.length; k++) {
            var bl = blobs[k], bx = (bl[0] + Math.sin(t * .02 + k * 2) * .18) * w, by = (bl[1] + Math.cos(t * .017 + k) * .2) * h;
            var dd = Math.hypot(xx + shift - bx, (yy - by) * 1.6), f = Math.max(0, 1 - dd / bl[2]); f = f * f;
            r += bl[3][0] * f * .55; g += bl[3][1] * f * .55; b += bl[3][2] * f * .55;
          }
          var n = (Math.random() - .5) * 26, o = (yy * w + xx) * 4;
          d[o] = r + n; d[o + 1] = g + n * .6; d[o + 2] = b + n; d[o + 3] = 255;
        }
      }
      x.putImageData(img, 0, 0);
    }
    draw();
    if (!reduce) onVisible(cv, function (v) { clearInterval(timer); if (v) timer = setInterval(draw, 100); }, { rootMargin: '100px' });
  });

  /* ---------- 4. Vault stack tilt ---------- */
  if (fine && !reduce) $$('[data-ct-tilt]').forEach(function (st) {
    var stack = $('.ct-stack', st) || $('.ct-shots__cover', st); if (!stack) return;
    st.addEventListener('pointermove', function (e) { var r = st.getBoundingClientRect(); stack.style.setProperty('--tx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); stack.style.setProperty('--ty', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); });
    st.addEventListener('pointerleave', function () { stack.style.setProperty('--tx', 0); stack.style.setProperty('--ty', 0); });
  });

  /* ---------- 5. keycaps counter ---------- */
  var clicks = $('[data-ct-clicks]'), count = 0;
  $$('.ct-key').forEach(function (k) {
    k.addEventListener('click', function () { count++; if (clicks) clicks.textContent = count; k.classList.add('is-press'); setTimeout(function () { k.classList.remove('is-press'); }, 120); });
  });

  /* ---------- 6. LinkedIn window: highlight cycles through rows ---------- */
  var rows = $$('.ct-glass .ct-row'), ri = 1;
  if (rows.length && !reduce) setInterval(function () { rows.forEach(function (r) { r.classList.remove('is-on'); }); ri = (ri + 1) % rows.length; rows[ri].classList.add('is-on'); }, 2400);

  /* ---------- 7. form: project-type tabs ⇄ select, live email preview ---------- */
  var sel = $('#project-type'), budget = $('#budget'), tabs = $$('[data-ct-typetabs] .ct-tab');
  function syncTabs() { tabs.forEach(function (t) { t.setAttribute('aria-pressed', t.getAttribute('data-value') === sel.value ? 'true' : 'false'); }); }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      sel.value = t.getAttribute('data-value');
      sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
  var pv = {}; $$('[data-ct-pv]').forEach(function (b) { pv[b.getAttribute('data-ct-pv')] = b; });
  function preview() {
    if (!sel) return;
    var name = $('#name').value.trim(), email = $('#email').value.trim(), msg = $('#message').value.trim();
    var type = sel.value ? sel.options[sel.selectedIndex].text : '…', bud = budget.value ? budget.options[budget.selectedIndex].text : 'Not specified';
    if (pv.subject) pv.subject.textContent = $('#subject').value.trim() || '…';
    if (pv.name) pv.name.textContent = name || '…'; if (pv.email) pv.email.textContent = email || '…';
    if (pv.type) pv.type.textContent = type; if (pv.budget) pv.budget.textContent = bud; if (pv.message) pv.message.textContent = msg || '…';
    syncTabs();
  }
  if (sel) { ['input', 'change'].forEach(function (ev) { $('#contact-form').addEventListener(ev, preview); }); preview(); }

  /* ---------- 8. preference tabs: auto-advance every 4.2s with a fill bar, chat swaps ---------- */
  var ptabs = $$('[data-ct-prefs] .ct-tab'), chat = $('[data-ct-chat]'), pi = 0, ptimer = 0, paused = false;
  function showPref(i, user) {
    pi = (i + ptabs.length) % ptabs.length;
    ptabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === pi ? 'true' : 'false'); t.tabIndex = k === pi ? 0 : -1; var bar = $('.ct-tab__bar', t); if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; } });
    var t = ptabs[pi];
    $('[data-ct-q]', chat).textContent = t.getAttribute('data-label');
    $('[data-ct-a]', chat).textContent = t.getAttribute('data-text');
    var cta = $('[data-ct-cta]', chat); cta.textContent = t.getAttribute('data-cta'); cta.setAttribute('href', t.getAttribute('data-href'));
    if (/^https?:/.test(t.getAttribute('data-href'))) { cta.target = '_blank'; cta.rel = 'noopener'; } else { cta.removeAttribute('target'); cta.removeAttribute('rel'); }
    chat.classList.remove('is-swap'); void chat.offsetWidth; if (!reduce) chat.classList.add('is-swap');
    if (user) restart();
  }
  function restart() { clearTimeout(ptimer); if (reduce || paused) return; ptimer = setTimeout(function () { showPref(pi + 1); restart(); }, 4200); }
  if (ptabs.length && chat) {
    ptabs.forEach(function (t, k) {
      t.addEventListener('click', function () { showPref(k, true); });
      t.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); showPref(pi + 1, true); ptabs[pi].focus(); } if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); showPref(pi - 1, true); ptabs[pi].focus(); } });
    });
    var prow = chat.closest('.ct-intg__row');
    prow.addEventListener('pointerenter', function () { paused = true; clearTimeout(ptimer); });
    prow.addEventListener('pointerleave', function () { paused = false; restart(); });
    prow.addEventListener('focusin', function () { paused = true; clearTimeout(ptimer); });
    prow.addEventListener('focusout', function () { paused = false; restart(); });
    showPref(0); onVisible(prow, function (v) { if (v) restart(); else clearTimeout(ptimer); });
  }

  /* ---------- 8b. generic auto-advancing tab groups (Agentcard integrations: 4.2s turn with a fill bar) ---------- */
  $$('[data-ct-autotabs]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list), row = list.closest('.ct-intg__row') || list.parentElement, code = row && $('[data-ct-codeview]', row), i = 0, timer = 0, hold = false;
    function show(k, user) {
      i = (k + tabs.length) % tabs.length;
      tabs.forEach(function (t, n) { var on = n === i; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; var p = doc.getElementById(t.getAttribute('aria-controls')); if (p) p.hidden = !on; var bar = $('.ct-tab__bar', t); if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; } });
      var panel = doc.getElementById(tabs[i].getAttribute('aria-controls'));
      if (code && panel) code.textContent = panel.getAttribute('data-code') || '';
      if (user) loop();
    }
    function loop() { clearTimeout(timer); if (reduce || hold) return; timer = setTimeout(function () { show(i + 1); loop(); }, 4200); }
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { show(k, true); });
      t.addEventListener('keydown', function (e) { var d = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0; if (d) { e.preventDefault(); show(i + d, true); tabs[i].focus(); } });
    });
    row.addEventListener('pointerenter', function () { hold = true; clearTimeout(timer); });
    row.addEventListener('pointerleave', function () { hold = false; loop(); });
    row.addEventListener('focusin', function () { hold = true; clearTimeout(timer); });
    row.addEventListener('focusout', function () { hold = false; loop(); });
    show(0); onVisible(row, function (v) { if (v) loop(); else clearTimeout(timer); });
  });

  /* ---------- 9. trails: line through the cards; cards can be pulled and spring back ---------- */
  $$('[data-ct-trail]').forEach(function (trail) {
    var mode = trail.getAttribute('data-ct-trail'), svg = $('.ct-trail__line', trail), paths = $$('path', svg), items = $$('[data-ct-pull]', trail);
    function centers() { var b = trail.getBoundingClientRect(); return items.map(function (el) { var r = el.getBoundingClientRect(); return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, w: r.width, h: r.height }; }); }
    function draw() {
      var c = centers(); if (!c.length) return;
      var order = c.map(function (_, i) { return i; });
      var vertical = innerWidth < 1024 && mode === 'row';
      if (mode === 'snake') {
        var cols = Math.max(1, Math.round(trail.querySelector('ul').getBoundingClientRect().width / (c[0].w + 30))), o = [];
        for (var r0 = 0; r0 * cols < c.length; r0++) { var seg = order.slice(r0 * cols, r0 * cols + cols); if (r0 % 2) seg.reverse(); o = o.concat(seg); }
        order = o;
      }
      var d = '';
      order.forEach(function (i, k) {
        var p = c[i]; if (!k) { d += 'M' + p.x.toFixed(1) + ' ' + p.y.toFixed(1); return; }
        var q = c[order[k - 1]], sameRow = Math.abs(q.y - p.y) < p.h * .6 && !vertical;
        if (sameRow) d += ' L' + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
        else d += ' C' + q.x.toFixed(1) + ' ' + (q.y + (p.y - q.y) * .5).toFixed(1) + ' ' + p.x.toFixed(1) + ' ' + (q.y + (p.y - q.y) * .5).toFixed(1) + ' ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
      });
      paths.forEach(function (p) { p.setAttribute('d', d); });
    }
    draw(); window.addEventListener('resize', draw); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(draw);
    onVisible(trail, function (v) { if (v) draw(); });
    if (reduce) return;
    var st = items.map(function () { return { x: 0, y: 0, vx: 0, vy: 0, drag: false }; }), raf = 0;
    function apply(i) { var s = st[i], el = items[i]; el.style.setProperty('--dx', s.x.toFixed(1) + 'px'); el.style.setProperty('--dy', s.y.toFixed(1) + 'px'); el.style.setProperty('--dr', (s.x * .05).toFixed(2) + 'deg'); }
    function tick() {
      var moving = false;
      st.forEach(function (s, i) {
        if (!s.drag) { s.vx = (s.vx - s.x * .09) * .78; s.vy = (s.vy - s.y * .09) * .78; s.x += s.vx; s.y += s.vy; if (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.vx) + Math.abs(s.vy) < .05) { s.x = s.y = s.vx = s.vy = 0; } }
        if (s.x || s.y || s.drag) moving = true; apply(i);
      });
      draw(); raf = moving ? requestAnimationFrame(tick) : 0;
    }
    items.forEach(function (el, i) {
      var sx = 0, sy = 0, moved = false, id = null;
      el.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || e.pointerType === 'touch') return; id = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false; st[i].drag = true;
        el.classList.add('is-pulling'); if (!raf) raf = requestAnimationFrame(tick);
      });
      el.addEventListener('pointermove', function (e) {
        if (e.pointerId !== id) return; var dx = e.clientX - sx, dy = e.clientY - sy; if (!moved && Math.abs(dx) + Math.abs(dy) > 6) { moved = true; try { el.setPointerCapture(id); } catch (err) {} }
        var k = 1 / (1 + Math.hypot(dx, dy) / 300); st[i].x = dx * k; st[i].y = dy * k;
        st.forEach(function (o, j) { if (j !== i && !o.drag && Math.abs(j - i) === 1) { o.x += (dx * k * .22 - o.x) * .3; o.y += (dy * k * .22 - o.y) * .3; } });
      });
      function up(e) { if (e.pointerId !== id) return; st[i].drag = false; id = null; el.classList.remove('is-pulling'); if (!raf) raf = requestAnimationFrame(tick); }
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    });
  });

  /* ---------- 10. FAQ: crumpled paper unfolds, stickers frame the card, then travel into a row ---------- */
  var faq = $('[data-ct-faq]');
  if (faq && !reduce) {
    var stage = $('[data-ct-faq-stage]', faq), card = $('[data-ct-paper-target]', faq), stickers = $('[data-ct-stickers]', faq), paperHost = $('.ct-faq__paper', faq);
    var paper = GL ? GL.paper(paperHost) : null, list = [], SH = 0, SW = 0, P = 0, T = 0, clock = 0, running = false, visible = false;
    var layoutStage = function () {
      faq.style.setProperty('--ct-card-h', card.offsetHeight + 'px');
      SH = stage.offsetHeight; SW = stage.offsetWidth;
      faq.style.setProperty('--ct-stage-h', SH + 'px'); faq.style.setProperty('--ct-stage-top', Math.min(0, innerHeight - SH) + 'px');
      if (paper) paper.refresh();
    };
    var ring = function (o) {
      var n = list.length, a = (o.i / n) * Math.PI * 2 - Math.PI / 2 + .2, mob = innerWidth < 768, vh = Math.min(SH, innerHeight);
      var rx = SW * (mob ? .5 : .47), ry = vh * (mob ? .5 : .45);
      return { x: SW / 2 + Math.cos(a) * rx - o.size / 2, y: vh / 2 + Math.sin(a) * ry - o.size * o.ratio / 2, r: Math.sin(a * 3) * 12 };
    };
    var slot = function (o) {
      var k = o.i % 8, pad = innerWidth < 768 ? 6 : 70, w = (SW - pad * 2) / 8, vh = Math.min(SH, innerHeight);
      return { x: pad + w * (k + .5) - o.size * .38, y: vh - o.size * .78 * o.ratio - (innerWidth < 768 ? 16 : 26), s: .76, hide: o.i >= 8 };
    };
    var place = function () {
      if (!list.length) return;
      var appear = smooth(0, .45, P), e = smooth(0, 1, T);
      list.forEach(function (o) {
        var a = ring(o), b = slot(o), bob = Math.sin(clock * .0012 + o.ph) * 6;
        var x = a.x + (b.x - a.x) * e + o.dx, y = a.y + (b.y - a.y) * e + bob * (1 - e) + o.dy, r = a.r * (1 - e) + o.dx * .05;
        var s = (.35 + .65 * appear) * (1 + (b.s - 1) * e), op = appear * (b.hide ? 1 - e : 1);
        o.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + r.toFixed(1) + 'deg) scale(' + s.toFixed(3) + ')';
        o.el.style.opacity = op.toFixed(3); o.el.style.pointerEvents = op > .5 ? 'auto' : 'none';
      });
    };
    var kick = function () { if (!running) { running = true; requestAnimationFrame(loop); } };
    var loop = function (now) {
      clock = now;
      list.forEach(function (o) { if (!o.drag) { o.vx = (o.vx - o.dx * .08) * .8; o.vy = (o.vy - o.dy * .08) * .8; o.dx += o.vx; o.dy += o.vy; } });
      place();
      if (visible) requestAnimationFrame(loop); else running = false;
    };
    var bindDrag = function (o) {
      var sx = 0, sy = 0, id = null;
      o.el.addEventListener('pointerdown', function (e) { id = e.pointerId; sx = e.clientX - o.dx; sy = e.clientY - o.dy; o.drag = true; o.el.classList.add('is-drag'); o.el.setPointerCapture(id); kick(); });
      o.el.addEventListener('pointermove', function (e) { if (e.pointerId !== id) return; o.dx = e.clientX - sx; o.dy = e.clientY - sy; });
      var up = function (e) { if (e.pointerId !== id) return; id = null; o.drag = false; o.el.classList.remove('is-drag'); kick(); };
      o.el.addEventListener('pointerup', up); o.el.addEventListener('pointercancel', up);
    };
    layoutStage();
    window.addEventListener('resize', function () { layoutStage(); place(); });
    if ('ResizeObserver' in window) new ResizeObserver(function () { layoutStage(); place(); }).observe(card);
    if (GL) GL.atlas().then(function (atlas) {
      var pool = atlas.sprites.filter(function (s) { return s.kind !== 'web'; }), n = innerWidth < 768 ? 8 : 14;
      for (var i = 0; i < n; i++) {
        var s = pool[(i * 7 + 3) % pool.length], el = doc.createElement('div'); el.className = 'ct-sticker';
        var im = new Image(); im.alt = ''; im.src = s.canvas.toDataURL('image/png'); el.appendChild(im);
        var size = (innerWidth < 768 ? 70 : 150) * (s.kind === 'me' ? .8 : 1) * (.85 + ((i * 37) % 10) / 25);
        el.style.setProperty('--s', size + 'px'); stickers.appendChild(el);
        var o = { el: el, i: i, size: size, ratio: s.canvas.height / s.canvas.width, dx: 0, dy: 0, vx: 0, vy: 0, drag: false, ph: i * 1.7 };
        list.push(o); bindDrag(o);
      }
      place();
    });
    onVisible(faq, function (v) { visible = v; if (v) kick(); });
    var onScroll = function () {
      var r = faq.getBoundingClientRect(), vh = innerHeight;
      P = clamp((-r.top + vh * .55) / (vh * 1.05), 0, 1);
      T = clamp((-r.top - vh * .55) / (vh * .5), 0, 1);
      if (paper) paper.set(P);
      faq.style.setProperty('--ct-card-o', smooth(.8, .96, P).toFixed(3));
      faq.style.setProperty('--ct-card-y', (-T * Math.min(card.offsetHeight * .35, 240)).toFixed(1) + 'px');
      if (!running) place();
    };
    window.addEventListener('scroll', function () { requestAnimationFrame(onScroll); }, { passive: true });
    onScroll();
  }

  /* FAQ tabs (roving tabindex) */
  var ftabs = $$('[data-ct-faqtabs] [role="tab"]');
  function selectF(k, focus) {
    ftabs.forEach(function (t, i) { var on = i === k; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; doc.getElementById(t.getAttribute('aria-controls')).hidden = !on; });
    if (focus) ftabs[k].focus();
  }
  ftabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectF(i); });
    t.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ftabs.length - 1 : null;
      if (k === null) return; e.preventDefault(); selectF((k + ftabs.length) % ftabs.length, true);
    });
  });

  /* ---------- 11. footer: scanline glyph wordmark ---------- */
  var glyphs = $('[data-ct-glyphs]');
  function buildGlyphs() {
    var word = glyphs.getAttribute('data-ct-glyphs'), W = 100, H = 120, cv = doc.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d', { willReadFrequently: true }), html = '';
    glyphs.style.setProperty('--n', word.length);
    word.split('').forEach(function (ch, li) {
      x.clearRect(0, 0, W, H); x.fillStyle = '#000'; x.font = '700 116px "Space Grotesk", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(ch, W / 2, 106);
      var data = x.getImageData(0, 0, W, H).data, rects = '';
      for (var r = 0; r < 12; r++) {
        var yy = r * 10 + 3, run = -1;
        for (var xx = 0; xx <= W; xx++) {
          var a = xx < W ? data[(yy * W + xx) * 4 + 3] : 0;
          if (a > 110 && run < 0) run = xx; else if (a <= 110 && run >= 0) { rects += '<rect x="' + run + '" y="' + (r * 10) + '" width="' + (xx - run) + '" height="6" style="--d:' + (li * 50 + r * 22) + '"/>'; run = -1; }
        }
      }
      html += '<div><svg viewBox="0 0 100 120" aria-hidden="true" focusable="false">' + rects + '</svg></div>';
    });
    glyphs.innerHTML = html;
    if (!reduce) onVisible(glyphs, function (v) { if (v) glyphs.classList.add('is-in'); }, { threshold: .3 });
  }
  if (glyphs) { if (doc.fonts && doc.fonts.load) doc.fonts.load('700 100px "Space Grotesk"').then(buildGlyphs, buildGlyphs); else buildGlyphs(); }

  /* ---------- 12. reveals ---------- */
  var reveals = $$('[data-ct-reveal]');
  if (reduce || !('IntersectionObserver' in window)) reveals.forEach(function (el) { el.classList.add('is-in'); });
  else { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -6% 0px' }); reveals.forEach(function (el) { io.observe(el); }); }

  /* in-page links glide (instant with reduced motion) and focus the first field */
  $$('a[href="#send-message"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var tg = doc.getElementById('send-message'); if (!tg) return; e.preventDefault();
      tg.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      try { history.replaceState(null, '', '#send-message'); } catch (er) {}
      setTimeout(function () { var f = doc.getElementById('name'); if (f) f.focus({ preventScroll: true }); }, reduce ? 0 : 800);
    });
  });
})();
