/* Shabitha Portfolio · Home (Agentcard-style motion)
   1. Loader: "S" stroke trace + pink pixel dissolve. Once per session, ~0.7s, skippable, never blocks content.
   2. Dimensional depth stream: her confirmed tools (real logos), UI/UX objects and real project screens
      fly toward the viewer from a vanishing point that follows the pointer.
   3. Scroll: hero scales/dims while pinned; edge rails fade in; nav becomes a bottom dock.
   Decorative only. Reduced motion → one static frame, no loader, no dock animation. */
(function () {
  var doc = document, root = doc.documentElement, body = doc.body;
  var hero = doc.querySelector('.pf-ac');
  if (!hero) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function theme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  /* ---------- 1. Loader (never blocks content) ----------
     - The page is fully rendered underneath and readable by assistive tech from the start.
     - ~0.7s total; any click, key, wheel or touch dismisses it instantly.
     - Once per session, skipped under reduced motion; CSS also auto-hides it if JS stalls. */
  (function loader() {
    var seen = false;
    try { seen = sessionStorage.getItem('pf-loader') === '1'; sessionStorage.setItem('pf-loader', '1'); } catch (e) { seen = true; }
    if (seen || reduce) return;
    var el = doc.createElement('div');
    el.className = 'pf-loader'; el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-pf-ignore', '');
    el.innerHTML = '<canvas></canvas><svg viewBox="0 0 92 92"><defs><linearGradient id="pf-loader-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D96C96"/><stop offset="1" stop-color="#F4B8CC"/></linearGradient></defs>' +
      '<rect class="pf-loader__box" x="1" y="1" width="90" height="90" rx="22"/>' +
      '<path class="pf-loader__s" d="M60 30c-3-5-9-7-15-7-8 0-14 4-14 11 0 14 30 8 30 23 0 7-7 12-16 12-7 0-13-3-16-8"/></svg>';
    body.appendChild(el);
    root.style.setProperty('--pf-ac-delay', '.4s');
    var done = false, timer;
    var EVTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    function cleanup() { EVTS.forEach(function (n) { window.removeEventListener(n, skip, { capture: true }); }); el.remove(); }
    function skip() { if (done) cleanup(); else dissolve(true); }
    EVTS.forEach(function (n) { window.addEventListener(n, skip, { passive: true, capture: true }); });
    function dissolve(fast) {
      if (done) return; done = true; clearTimeout(timer);
      el.classList.add('is-out');
      if (fast) { cleanup(); return; }
      var c = el.querySelector('canvas'), ctx = c.getContext('2d');
      var w = c.width = innerWidth, h = c.height = innerHeight, size = Math.max(18, Math.round(Math.min(w, h) / 24));
      var cols = Math.ceil(w / size), rows = Math.ceil(h / size), cells = [], cx = w / 2, cy = h / 2, maxd = Math.hypot(cx, cy);
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++)
        cells.push({ x: x * size, y: y * size, t: Math.hypot(x * size - cx, y * size - cy) / maxd * .5 + Math.random() * .3 });
      el.style.background = 'transparent';
      var bg = getComputedStyle(root).getPropertyValue('--pf-bg').trim() || '#170F15', t0 = performance.now(), dur = 380;
      (function frame(now) {
        var p = (now - t0) / dur; ctx.clearRect(0, 0, w, h);
        for (var i = 0; i < cells.length; i++) {
          var k = cells[i], q = p * 1.3 - k.t;
          if (q >= 1) continue;
          if (q > 0 && q < .45) { ctx.fillStyle = q < .2 ? '#D96C96' : '#D96C96'; ctx.globalAlpha = 1 - q * 1.6; } else { ctx.fillStyle = bg; ctx.globalAlpha = 1; }
          ctx.fillRect(k.x, k.y, size + 1, size + 1);
        }
        ctx.globalAlpha = 1;
        if (p < 1.3 && el.isConnected) requestAnimationFrame(frame); else cleanup();
      })(t0);
    }
    timer = setTimeout(function () { dissolve(false); }, 420);
  })();

  /* ---------- 2. Dimensional depth stream ----------
     Each object is a thick 3D slab: an extruded edge, a lit face, a moving specular sheen,
     depth-of-field blur at the far/near planes, atmospheric fade, a spiral flight path,
     per-object tumble, near-object parallax and a pink bloom as objects pass the camera. */
  var canvas = hero.querySelector('.pf-ac__canvas');
  var TOOLS = [['figma', 'Figma'], ['photoshop', 'Photoshop'], ['illustrator', 'Illustrator'], ['adobe-xd', 'Adobe XD'], ['canva', 'Canva'],
    ['html5', 'HTML'], ['css', 'CSS'], ['javascript', 'JavaScript'], ['react', 'React'], ['python', 'Python'], ['java', 'Java'],
    ['springboot', 'Spring Boot'], ['mysql', 'MySQL'], ['github', 'GitHub']];
  var ICONS = ['cursor', 'pen', 'wire', 'link', 'layers', 'comp', 'swatch'];
  var SHOTS = ['../images/projects/findora-m-welcome.webp', '../images/projects/findora-m-ai-match.webp', '../images/projects/findora-a02-overview.webp',
    '../images/projects/findora-a07-duplicate.webp', '../images/behance/ai-healthcare-dashboard.webp', '../images/behance/dark-light-ui-concept.webp',
    '../images/behance/restaurant-website.webp', '../images/behance/ui-profile-card.webp', '../images/behance/chat-window-component.webp'];
  var LABEL = { cursor: 'Interaction', pen: 'Vector', wire: 'Wireframe', link: 'Prototype', layers: 'Layers', comp: 'Components', swatch: 'Colour' };

  function palette() {
    return theme() === 'light'
      ? { face: '#FFFFFF', face2: '#FCE5ED', edge: '#F0DCE4', side: '#F4B8CC', rim: 'rgba(168,61,104,.28)', g1: '#A83D68', g2: '#D96C96', label: '#78636D', icon: '#A83D68', gloss: 'rgba(255,255,255,.9)', bloom: '168,61,104', fog: 1 }
      : { face: '#30202A', face2: '#261923', edge: '#45303C', side: '#392331', rim: 'rgba(240,140,176,.34)', g1: '#D96C96', g2: '#F08CB0', label: '#C2AAB5', icon: '#F08CB0', gloss: 'rgba(244,184,204,.5)', bloom: '217,108,150', fog: 0 };
  }
  function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  var S = 2;   // sprite supersampling
  function mk(w, h, fn, blur) {
    var c = doc.createElement('canvas'), pad = blur ? blur * 3 : 0; c.width = (w + pad * 2) * S; c.height = (h + pad * 2) * S;
    var x = c.getContext('2d'); x.scale(S, S); x.translate(pad, pad);
    if (blur && 'filter' in x) { var t = mk(w, h, fn); x.filter = 'blur(' + blur + 'px)'; x.drawImage(t, 0, 0, w, h); }
    else fn(x, w, h);
    c.pad = pad; c.w = w; c.h = h; return c;
  }
  // monochrome logo tinted with the pink gradient
  var logoImgs = {};
  TOOLS.forEach(function (t) { var i = new Image(); i.src = '../images/tools/' + t[0] + '.svg'; logoImgs[t[0]] = i; });
  function tintedLogo(img, size, P) {
    var c = doc.createElement('canvas'); c.width = c.height = size * S; var x = c.getContext('2d');
    if (img.complete && img.naturalWidth) {
      var r = img.naturalWidth / img.naturalHeight, w = r >= 1 ? size : size * r, h = r >= 1 ? size / r : size;
      x.drawImage(img, (size - w) / 2 * S, (size - h) / 2 * S, w * S, h * S);
      x.globalCompositeOperation = 'source-in';
      var g = x.createLinearGradient(0, 0, size * S, size * S); g.addColorStop(0, P.g1); g.addColorStop(1, P.g2); x.fillStyle = g; x.fillRect(0, 0, size * S, size * S);
    }
    return c;
  }
  function face(x, w, h, P, r) {
    var g = x.createLinearGradient(0, 0, w * .4, h); g.addColorStop(0, P.face); g.addColorStop(1, P.face2);
    rr(x, 0, 0, w, h, r); x.fillStyle = g; x.fill(); x.lineWidth = 1; x.strokeStyle = P.rim; x.stroke();
  }
  function toolFace(t, P) {
    return function (x, w, h) {
      face(x, w, h, P, 18);
      x.drawImage(tintedLogo(logoImgs[t[0]], 34, P), w / 2 - 17, 16, 34, 34);
      x.fillStyle = P.label; x.font = '600 9.5px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(t[1], w / 2, h - 14);
    };
  }
  function iconFace(kind, P) {
    return function (x, w, h) {
      face(x, w, h, P, 18);
      x.save(); x.translate(w / 2, 33); x.strokeStyle = P.icon; x.fillStyle = P.icon; x.lineWidth = 2.2; x.lineCap = x.lineJoin = 'round'; x.beginPath();
      if (kind === 'cursor') { x.moveTo(-9, -13); x.lineTo(10, 3); x.lineTo(1, 4); x.lineTo(6, 14); x.lineTo(1, 16); x.lineTo(-3, 6); x.lineTo(-9, 11); x.closePath(); x.fill(); }
      else if (kind === 'pen') { x.moveTo(0, -14); x.lineTo(10, 4); x.lineTo(0, 13); x.lineTo(-10, 4); x.closePath(); x.moveTo(0, -14); x.lineTo(0, 2); x.stroke(); x.beginPath(); x.arc(0, 4, 2.6, 0, 7); x.fill(); }
      else if (kind === 'wire') { x.rect(-14, -13, 28, 26); x.moveTo(-14, -5); x.lineTo(14, -5); x.moveTo(-9, 1); x.lineTo(3, 1); x.moveTo(-9, 7); x.lineTo(8, 7); x.stroke(); }
      else if (kind === 'link') { x.arc(-6, 0, 7, .6, 5.7); x.moveTo(6 + 7 * Math.cos(3.75), 7 * Math.sin(3.75)); x.arc(6, 0, 7, 3.75, 8.85); x.moveTo(-4, 0); x.lineTo(4, 0); x.stroke(); }
      else if (kind === 'layers') { [-8, 0, 8].forEach(function (o, i) { x.beginPath(); x.moveTo(-13, o - 2); x.lineTo(0, o - 8); x.lineTo(13, o - 2); x.lineTo(0, o + 4); x.closePath(); x.globalAlpha = 1 - i * .28; i === 0 ? x.fill() : x.stroke(); }); x.globalAlpha = 1; }
      else if (kind === 'comp') { [[0, -9], [9, 0], [0, 9], [-9, 0]].forEach(function (p, i) { x.beginPath(); x.moveTo(p[0], p[1] - 5); x.lineTo(p[0] + 5, p[1]); x.lineTo(p[0], p[1] + 5); x.lineTo(p[0] - 5, p[1]); x.closePath(); i % 2 ? x.stroke() : x.fill(); }); }
      else if (kind === 'swatch') { ['#D96C96', '#D96C96', '#F4B8CC', P.label].forEach(function (c, i) { x.beginPath(); x.fillStyle = c; x.arc(-12 + i * 8, 0, 6.5, 0, 7); x.fill(); }); }
      x.restore(); x.fillStyle = P.label; x.font = '600 9.5px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(LABEL[kind], w / 2, h - 14);
    };
  }
  var imgs = SHOTS.map(function (src) { var i = new Image(); i.decoding = 'async'; i.src = src; return i; });
  function shotFace(img, P) {   // the screenshot itself is drawn untouched; only the frame around it is themed
    return function (x, w, h) {
      face(x, w, h, P, 12);
      ['#D96C96', '#F4B8CC', P.rim].forEach(function (c, i) { x.beginPath(); x.fillStyle = c; x.arc(10 + i * 8, 9, 2.4, 0, 7); x.fill(); });
      x.save(); rr(x, 5, 17, w - 10, h - 22, 7); x.clip();
      var iw = w - 10, ih = h - 22, s = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
      x.drawImage(img, 5 + (iw - img.naturalWidth * s) / 2, 17, img.naturalWidth * s, img.naturalHeight * s); x.restore();
    };
  }
  function slab(w, h, r, faceFn, P) {   // face + blurred face + silhouette for the extruded edge + gloss
    return {
      w: w, h: h,
      face: mk(w, h, faceFn), soft: mk(w, h, faceFn, 1.6), blur: mk(w, h, faceFn, 3.5),
      side: mk(w, h, function (x) { rr(x, 0, 0, w, h, r); x.fillStyle = P.side; x.fill(); x.lineWidth = 1; x.strokeStyle = P.edge; x.stroke(); }),
      gloss: mk(w, h, function (x) { rr(x, 0, 0, w, h, r); x.clip(); var g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.45, P.gloss); g.addColorStop(.6, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); })
    };
  }
  var sprites = [], bloom = null;
  function buildSprites() {
    var P = palette(); sprites = [];
    TOOLS.forEach(function (t) { sprites.push(slab(80, 84, 18, toolFace(t, P), P)); });
    ICONS.forEach(function (k) { sprites.push(slab(80, 84, 18, iconFace(k, P), P)); });
    imgs.forEach(function (im) {
      if (!(im.complete && im.naturalWidth)) return;
      var ratio = im.naturalHeight / im.naturalWidth, w = ratio > 1.3 ? 66 : 124, h = Math.min(150, Math.round((w - 10) * ratio)) + 22;
      sprites.push(slab(w, h, 12, shotFace(im, P), P));
    });
    bloom = mk(120, 120, function (x) { var g = x.createRadialGradient(60, 60, 0, 60, 60, 60); g.addColorStop(0, 'rgba(' + P.bloom + ',.55)'); g.addColorStop(1, 'rgba(' + P.bloom + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 120, 120); });
  }

  var ctx = canvas.getContext('2d'), W = 0, H = 0, DPR = 1, parts = [], running = false, visible = true, raf = 0, clock = 0;
  var vp = { x: 0, y: 0, tx: 0, ty: 0 }, warp = 0;
  var copyEl = hero.querySelector('.pf-ac__copy'), guard = { l: 0, r: 0, t: 0, b: 0 };
  function measureGuard() {   // keep the stream quiet behind the text so it always reads
    var c = canvas.getBoundingClientRect(), r = copyEl.getBoundingClientRect();
    guard = { l: r.left - c.left - 16, r: r.right - c.left + 16, t: r.top - c.top - 16, b: r.bottom - c.top + 16 };
  }
  function count() { return W < 640 ? 20 : W < 1100 ? 36 : 62; }
  function spawn(p, fresh) {
    var a = Math.random() * Math.PI * 2, r = .3 + Math.pow(Math.random(), .7) * 1.15;
    p.a = a; p.r = r;
    p.z = fresh ? .08 + Math.random() * .92 : 1;
    p.s = (Math.random() * sprites.length) | 0;
    p.size = .7 + Math.random() * .65;                        // scale variation
    p.v = .00016 + Math.random() * .00018;                     // depth speed (per ms)
    p.twist = (Math.random() < .5 ? -1 : 1) * (.25 + Math.random() * .45);   // spiral around the axis
    p.rx = Math.random() * 6; p.ry = Math.random() * 6; p.rz = (Math.random() - .5) * .8;
    p.wx = .0005 + Math.random() * .0009; p.wy = .0006 + Math.random() * .001; p.wz = (Math.random() - .5) * .0005;
    p.tx = .35 + Math.random() * .55; p.ty = .45 + Math.random() * .6;   // tumble amplitude (radians)
  }
  function resize() {
    var r = canvas.getBoundingClientRect(); DPR = Math.min(1.5, window.devicePixelRatio || 1);
    W = r.width; H = r.height; canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    measureGuard(); var n = count(); while (parts.length < n) { var p = {}; spawn(p, true); parts.push(p); } parts.length = n;
  }
  function draw(dt) {
    clock += dt;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
    vp.x += (vp.tx - vp.x) * .045; vp.y += (vp.ty - vp.y) * .045; warp *= .94;
    var cx = W * (W >= 1200 ? .6 : .5) - vp.x * W * .06, cy = H * .48 - vp.y * H * .06, F = Math.min(W, H) * .55, fogLight = palette().fog;
    parts.sort(function (a, b) { return b.z - a.z; });
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], sp = sprites[p.s];
      if (!sp) continue;
      // accelerate as the object nears the camera, plus scroll "warp"
      p.z -= p.v * dt * (1 + (1 - p.z) * 1.6) * (1 + warp);
      if (p.z <= .05) { spawn(p, false); continue; }
      var k = 1 / p.z, ang = p.a + p.twist * (1 - p.z) * 1.6;
      var sx = cx + Math.cos(ang) * p.r * F * k * .55 + vp.x * k * 10;   // near objects parallax more
      var sy = cy + Math.sin(ang) * p.r * F * k * .4 + vp.y * k * 8;
      var sc = Math.min(2.6, .3 * k) * p.size, w = sp.w * sc, h = sp.h * sc;
      if (sx < -w * 1.5 || sx > W + w * 1.5 || sy < -h * 1.5 || sy > H + h * 1.5) { if (p.z < .5) spawn(p, false); continue; }
      // tumble (3D rotation) — gets livelier as it approaches
      var t = clock, rx = Math.sin(t * p.wx + p.rx) * p.tx, ry = Math.sin(t * p.wy + p.ry) * p.ty, rz = p.rz + t * p.wz;
      var cX = Math.cos(rx), cY = Math.cos(ry), cR = Math.cos(rz), sR = Math.sin(rz);
      // affine approximation of the rotated plane + a little perspective shear
      var shear = Math.sin(rx) * Math.sin(ry) * .45;
      var A = cR * cY, B = sR * cY, C = -sR * cX + A * shear, D = cR * cX + B * shear;
      // fade in from the far fog, fade out right before passing the camera
      var alpha = Math.min(1, (1 - p.z) * 4) * Math.min(1, (p.z - .05) * 7);
      if (sx + w / 2 > guard.l && sx - w / 2 < guard.r && sy + h / 2 > guard.t && sy - h / 2 < guard.b) alpha *= (W < 900 ? .16 : .03);
      if (alpha < .02) continue;
      // bloom as objects come close
      if (k > 2.2) { ctx.globalAlpha = Math.min(.5, (k - 2.2) * .12) * alpha; var bs = Math.max(w, h) * 1.6; ctx.drawImage(bloom, sx - bs / 2, sy - bs / 2, bs, bs); }
      ctx.save(); ctx.translate(sx, sy); ctx.transform(A * sc, B * sc, C * sc, D * sc, 0, 0);
      // extruded thickness: stack the edge silhouette along the slab normal
      var depth = 9 * Math.min(1.6, p.size), nx = Math.sin(ry) * depth, ny = -Math.sin(rx) * depth, steps = 6;
      var ox = -sp.w / 2, oy = -sp.h / 2;
      ctx.globalAlpha = alpha * .95;
      for (var s = steps; s >= 1; s--) ctx.drawImage(sp.side, ox - nx * s / steps, oy - ny * s / steps, sp.w, sp.h);
      // face: depth-of-field picks the sharp or blurred copy
      var img = p.z > .86 ? sp.blur : (p.z > .7 || k > 8 ? sp.soft : sp.face), pad = img.pad;
      ctx.globalAlpha = alpha * (fogLight ? 1 : (.72 + (1 - p.z) * .28));
      ctx.drawImage(img, ox - pad, oy - pad, sp.w + pad * 2, sp.h + pad * 2);
      // moving specular sheen follows the tilt
      var sheen = Math.max(0, Math.sin(ry) * .8 - Math.sin(rx) * .6);
      if (sheen > .05) { ctx.globalAlpha = alpha * sheen * .55; ctx.drawImage(sp.gloss, ox, oy, sp.w, sp.h); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  var last = 0, fc = 0;
  function loop(t) { if (++fc % 30 === 0) measureGuard(); var dt = Math.min(48, t - (last || t)); last = t; draw(dt); raf = requestAnimationFrame(loop); }
  function start() { if (running || reduce || !visible || doc.hidden) return; running = true; last = 0; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function staticFrame() { measureGuard(); clock = 4000; draw(0); }

  function rebuild() { buildSprites(); if (reduce || !running) staticFrame(); }
  buildSprites(); resize();
  if (reduce) { parts.forEach(function (p) { p.z = .2 + Math.random() * .75; }); staticFrame(); } else start();
  var pending = imgs.length + TOOLS.length;
  imgs.concat(TOOLS.map(function (t) { return logoImgs[t[0]]; })).forEach(function (im) {
    var done = function () { if (--pending === 0) rebuild(); };
    im.complete ? done() : (im.onload = im.onerror = done);
  });

  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible ? start() : stop(); }).observe(hero);
  doc.addEventListener('visibilitychange', function () { doc.hidden ? stop() : start(); });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { resize(); if (reduce) staticFrame(); }, 120); });
  if (fine && !reduce) hero.addEventListener('pointermove', function (e) {
    var r = hero.getBoundingClientRect(); vp.tx = ((e.clientX - r.left) / r.width - .5) * 2; vp.ty = ((e.clientY - r.top) / r.height - .5) * 2;
  });
  var lastY = window.scrollY;
  if (!reduce) window.addEventListener('scroll', function () { var d = Math.abs(window.scrollY - lastY); lastY = window.scrollY; warp = Math.min(2.5, warp + d * .01); }, { passive: true });
  new MutationObserver(rebuild).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------- 3. Scroll: pinned hero, rails, dock ---------- */
  var rails = doc.querySelector('.pf-rails'), ticking = false;
  function onScroll() {
    ticking = false;
    var h = hero.offsetHeight || 1, y = window.scrollY, p = Math.max(0, Math.min(1, y / h));
    if (!reduce) hero.style.setProperty('--pf-ac-p', p.toFixed(3));
    var past = y > h * .65;
    body.classList.toggle('pf-docked', past);
    if (rails) {
      var foot = doc.querySelector('footer'), nearEnd = foot && foot.getBoundingClientRect().top < innerHeight * .9;
      rails.classList.toggle('is-on', past && !nearEnd);
      if (!reduce) rails.style.setProperty('--pf-rail-y', (Math.sin(y / 600) * 18).toFixed(1) + 'px');
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
})();
