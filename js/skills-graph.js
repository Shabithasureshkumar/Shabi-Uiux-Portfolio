/* Shabitha Portfolio · Skills (Teamwork Graph–style)
   1. Hero graph: her confirmed tools (logo tiles), skill categories (label pills), a few skills (chips)
      and her portrait, linked by dotted lines along real relationships (tool → category, category → her).
      Nodes drift in depth, pulses travel along links, hovering a node lights its links and neighbours.
      While the hero is pinned, scrolling blurs and scatters the graph into depth.
   2. Circuit board: right-angle wires from each core tool to the hub; the category being read on the right
      (or picked with a filter) lights its tools and wires.
   Reduced motion: graph is laid out once and stays still; hover and the board highlight still work. */
(function () {
  var doc = document, root = doc.documentElement;
  if (!doc.querySelector('[data-pf-page="skills"]')) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktop = window.matchMedia('(min-width: 1100px) and (min-height: 760px)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var SVGNS = 'http://www.w3.org/2000/svg';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }

  /* ---------- graph data: only skills that appear on this page ---------- */
  var CATS = [
    ['uiux', 'UI/UX Design'], ['tools', 'Design Tools'], ['frontend', 'Frontend'], ['backend', 'Backend & Database'],
    ['aiml', 'AI / ML'], ['collab', 'Collaboration'], ['pro', 'Professional']
  ];
  // every confirmed tool, framework and language — official name + full-colour logo (images/tools/color)
  var TOOLS = [
    ['figma', 'Figma', 'tools'], ['photoshop', 'Adobe Photoshop', 'tools'], ['illustrator', 'Adobe Illustrator', 'tools'], ['adobe-xd', 'Adobe XD', 'tools'],
    ['canva', 'Canva', 'tools'], ['sketch', 'Sketch', 'tools'],
    ['html5', 'HTML5', 'frontend'], ['css3', 'CSS3', 'frontend'], ['javascript', 'JavaScript', 'frontend'], ['react', 'React.js', 'frontend'],
    ['python', 'Python', 'backend'], ['java', 'Java', 'backend'], ['springboot', 'Spring Boot', 'backend'], ['mysql', 'MySQL', 'backend'], ['djangorest', 'Django REST Framework', 'backend'],
    ['tensorflow', 'TensorFlow', 'aiml'], ['keras', 'Keras', 'aiml'], ['scikitlearn', 'Scikit-learn', 'aiml'], ['opencv', 'OpenCV', 'aiml'],
    ['librosa', 'Librosa', 'aiml'], ['pandas', 'Pandas', 'aiml'], ['numpy', 'NumPy', 'aiml'], ['streamlit', 'Streamlit', 'aiml'],
    ['github', 'GitHub', 'collab'], ['jira', 'Jira', 'collab']
  ];
  var WIDE = { djangorest: 1, scikitlearn: 1 };
  // Librosa has no official logo available: a generic audio-waveform symbol is shown, with the full name as its label
  var ICON = { librosa: 'librosa-waveform' };
  var CHIPS = [
    ['User research', 'uiux'], ['Wireframing', 'uiux'], ['Prototyping', 'uiux'], ['Design systems', 'uiux'],
    ['Agile methodology', 'collab'], ['Problem solving', 'pro'], ['Communication', 'pro'], ['Team leadership', 'pro']
  ];
  var EXTRA = [['uiux', 'tools'], ['uiux', 'frontend'], ['frontend', 'backend'], ['backend', 'aiml'], ['react', 'javascript'], ['springboot', 'java'],
    ['keras', 'tensorflow'], ['tensorflow', 'python'], ['djangorest', 'python']];
  function logoHTML(t) { return '<span class="pf-tg-plate' + (WIDE[t[0]] ? ' is-wide' : '') + '"><img src="../images/tools/color/' + (ICON[t[0]] || t[0]) + '.svg" alt="" width="40" height="40" decoding="async" draggable="false"></span><b>' + t[1] + '</b>'; }

  var hero = doc.querySelector('[data-tg-hero]');
  var scene = hero && hero.querySelector('.pf-tg-hero__scene');
  var svg = hero && hero.querySelector('.pf-tg-edges');
  var layer = hero && hero.querySelector('.pf-tg-nodes');
  var copy = hero && hero.querySelector('.pf-tg-hero__copy');
  var tip = hero && hero.querySelector('.pf-tg-tip');
  var nodes = [], edges = [], byId = {}, pulses = [];
  var W = 0, H = 0, mx = 0, my = 0, tmx = 0, tmy = 0, P = 0, running = false, raf = 0, clock = 0;
  var catName = {}; CATS.forEach(function (c) { catName[c[0]] = c[1]; });

  function rand(seed) { var x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); }

  function build() {
    if (!layer) return;
    var graph = desktop.matches;   // full free-form network only where all of it fits; otherwise the cluster layout
    hero.classList.toggle('is-clusters', !graph);
    layer.innerHTML = ''; svg.innerHTML = ''; nodes = []; edges = []; byId = {}; pulses = []; hot = null;
    if (!graph) { buildClusters(); return; }
    var chips = innerWidth * innerHeight >= 1900000 ? CHIPS : [];
    function add(n) { n.el = doc.createElement('div'); n.el.className = 'pf-tg-node pf-tg-node--' + n.type; layer.appendChild(n.el); nodes.push(n); byId[n.id] = n; return n; }
    add({ id: 'me', type: 'me', label: 'Shabitha', sub: 'UI/UX Designer' }).el.innerHTML = '<img src="../images/character/avatar.webp" alt="" width="56" height="56" decoding="async">';
    CATS.forEach(function (c) { add({ id: c[0], type: 'cat', label: c[1], sub: 'Skill category' }).el.textContent = c[1]; });
    TOOLS.forEach(function (t) { var n = add({ id: t[0], type: 'tool', label: t[1], sub: catName[t[2]], cat: t[2] }); n.el.innerHTML = logoHTML(t); });
    chips.forEach(function (c, i) { var n = add({ id: 'chip' + i, type: 'chip', label: c[0], sub: catName[c[1]], cat: c[1] }); n.el.textContent = c[0]; });
    function link(a, b) { if (byId[a] && byId[b]) { var l = doc.createElementNS(SVGNS, 'line'); svg.appendChild(l); edges.push({ a: byId[a], b: byId[b], el: l }); } }
    CATS.forEach(function (c) { link('me', c[0]); });
    nodes.forEach(function (n) { if (n.cat) link(n.id, n.cat); });
    EXTRA.forEach(function (e) { link(e[0], e[1]); });
    for (var k = 0; k < 8; k++) { var c = doc.createElementNS(SVGNS, 'circle'); c.setAttribute('r', '2.6'); svg.appendChild(c); pulses.push({ el: c, e: null, t: Math.random() }); }
    layout();
    if (fine) bindHover();
  }

  /* small screens: the same network, reorganised — her portrait, a spine, each category with every one of its tools and skills */
  var clusters = null, cio = null;
  /* phones/tablets: a small free-form network of her logos around the headline, as on the reference's phone layout */
  var mobnet = null;
  function buildMobnet() {
    if (mobnet || !copy) return;
    var pick = ['figma', 'react', 'python', 'github', 'photoshop', 'javascript', 'tensorflow', 'illustrator', 'html5', 'jira'];
    var pos = [[8, 8], [34, 3], [62, 9], [88, 5], [76, 17], [14, 90], [40, 96], [66, 89], [90, 95], [22, 18]];
    var pts = pick.map(function (id, i) { return { id: id, x: pos[i][0], y: pos[i][1] }; });
    mobnet = doc.createElement('div'); mobnet.className = 'pf-tg-mobnet'; mobnet.setAttribute('aria-hidden', 'true'); mobnet.setAttribute('data-pf-ignore', '');
    var lines = '';
    [[0, 9], [9, 1], [1, 2], [2, 4], [4, 3], [5, 6], [6, 7], [7, 8]].forEach(function (e) { var a = pts[e[0]], b = pts[e[1]]; lines += '<line x1="' + a.x + '%" y1="' + a.y + '%" x2="' + b.x + '%" y2="' + b.y + '%"/>'; });
    mobnet.innerHTML = '<svg class="pf-tg-mobnet__lines">' + lines + '</svg>' + pts.map(function (q, i) { return '<span class="pf-tg-mobnet__n" style="left:' + q.x + '%;top:' + q.y + '%;--d:' + (i * .35) + 's"><img src="../images/tools/color/' + q.id + '.svg" alt="" width="24" height="24" decoding="async"></span>'; }).join('');
    copy.insertBefore(mobnet, copy.firstChild);
  }
  function buildClusters() {
    buildMobnet();
    if (clusters) return;
    clusters = doc.createElement('div'); clusters.className = 'pf-tg-clusters'; clusters.setAttribute('aria-hidden', 'true'); clusters.setAttribute('data-pf-ignore', '');
    var h = '<div class="pf-tg-cl__me"><img src="../images/character/avatar.webp" alt="" width="52" height="52" decoding="async"><span>Shabitha</span></div>';
    CATS.forEach(function (c) {
      var ts = TOOLS.filter(function (t) { return t[2] === c[0]; }), cs = CHIPS.filter(function (x) { return x[1] === c[0]; });
      h += '<div class="pf-tg-cl"><div class="pf-tg-cl__cat">' + c[1] + '</div>';
      if (ts.length) h += '<div class="pf-tg-cl__tools">' + ts.map(function (t) { return '<div class="pf-tg-cl__tool' + (WIDE[t[0]] ? ' is-wide' : '') + '">' + logoHTML(t) + '</div>'; }).join('') + '</div>';
      if (cs.length) h += '<div class="pf-tg-cl__chips">' + cs.map(function (x) { return '<span>' + x[0] + '</span>'; }).join('') + '</div>';
      h += '</div>';
    });
    clusters.innerHTML = h; scene.appendChild(clusters);
    var groups = [].slice.call(clusters.querySelectorAll('.pf-tg-cl'));
    if (reduce || !('IntersectionObserver' in window)) { groups.forEach(function (g) { g.classList.add('is-on'); }); return; }
    cio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-on'); cio.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
    groups.forEach(function (g) { cio.observe(g); });
  }

  /* place categories on an ellipse around the headline, their tools/skills around them, then relax */
  function layout() {
    var r = scene.getBoundingClientRect(); W = r.width; H = r.height;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var c = [].reduce.call(copy.children, function (u, el) {   // the glyphs themselves, not the padded/full-width boxes
      var rg = doc.createRange(); rg.selectNodeContents(el); var q = rg.getBoundingClientRect(); if (!q.width) q = el.getBoundingClientRect(); if (!q.width) return u;
      return u ? { left: Math.min(u.left, q.left), right: Math.max(u.right, q.right), top: Math.min(u.top, q.top), bottom: Math.max(u.bottom, q.bottom) } : q;
    }, null) || copy.getBoundingClientRect();
    var pad = 26;   // room for drift + hover growth
    var ex = { l: c.left - r.left - pad, r: c.right - r.left + pad, t: c.top - r.top - pad, b: c.bottom - r.top + pad };
    var top = 86, bot = 82, cx = W / 2, cy = top + (H - top - bot) * .5, RX = W * .44, RY = (H - top - bot) * .46;   // bot: the page header pushes the scene down at first load
    // each category gets an arc of the ellipse sized by how many tools/skills it holds; it sits on the inner ring, its members fan out on the outer rings
    function se(v) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), .65); }
    var members = {}, tot = 0;
    CATS.forEach(function (c) { members[c[0]] = nodes.filter(function (n) { return n.cat === c[0]; }); tot += Math.max(1.6, members[c[0]].length); });
    var acc = -Math.PI / 2 - .25;
    CATS.forEach(function (c) {
      var span = Math.max(1.6, members[c[0]].length) / tot * Math.PI * 2, mid = acc + span / 2, n = byId[c[0]];
      n.a = mid; n.x = cx + Math.cos(mid) * RX * .7; n.y = cy + Math.sin(mid) * RY * .7;
      members[c[0]].forEach(function (m, k, arr) {
        var t = acc + span * (k + .5) / arr.length, rr = k % 2 ? 1.12 : .94;
        m.x = cx + se(Math.cos(t)) * RX * rr; m.y = cy + se(Math.sin(t)) * RY * rr;   // squarish ring: uses the corners
      });
      acc += span;
    });
    var me = byId.me; me.x = W * .5; me.y = H - bot - 40;
    nodes.forEach(function (n, i) {
      var lb = n.el.querySelector('b'), lw = lb ? lb.offsetWidth : 0, lh = lb ? lb.offsetHeight + 6 : 0;
      n.z = n.type === 'tool' ? .94 + rand(i + 3) * .12 : n.type === 'chip' ? .85 + rand(i + 3) * .2 : .98 + rand(i + 3) * .1;
      var k = Math.max(1, n.z);   // boxes as drawn (depth scale), the name sits under the tile
      n.hw = (Math.max(n.el.offsetWidth || 50, lw) / 2 + 4) * k; n.hh = ((n.el.offsetHeight || 30) / 2 + lh + 2) * k; n.ph = rand(i + 11) * 6.28; n.f = .00035 + rand(i + 13) * .00045; n.amp = 3 + rand(i + 17) * 2.5;
    });
    for (var round = 0; round < 3; round++) {
    // relax: keep nodes apart, out of the headline, inside the frame
    for (var it = 0; it < 160; it++) {
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j], dx = b.x - a.x, dy = b.y - a.y, gap = 12;
          var ox = a.hw + b.hw + gap - Math.abs(dx), oy = a.hh + b.hh + gap - Math.abs(dy);   // box overlap
          if (ox > 0 && oy > 0) {
            if (ox < oy) { var px = ox / 2 * (dx < 0 ? -1 : 1); a.x -= px; b.x += px; }
            else { var py = oy / 2 * (dy < 0 ? -1 : 1); a.y -= py; b.y += py; }
          }
        }
        var L = ex.l - a.hw, R = ex.r + a.hw, T = ex.t - a.hh, Bm = ex.b + a.hh;   // node box must clear the text
        if (a.x > L && a.x < R && a.y > T && a.y < Bm) {
          var dl = a.x - L, dr = R - a.x, dt = a.y - T, db = Bm - a.y, m = Math.min(dl, dr, dt, db);
          if (m === dt) a.y = T; else if (m === db) a.y = Bm; else if (m === dl) a.x = L; else a.x = R;
        }
        a.x = clamp(a.x, a.hw + 8, W - a.hw - 8); a.y = clamp(a.y, top + a.hh, H - a.hh - bot);
      }
    }
    // final pass: nothing may sit on the text, even if that costs a small overlap with a neighbour
    nodes.forEach(function (a) {
      var L = ex.l - a.hw, R = ex.r + a.hw, T = ex.t - a.hh, Bm = ex.b + a.hh;
      if (a.x > L && a.x < R && a.y > T && a.y < Bm) {
        var up = a.y - T, down = Bm - a.y, side = Math.min(a.x - L, R - a.x);
        var sx = (a.x - L < R - a.x) ? L : R, sideFits = sx >= a.hw + 8 && sx <= W - a.hw - 8;
        if (sideFits && side < Math.min(up, down)) a.x = sx;
        else a.y = (up < down && T > top + a.hh) || Bm > H - a.hh - bot ? T : Bm;
      }
    });
    }
    // last word: separate any pair still touching, moving whichever node can move without landing on the text or leaving the frame
    function bad(n, x, y) { return x < n.hw + 8 || x > W - n.hw - 8 || y < top + n.hh || y > H - n.hh - bot || (x > ex.l - n.hw && x < ex.r + n.hw && y > ex.t - n.hh && y < ex.b + n.hh); }
    for (var pass = 0; pass < 200; pass++) {
      var moved = false;
      for (var i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++) {
        var a = nodes[i], b = nodes[j], dx = b.x - a.x, dy = b.y - a.y, g = 12;
        var ox = a.hw + b.hw + g - Math.abs(dx), oy = a.hh + b.hh + g - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        var sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
        var fx = a.hw + b.hw + g, fy = a.hh + b.hh + g;
        var opts = [[b, b.x + sx * ox, b.y], [b, b.x, b.y + sy * oy], [a, a.x - sx * ox, a.y], [a, a.x, a.y - sy * oy],
          [b, a.x - sx * fx, b.y], [b, b.x, a.y - sy * fy], [a, b.x + sx * fx, a.y], [a, a.x, b.y + sy * fy]];   // or hop to the other side
        var best = null, bs = Infinity;
        opts.forEach(function (q) {
          if (bad(q[0], q[1], q[2])) return;
          var hits = nodes.reduce(function (h, m) { return m === q[0] || m === a || m === b ? h : h + (q[0].hw + m.hw + 4 - Math.abs(q[1] - m.x) > 0 && q[0].hh + m.hh + 4 - Math.abs(q[2] - m.y) > 0 ? 1 : 0); }, 0);
          var sc = hits * 1000 + Math.abs(q[1] - q[0].x) + Math.abs(q[2] - q[0].y);
          if (sc < bs) { bs = sc; best = q; }
        });
        if (best) { best[0].x = best[1]; best[0].y = best[2]; moved = true; }
      }
      if (!moved) break;
    }
    nodes.forEach(function (n) { n.x = clamp(n.x, n.hw + 8, W - n.hw - 8); n.y = clamp(n.y, top + n.hh, H - n.hh - bot); n.bx = n.x; n.by = n.y; });
    draw(0);
  }

  var hot = null;
  function setHot(n) {
    hot = n;
    var on = {}; if (n) { on[n.id] = 1; edges.forEach(function (e) { if (e.a === n || e.b === n) { on[e.a.id] = 1; on[e.b.id] = 1; } }); }
    nodes.forEach(function (m) { m.el.classList.toggle('is-hot', !!on[m.id] && !!n); m.el.classList.toggle('is-hover', m === n); });
    edges.forEach(function (e) { e.el.classList.toggle('is-hot', !!n && (e.a === n || e.b === n)); });
    layer.classList.toggle('is-dim', !!n); svg.classList.toggle('is-dim', !!n);
    if (tip) {
      if (n) { tip.innerHTML = ''; tip.appendChild(doc.createTextNode(n.label)); var sm = doc.createElement('small'); sm.textContent = n.sub; tip.appendChild(sm); }
      tip.classList.toggle('is-on', !!n);
    }
    if (!running) draw(0);
  }
  function bindHover() {
    nodes.forEach(function (n) {
      n.el.addEventListener('pointerenter', function () { setHot(n); });
      n.el.addEventListener('pointerleave', function () { if (hot === n) setHot(null); });
    });
  }

  function draw(dt) {
    clock += dt;
    mx += (tmx - mx) * .06; my += (tmy - my) * .06;
    var cx = W / 2, cy = H / 2;
    nodes.forEach(function (n) {
      var drift = reduce ? 0 : 1;
      var ox = Math.sin(clock * n.f + n.ph) * n.amp * drift, oy = Math.cos(clock * n.f * 1.3 + n.ph) * n.amp * drift;
      // scroll: scatter outward into depth
      var sk = n.type === 'tool' ? .35 : .9, sx = (n.bx - cx) * P * sk * n.z, sy = (n.by - cy) * P * sk * n.z;
      n.x = n.bx + ox + sx - mx * 22 * n.z; n.y = n.by + oy + sy - my * 16 * n.z;
      var s = n.z * (1 + P * (n.type === 'tool' ? .12 : .35) * n.z);
      n.el.style.setProperty('--x', n.x.toFixed(1) + 'px'); n.el.style.setProperty('--y', n.y.toFixed(1) + 'px');
      n.el.style.setProperty('--s', s.toFixed(3));
      var logo = n.type === 'tool';   // logos and their names stay sharp and visible through the scroll scatter
      n.el.style.setProperty('--b', (logo ? 0 : (n.z < .9 ? (.9 - n.z) * 5 : 0) + P * 7 * n.z).toFixed(2) + 'px');
      n.el.style.setProperty('--o', (1 - P * (logo ? .35 : .85)).toFixed(3));
    });
    edges.forEach(function (e) {
      var l = e.el; l.setAttribute('x1', e.a.x.toFixed(1)); l.setAttribute('y1', e.a.y.toFixed(1)); l.setAttribute('x2', e.b.x.toFixed(1)); l.setAttribute('y2', e.b.y.toFixed(1));
      l.style.setProperty('--o', (1 - P).toFixed(3));
    });
    if (!reduce) pulses.forEach(function (p) {
      if (!p.e || p.t >= 1) { p.e = hot ? (edges.filter(function (e) { return e.a === hot || e.b === hot; })[Math.floor(Math.random() * 4)] || edges[0]) : edges[Math.floor(Math.random() * edges.length)]; p.t = 0; p.dir = Math.random() < .5; }
      p.t += dt / 1500;
      var a = p.dir ? p.e.a : p.e.b, b = p.dir ? p.e.b : p.e.a, k = smooth(p.t);
      p.el.setAttribute('cx', (a.x + (b.x - a.x) * k).toFixed(1)); p.el.setAttribute('cy', (a.y + (b.y - a.y) * k).toFixed(1));
      p.el.setAttribute('opacity', (Math.sin(p.t * Math.PI) * (1 - P)).toFixed(2));
    });
    if (tip && hot) { tip.style.setProperty('--tx', hot.x.toFixed(1) + 'px'); tip.style.setProperty('--ty', (hot.y - 26 * hot.z).toFixed(1) + 'px'); }
  }
  var last = 0;
  function loop(t) { var dt = Math.min(48, t - (last || t)); last = t; draw(dt); raf = requestAnimationFrame(loop); }
  function start() { if (running || reduce || !layer || !nodes.length) return; running = true; last = 0; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  if (hero) {
    build();
    if (!reduce) {
      if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { e[0].isIntersecting ? start() : stop(); }).observe(scene);
      else start();
      doc.addEventListener('visibilitychange', function () { doc.hidden ? stop() : start(); });
      if (fine) scene.addEventListener('pointermove', function (e) { var r = scene.getBoundingClientRect(); tmx = (e.clientX - r.left) / r.width - .5; tmy = (e.clientY - r.top) / r.height - .5; });
    }
    var rw = innerWidth, rt;
    addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { var g = desktop.matches; if (g !== !hero.classList.contains('is-clusters') || Math.abs(innerWidth - rw) > 40) { rw = innerWidth; build(); if (g) start(); else stop(); } else if (nodes.length) layout(); }, 150); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (nodes.length) layout(); });
  }

  /* ---------- circuit board ---------- */
  var board = doc.querySelector('.pf-tg-board');
  var wires = board && board.querySelector('.pf-tg-wires');
  var hub = board && board.querySelector('.pf-tg-hubnode');
  var tiles = board ? [].slice.call(board.querySelectorAll('[data-tg-tile]')) : [];
  var items = [].slice.call(doc.querySelectorAll('.pf-tg-item'));
  var wireOf = {};
  function norm(s) { return s.toLowerCase().replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
  // which core tiles belong to each category: its title, or a chip with the same name
  var members = {};
  items.forEach(function (it) {
    var names = [norm(it.querySelector('h3').textContent)].concat([].map.call(it.querySelectorAll('.pf-scard__chips li'), function (li) { return norm(li.textContent); }));
    members[it.id] = tiles.filter(function (t) { return names.indexOf(norm(t.getAttribute('data-tg-tile'))) > -1; });
  });
  function drawWires() {
    if (!wires || getComputedStyle(wires).display === 'none') return;
    var B = board.getBoundingClientRect(), Hb = hub.getBoundingClientRect();
    var hl = Hb.left - B.left, hr = Hb.right - B.left, ht = Hb.top - B.top, hb = Hb.bottom - B.top, hcx = (hl + hr) / 2, hcy = (ht + hb) / 2;
    wires.setAttribute('viewBox', '0 0 ' + B.width + ' ' + B.height); wires.innerHTML = '';
    tiles.forEach(function (t) {
      var L = t.querySelector('.pf-tg-logo').getBoundingClientRect();
      var x = L.left - B.left + L.width / 2, y = L.top - B.top + L.height / 2, d, mxp, myp;
      var above = y < ht, below = y > hb, left = x < hl, right = x > hr;
      if (above || below) {             // leave vertically, turn, enter the hub's top/bottom edge
        var sy = above ? L.bottom - B.top : L.top - B.top, ey = above ? ht : hb, tx = clamp(x, hl + 18, hr - 18), midY = (sy + ey) / 2;
        d = 'M' + x + ' ' + sy + 'V' + midY + 'H' + tx + 'V' + ey; mxp = tx === x ? x : (x + tx) / 2; myp = midY;
      } else {                           // leave horizontally into the hub's side
        var sx = left ? L.right - B.left : L.left - B.left, exx = left ? hl : hr, ty = clamp(y, ht + 18, hb - 18), midX = (sx + exx) / 2;
        d = 'M' + sx + ' ' + y + 'H' + midX + 'V' + ty + 'H' + exx; mxp = midX; myp = (y + ty) / 2;
      }
      var path = doc.createElementNS(SVGNS, 'path'); path.setAttribute('d', d); wires.appendChild(path);
      var chip = doc.createElementNS(SVGNS, 'rect'); chip.setAttribute('x', mxp - 5); chip.setAttribute('y', myp - 5); chip.setAttribute('width', 10); chip.setAttribute('height', 10); chip.setAttribute('rx', 2); wires.appendChild(chip);
      wireOf[t.getAttribute('data-tg-tile')] = [path, chip];
    });
    light(current);
  }
  var current = null;
  function light(id) {
    current = id;
    var on = id && members[id] ? members[id] : [];
    tiles.forEach(function (t) {
      var yes = on.indexOf(t) > -1; t.classList.toggle('is-on', yes);
      var w = wireOf[t.getAttribute('data-tg-tile')]; if (w) { w[0].classList.toggle('is-on', yes); w[1].classList.toggle('is-on', yes); }
    });
    if (hub) hub.classList.toggle('is-on', !!id);
    items.forEach(function (it) { it.classList.toggle('is-active', it.id === id); });
  }
  // the item nearest the middle of the screen is the one being read
  var filterId = null;
  function pickActive() {
    if (filterId) return light(filterId);
    var best = null, bd = 1e9, mid = innerHeight * .45;
    items.forEach(function (it) {
      if (it.hidden) return;
      var r = it.getBoundingClientRect(); if (r.bottom < 80 || r.top > innerHeight) return;
      var d = Math.abs(r.top + Math.min(r.height, 260) / 2 - mid); if (d < bd) { bd = d; best = it.id; }
    });
    if (best !== current) light(best);
  }
  [].forEach.call(doc.querySelectorAll('.skill-category-btn'), function (b) {
    b.addEventListener('click', function () { var c = b.getAttribute('data-category'); filterId = c === 'all' ? null : c; setTimeout(function () { pickActive(); }, 0); });
  });

  /* ---------- scroll ---------- */
  var ticking = false;
  function frame() {
    ticking = false;
    if (hero && desktop.matches && !reduce) {
      var r = hero.getBoundingClientRect(), span = r.height - innerHeight;
      P = span > 0 ? smooth(clamp(-r.top / span, 0, 1)) : 0;
      hero.style.setProperty('--tg-p', P.toFixed(3));
      if (!running) draw(0);
    }
    pickActive();
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', function () { drawWires(); onScroll(); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(drawWires);
  addEventListener('load', drawWires);
  drawWires(); frame();
})();
