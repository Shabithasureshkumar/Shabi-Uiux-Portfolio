/* Shabitha Portfolio · Agentcard kit · WebGL scenes (Home + Contact) (Agentcard "universe", sticker rails, crumpled paper)
   No libraries: a small raw-WebGL renderer.
   - Sprite atlas built at runtime from her real material: full-colour tool logos (keycap tiles), real project
     screenshots (phone + browser frames), her portrait cut-out, and drawn communication objects.
   - Universe: ~150 textured planes in a 3D volume around an extruded "Let's Connect" headline; the camera
     orbits with the pointer, objects drift and spin; intro camera swoop.
   - Rails: a sticky full-screen canvas showing objects swinging in 3D at the left/right edges.
   - Paper: a faceted sheet that unfolds from a crumpled ball as you scroll into "What Happens Next".
   Reduced motion: each scene renders one still frame. Exposes window.PFContactGL. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(s) { var x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function dark() { return root.getAttribute('data-theme') !== 'light'; }

  /* ================= math ================= */
  function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2), r = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (n + f) * r, -1, 0, 0, 2 * n * f * r, 0]; }
  function mul(a, b) { var o = new Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function lookAt(e, c, u) {
    var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    var xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
  }
  // rotation matrix (3x3, row-major arrays) from yaw (Y), pitch (X), roll (Z)
  function rot(y, x, z) {
    var cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z);
    // R = Ry * Rx * Rz
    return [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx,
            cx * sz, cx * cz, -sx,
            -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx];
  }
  function rv(R, x, y, z) { return [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z]; }

  /* ================= GL helpers ================= */
  function makeGL(canvas) {
    var gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    return gl;
  }
  function prog(gl, vs, fs) {
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  var SPRITE_VS = 'attribute vec3 p;attribute vec2 uv;attribute vec4 tint;uniform mat4 vp;varying vec2 v;varying vec4 t;void main(){v=uv;t=tint;gl_Position=vp*vec4(p,1.0);}';
  var SPRITE_FS = 'precision mediump float;uniform sampler2D tex;varying vec2 v;varying vec4 t;void main(){vec4 c=texture2D(tex,v);if(c.a<0.42)discard;gl_FragColor=vec4(c.rgb*t.rgb,1.0)*t.a;}';

  function spriteRenderer(canvas) {
    var gl = makeGL(canvas); if (!gl) return null;
    var p = prog(gl, SPRITE_VS, SPRITE_FS);
    var loc = { p: gl.getAttribLocation(p, 'p'), uv: gl.getAttribLocation(p, 'uv'), tint: gl.getAttribLocation(p, 'tint'), vp: gl.getUniformLocation(p, 'vp'), tex: gl.getUniformLocation(p, 'tex') };
    var buf = gl.createBuffer(), data = new Float32Array(9 * 6 * 400), texes = {};
    function texture(key, cv) {
      var t = texes[key] || (texes[key] = gl.createTexture());
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    // quads: [{c:[x,y,z], R, w, h, uv:[u0,v0,u1,v1], tint:[r,g,b,a]}]
    function draw(vp, groups) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.useProgram(p); gl.uniformMatrix4fv(loc.vp, false, vp); gl.uniform1i(loc.tex, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      groups.forEach(function (g) {
        var n = 0, q = g.quads;
        if (data.length < q.length * 54) data = new Float32Array(q.length * 54);
        for (var i = 0; i < q.length; i++) {
          var o = q[i], R = o.R, hw = o.w / 2, hh = o.h / 2, u = o.uv, t = o.tint;
          var ax = R[0] * hw, ay = R[3] * hw, az = R[6] * hw, bx = R[1] * hh, by = R[4] * hh, bz = R[7] * hh, c = o.c;
          var P = [[c[0] - ax - bx, c[1] - ay - by, c[2] - az - bz, u[0], u[3]], [c[0] + ax - bx, c[1] + ay - by, c[2] + az - bz, u[2], u[3]], [c[0] + ax + bx, c[1] + ay + by, c[2] + az + bz, u[2], u[1]], [c[0] - ax + bx, c[1] - ay + by, c[2] - az + bz, u[0], u[1]]];
          var idx = [0, 1, 2, 0, 2, 3];
          for (var k = 0; k < 6; k++) { var v = P[idx[k]]; data[n++] = v[0]; data[n++] = v[1]; data[n++] = v[2]; data[n++] = v[3]; data[n++] = v[4]; data[n++] = t[0]; data[n++] = t[1]; data[n++] = t[2]; data[n++] = t[3]; }
        }
        gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(loc.p); gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 36, 0);
        gl.enableVertexAttribArray(loc.uv); gl.vertexAttribPointer(loc.uv, 2, gl.FLOAT, false, 36, 12);
        gl.enableVertexAttribArray(loc.tint); gl.vertexAttribPointer(loc.tint, 4, gl.FLOAT, false, 36, 20);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texes[g.tex]);
        gl.drawArrays(gl.TRIANGLES, 0, n / 9);
      });
    }
    return { gl: gl, texture: texture, draw: draw };
  }

  /* ================= sprite atlas ================= */
  var TOOLS = ['figma', 'adobe-xd', 'photoshop', 'illustrator', 'canva', 'sketch', 'html5', 'css3', 'javascript', 'react', 'python', 'java', 'springboot', 'mysql', 'djangorest', 'tensorflow', 'keras', 'scikitlearn', 'opencv', 'pandas', 'numpy', 'streamlit', 'github', 'jira'];
  var SHOTS_WEB = ['../images/projects/findora-a02-overview.webp', '../images/projects/findora-a07-duplicate.webp', '../images/projects/findora-cover.webp',
    '../images/behance/ai-healthcare-dashboard.webp', '../images/behance/restaurant-website.webp', '../images/behance/shopy-mall-ux.webp', '../images/behance/dark-light-ui-concept.webp',
    '../images/behance/nike-sneaker-store-app.webp', '../images/behance/flirthub-dating-app.webp', '../images/behance/ecommerce-learning-dark-light.webp', '../images/behance/chat-window-component.webp', '../images/behance/ui-profile-card.webp', '../images/behance/shopy-mall-ui-kit.webp'];
  var SHOTS_PHONE = ['../images/projects/findora-m-welcome.webp', '../images/projects/findora-m-ai-match.webp'];
  var LI = 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.85 1.637-1.75 3.37-1.75 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z';
  var GH = 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.225.12.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-.552 3.285-.12 3.285-.12.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12';

  function loadImg(src) { return new Promise(function (res) { var i = new Image(); i.decoding = 'async'; i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function cell(w, h) { var c = doc.createElement('canvas'); c.width = w; c.height = h; return c; }
  var PINK = ['#F08CB0', '#D96C96', '#A83D68'];

  // 3D-looking keycap / app-tile with a logo or glyph on top
  function keycap(w, top, side, draw) {
    var c = cell(w, w), x = c.getContext('2d'), t = w * .16, r = w * .2;
    x.fillStyle = 'rgba(0,0,0,.28)'; rr(x, w * .08, w * .14, w * .84, w * .82, r); x.fill();                      // soft contact shadow
    var gs = x.createLinearGradient(0, 0, 0, w); gs.addColorStop(0, side[0]); gs.addColorStop(1, side[1]);
    x.fillStyle = gs; rr(x, w * .06, w * .1, w * .88, w * .8, r); x.fill();                                         // body (thickness)
    var g = x.createLinearGradient(0, w * .04, 0, w * .76); g.addColorStop(0, top[0]); g.addColorStop(1, top[1]);
    x.fillStyle = g; rr(x, w * .06, w * .04, w * .88, w * .8 - t * .55, r); x.fill();                             // top face
    var hl = x.createLinearGradient(0, w * .04, 0, w * .35); hl.addColorStop(0, 'rgba(255,255,255,.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = hl; rr(x, w * .1, w * .06, w * .8, w * .3, r * .8); x.fill();
    draw(x, w * .5, w * .41, w * .5);
    return c;
  }
  function svgPath(x, d, cx, cy, s, col) { x.save(); x.translate(cx - s / 2, cy - s / 2); x.scale(s / 24, s / 24); x.fillStyle = col; x.fill(new Path2D(d)); x.restore(); }

  var atlasPromise = null;
  function buildAtlas() {
    if (atlasPromise) return atlasPromise;
    var jobs = [];
    TOOLS.forEach(function (t) { jobs.push(loadImg('../images/tools/color/' + t + '.svg').then(function (im) { return { kind: 'logo', im: im, id: t }; })); });
    SHOTS_WEB.forEach(function (s) { jobs.push(loadImg(s).then(function (im) { return { kind: 'web', im: im }; })); });
    SHOTS_PHONE.forEach(function (s) { jobs.push(loadImg(s).then(function (im) { return { kind: 'phone', im: im }; })); });
    jobs.push(loadImg('../images/character/front.webp').then(function (im) { return { kind: 'me', im: im }; }));
    atlasPromise = Promise.all(jobs).then(function (items) {
      var cells = [];
      items.forEach(function (it) {
        if (!it.im) return;
        if (it.kind === 'logo') {
          var wide = it.id === 'djangorest' || it.id === 'scikitlearn';
          cells.push({ c: keycap(200, ['#FFFFFF', '#FFF1F6'], ['#F4C9D8', '#C98AA4'], function (x, cx, cy, s) {
            var iw = it.im.naturalWidth || 100, ih = it.im.naturalHeight || 100, k = Math.min(s * (wide ? 1.35 : 1) / iw, s / ih);
            x.drawImage(it.im, cx - iw * k / 2, cy - ih * k / 2, iw * k, ih * k);
          }), w: 1.05, h: 1.05, kind: 'logo' });
        } else if (it.kind === 'web') {
          var c = cell(320, 240), x = c.getContext('2d');
          x.fillStyle = 'rgba(0,0,0,.25)'; rr(x, 10, 14, 304, 222, 14); x.fill();
          x.fillStyle = '#1C1219'; rr(x, 6, 6, 304, 222, 14); x.fill();
          x.fillStyle = '#FCE5ED'; rr(x, 6, 6, 304, 26, 14); x.fill(); x.fillRect(6, 20, 304, 12);
          [PINK[0], PINK[1], PINK[2]].forEach(function (col, i) { x.fillStyle = col; x.beginPath(); x.arc(22 + i * 13, 19, 4.2, 0, 7); x.fill(); });
          var iw = it.im.naturalWidth, ih = it.im.naturalHeight, k = Math.max(296 / iw, 188 / ih);
          x.save(); rr(x, 10, 34, 296, 190, 8); x.clip(); x.drawImage(it.im, 158 - iw * k / 2, 34, iw * k, ih * k); x.restore();
          cells.push({ c: c, w: 2.3, h: 1.72, kind: 'web' });
        } else if (it.kind === 'phone') {
          var c2 = cell(150, 300), y = c2.getContext('2d');
          y.fillStyle = 'rgba(0,0,0,.28)'; rr(y, 10, 12, 134, 284, 24); y.fill();
          var gb = y.createLinearGradient(0, 0, 150, 0); gb.addColorStop(0, '#D96C96'); gb.addColorStop(1, '#A83D68');
          y.fillStyle = gb; rr(y, 5, 5, 136, 286, 24); y.fill();
          y.fillStyle = '#120A10'; rr(y, 11, 11, 124, 274, 19); y.fill();
          y.save(); rr(y, 14, 14, 118, 268, 16); y.clip(); y.drawImage(it.im, 14, 14, 118, 268); y.restore();
          y.fillStyle = '#120A10'; rr(y, 55, 18, 40, 9, 5); y.fill();
          cells.push({ c: c2, w: .95, h: 1.9, kind: 'phone' });
        } else if (it.kind === 'me') {
          var c3 = cell(160, 280), z = c3.getContext('2d'), iw2 = it.im.naturalWidth, ih2 = it.im.naturalHeight, k2 = Math.min(160 / iw2, 280 / ih2);
          z.drawImage(it.im, 80 - iw2 * k2 / 2, 280 - ih2 * k2, iw2 * k2, ih2 * k2);
          cells.push({ c: c3, w: 1.05, h: 1.84, kind: 'me' });
        }
      });
      // drawn communication objects (pink identity)
      function pinkTop() { return ['#F7A9C6', '#D96C96']; }
      cells.push({ c: keycap(200, pinkTop(), ['#A83D68', '#6E2242'], function (x, cx, cy, s) { svgPath(x, LI, cx, cy, s * .9, '#FFFFFF'); }), w: 1.05, h: 1.05, kind: 'social' });
      cells.push({ c: keycap(200, ['#2A1B24', '#140C11'], ['#3A2431', '#0B0609'], function (x, cx, cy, s) { svgPath(x, GH, cx, cy, s * .95, '#F08CB0'); }), w: 1.05, h: 1.05, kind: 'social' });
      cells.push({ c: keycap(200, ['#FFFFFF', '#FCE5ED'], ['#F4C9D8', '#C98AA4'], function (x, cx, cy, s) { x.fillStyle = '#A83D68'; x.font = '800 ' + (s * .62) + 'px "Space Grotesk", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Bē', cx, cy + 2); }), w: 1.05, h: 1.05, kind: 'social' });
      cells.push({ c: drawEnvelope(false), w: 1.7, h: 1.2, kind: 'obj' });
      cells.push({ c: drawEnvelope(true), w: 1.7, h: 1.45, kind: 'obj' });
      cells.push({ c: drawBubble(true), w: 1.5, h: 1.2, kind: 'obj' });
      cells.push({ c: drawBubble(false), w: 1.5, h: 1.2, kind: 'obj' });
      cells.push({ c: drawPlane(), w: 1.6, h: 1.2, kind: 'obj' });
      cells.push({ c: drawCoin(), w: 1.1, h: 1.1, kind: 'obj' });
      cells.push({ c: drawHeart(), w: 1.15, h: 1.05, kind: 'obj' });
      cells.push({ c: drawStamp(), w: 1, h: 1.2, kind: 'obj' });
      cells.push({ c: drawSticky(), w: 1.15, h: 1.15, kind: 'obj' });
      cells.push({ c: drawCursor(), w: .9, h: 1.05, kind: 'obj' });
      cells.push({ c: drawStar(), w: 1, h: 1, kind: 'obj' });
      return pack(cells);
    });
    return atlasPromise;
  }

  function drawEnvelope(open) {
    var c = cell(240, open ? 205 : 170), x = c.getContext('2d'), oy = open ? 40 : 6;
    x.fillStyle = 'rgba(0,0,0,.25)'; rr(x, 14, oy + 14, 220, 150, 14); x.fill();
    if (open) { // letter sticking out
      x.fillStyle = '#FFFFFF'; rr(x, 40, 6, 160, 130, 8); x.fill();
      x.fillStyle = '#F4C9D8'; [26, 44, 62].forEach(function (yy, i) { rr(x, 58, yy, i === 2 ? 70 : 120, 8, 4); x.fill(); });
    }
    var g = x.createLinearGradient(0, oy, 0, oy + 150); g.addColorStop(0, '#F7A9C6'); g.addColorStop(1, '#C9578A');
    x.fillStyle = g; rr(x, 8, oy, 220, 150, 14); x.fill();
    x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(8, oy + 150); x.lineTo(118, oy + 70); x.lineTo(228, oy + 150); x.closePath(); x.fill();
    if (!open) { x.fillStyle = '#E58AB0'; x.beginPath(); x.moveTo(12, oy + 6); x.lineTo(118, oy + 92); x.lineTo(224, oy + 6); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(110,34,66,.35)'; x.lineWidth = 2; x.stroke(); }
    // heart seal
    x.save(); x.translate(118, oy + (open ? 98 : 90)); heartPath(x, 22); x.fillStyle = '#A83D68'; x.fill(); x.restore();
    return c;
  }
  function heartPath(x, s) { x.beginPath(); x.moveTo(0, s * .35); x.bezierCurveTo(-s * 1.1, -s * .35, -s * .45, -s * 1.05, 0, -s * .45); x.bezierCurveTo(s * .45, -s * 1.05, s * 1.1, -s * .35, 0, s * .35); x.closePath(); }
  function drawBubble(pink) {
    var c = cell(220, 176), x = c.getContext('2d');
    x.fillStyle = 'rgba(0,0,0,.22)'; rr(x, 16, 16, 196, 126, 40); x.fill();
    var g = x.createLinearGradient(0, 8, 0, 140); if (pink) { g.addColorStop(0, '#F7A9C6'); g.addColorStop(1, '#C9578A'); } else { g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#F2D7E2'); }
    x.fillStyle = g; rr(x, 8, 8, 196, 126, 40); x.fill();
    x.beginPath(); x.moveTo(pink ? 150 : 50, 128); x.lineTo(pink ? 182 : 18, 168); x.lineTo(pink ? 112 : 90, 130); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,.35)'; rr(x, 30, 16, 150, 30, 15); x.fill();
    x.fillStyle = pink ? '#FFFFFF' : '#D96C96'; [70, 106, 142].forEach(function (cx) { x.beginPath(); x.arc(cx, 74, 11, 0, 7); x.fill(); });
    return c;
  }
  function drawPlane() {
    var c = cell(240, 180), x = c.getContext('2d');
    x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.moveTo(30, 120); x.lineTo(226, 30); x.lineTo(150, 170); x.closePath(); x.fill();
    x.fillStyle = '#FFFFFF'; x.beginPath(); x.moveTo(14, 96); x.lineTo(226, 14); x.lineTo(110, 118); x.closePath(); x.fill();
    x.fillStyle = '#F4C9D8'; x.beginPath(); x.moveTo(110, 118); x.lineTo(226, 14); x.lineTo(150, 162); x.closePath(); x.fill();
    x.fillStyle = '#D96C96'; x.beginPath(); x.moveTo(110, 118); x.lineTo(226, 14); x.lineTo(118, 150); x.closePath(); x.fill();
    return c;
  }
  function drawCoin() {
    var c = cell(200, 200), x = c.getContext('2d');
    x.fillStyle = '#7A2550'; x.beginPath(); x.ellipse(100, 112, 86, 82, 0, 0, 7); x.fill();
    var g = x.createRadialGradient(80, 70, 10, 100, 100, 90); g.addColorStop(0, '#FBD0E0'); g.addColorStop(.6, '#E07AA5'); g.addColorStop(1, '#A83D68');
    x.fillStyle = g; x.beginPath(); x.arc(100, 98, 84, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 5; x.beginPath(); x.arc(100, 98, 66, 0, 7); x.stroke();
    x.fillStyle = '#FFFFFF'; x.font = '700 92px "Space Grotesk", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('@', 100, 102);
    return c;
  }
  function drawHeart() {
    var c = cell(220, 200), x = c.getContext('2d');
    x.save(); x.translate(114, 120); heartPath(x, 96); x.fillStyle = '#7A2550'; x.fill(); x.restore();
    x.save(); x.translate(108, 110); heartPath(x, 96);
    var g = x.createRadialGradient(-30, -40, 6, 0, 0, 110); g.addColorStop(0, '#FDD3E3'); g.addColorStop(.5, '#EE7FAA'); g.addColorStop(1, '#B23F72'); x.fillStyle = g; x.fill(); x.restore();
    x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(66, 62, 18, 10, -.6, 0, 7); x.fill();
    return c;
  }
  function drawStamp() {
    var c = cell(180, 216), x = c.getContext('2d');
    x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(16, 16, 156, 192);
    x.fillStyle = '#FFFFFF'; x.fillRect(8, 8, 156, 192);
    x.fillStyle = 'rgba(0,0,0,0)'; x.globalCompositeOperation = 'destination-out';
    for (var i = 0; i < 9; i++) { x.beginPath(); x.arc(8 + i * 19.5, 8, 6, 0, 7); x.fill(); x.beginPath(); x.arc(8 + i * 19.5, 200, 6, 0, 7); x.fill(); }
    for (var j = 0; j < 11; j++) { x.beginPath(); x.arc(8, 8 + j * 19.2, 6, 0, 7); x.fill(); x.beginPath(); x.arc(164, 8 + j * 19.2, 6, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'source-over';
    var g = x.createLinearGradient(0, 24, 0, 186); g.addColorStop(0, '#F08CB0'); g.addColorStop(1, '#A83D68'); x.fillStyle = g; x.fillRect(24, 24, 124, 160);
    x.save(); x.translate(86, 100); heartPath(x, 46); x.fillStyle = '#FFFFFF'; x.fill(); x.restore();
    return c;
  }
  function drawSticky() {
    var c = cell(200, 200), x = c.getContext('2d');
    x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(16, 18, 176, 176);
    var g = x.createLinearGradient(0, 8, 0, 186); g.addColorStop(0, '#FFE1EC'); g.addColorStop(1, '#F7B7CF'); x.fillStyle = g; x.fillRect(8, 8, 176, 176);
    x.fillStyle = '#A83D68'; x.font = '700 58px "Space Grotesk", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Hi!', 96, 92);
    x.fillStyle = 'rgba(168,61,104,.35)'; x.fillRect(48, 138, 96, 8);
    return c;
  }
  function drawCursor() {
    var c = cell(170, 200), x = c.getContext('2d');
    function arrow(dx, dy) { x.beginPath(); x.moveTo(30 + dx, 14 + dy); x.lineTo(150 + dx, 108 + dy); x.lineTo(96 + dx, 116 + dy); x.lineTo(124 + dx, 176 + dy); x.lineTo(100 + dx, 186 + dy); x.lineTo(72 + dx, 128 + dy); x.lineTo(30 + dx, 160 + dy); x.closePath(); }
    arrow(8, 8); x.fillStyle = '#7A2550'; x.fill();
    arrow(0, 0); var g = x.createLinearGradient(30, 14, 140, 180); g.addColorStop(0, '#F7A9C6'); g.addColorStop(1, '#C9578A'); x.fillStyle = g; x.fill();
    x.strokeStyle = '#FFFFFF'; x.lineWidth = 6; x.lineJoin = 'round'; x.stroke();
    return c;
  }
  function drawStar() {
    var c = cell(200, 200), x = c.getContext('2d');
    function star(dx, dy, s) { x.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? s * .32 : s; x.lineTo(100 + dx + Math.cos(a) * r, 100 + dy + Math.sin(a) * r); } x.closePath(); }
    star(8, 8, 88); x.fillStyle = '#7A2550'; x.fill();
    star(0, 0, 88); var g = x.createRadialGradient(80, 70, 4, 100, 100, 90); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.5, '#F7A9C6'); g.addColorStop(1, '#D96C96'); x.fillStyle = g; x.fill();
    return c;
  }

  // shelf-pack cells into one 2048 atlas
  function pack(cells) {
    var S = 2048, A = cell(S, S), x = A.getContext('2d'), px = 2, py = 2, rowH = 0, out = [];
    cells.forEach(function (it) {
      var w = it.c.width, h = it.c.height;
      if (px + w + 2 > S) { px = 2; py += rowH + 2; rowH = 0; }
      if (py + h > S) return;
      x.drawImage(it.c, px, py);
      out.push({ uv: [px / S, py / S, (px + w) / S, (py + h) / S], w: it.w, h: it.h, kind: it.kind, canvas: it.c });
      px += w + 2; rowH = Math.max(rowH, h);
    });
    return { canvas: A, sprites: out };
  }

  function headlineTexture(lines) {
    var c = cell(2048, 1024), x = c.getContext('2d');
    x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    if (x.letterSpacing !== undefined) x.letterSpacing = '-18px';
    var size = 420; x.font = '700 ' + size + 'px "Space Grotesk", Arial, sans-serif';
    var w = Math.max.apply(null, lines.map(function (l) { return x.measureText(l).width; }));
    if (w > 1960) { size = Math.floor(size * 1960 / w); x.font = '700 ' + size + 'px "Space Grotesk", Arial, sans-serif'; }
    x.fillText(lines[0], 1024, 450);
    if (lines[1]) x.fillText(lines[1], 1024, 890);
    return c;
  }

  /* ================= 1. Universe ================= */
  function universe(host) {
    var canvas = host.querySelector('canvas'); if (!canvas) return;
    var R = spriteRenderer(canvas); if (!R) { host.classList.add('is-nogl'); return; }
    var W = 0, H = 0, dpr = 1, items = [], head = [], running = false, raf = 0, t0 = performance.now(), last = t0;
    var yaw = -0.95, pitch = 0.18, dist = 30, tyaw = 0, tpitch = 0, mobile = false, P = 0;
    function size() {
      var r = host.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); mobile = W < 768;
    }
    buildAtlas().then(function (atlas) {
      return (doc.fonts && doc.fonts.load ? doc.fonts.load('700 100px "Space Grotesk"').catch(function () {}) : Promise.resolve()).then(function () { return atlas; });
    }).then(function (atlas) {
      R.texture('atlas', atlas.canvas); R.texture('head', headlineTexture((host.getAttribute('data-ct-headline') || 'Let’s|Connect').split('|')));
      size();
      var N = mobile ? 95 : 165, sp = atlas.sprites;
      for (var i = 0; i < N; i++) {
        var s = sp[Math.floor(rand(i + 1) * sp.length)];
        var x, y, z, tries = 0;
        do { x = (rand(i * 3.1 + tries) * 2 - 1) * (mobile ? 9 : 17); y = (rand(i * 7.7 + tries) * 2 - 1) * 11; z = (rand(i * 5.3 + tries) * 2 - 1) * 13 - 2; tries++; }
        while (tries < 6 && Math.abs(x) < 6.5 && Math.abs(y) < 3 && Math.abs(z) < 2.5);
        var sc = (s.kind === 'web' ? .8 : s.kind === 'me' ? 1.05 : 1) * (.85 + rand(i + 9) * .7);
        items.push({ s: s, x: x, y: y, z: z, sc: sc, yaw: (rand(i + 2) - .5) * 1.6, pitch: (rand(i + 4) - .5) * .7, roll: (rand(i + 6) - .5) * .9,
          wy: (rand(i + 8) - .5) * .5, wr: (rand(i + 10) - .5) * .25, vy: -(.18 + rand(i + 12) * .4), ph: rand(i + 14) * 6.28 });
      }
      // extruded headline: layers from front (white) to back (deep rose)
      var L = 64;
      for (var k = 0; k < L; k++) head.push({ k: k, L: L });
      frame(performance.now());
      if (!reduce) start();
      host.classList.add('is-ready');
    }).catch(function () { host.classList.add('is-nogl'); });

    function frame(now) {
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var t = (now - t0) / 1000;
      // intro swoop (2.4s) then pointer orbit
      var intro = reduce ? 1 : ease(clamp(t / 2.4, 0, 1));
      var idle = reduce || fine ? 0 : Math.sin(t * .25) * .35;
      var ty = (fine ? tyaw : idle) * intro + (1 - intro) * -0.95, tp = (fine ? tpitch : 0) * intro + (1 - intro) * .18;
      yaw += (ty - yaw) * (reduce ? 1 : .055); pitch += (tp - pitch) * (reduce ? 1 : .055);
      dist = 30 - 13 * intro + P * 5;
      var eye = [Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist];
      var proj = persp(mobile ? 0.98 : 0.82, W / H, .5, 120), view = lookAt(eye, [0, P * -3, 0], [0, 1, 0]), vp = mul(proj, view);
      var toCam = eye, quads = [];
      items.forEach(function (o) {
        if (!reduce) { o.y += o.vy * dt; if (o.y < -12) o.y += 24; o.yaw += o.wy * dt; o.roll += o.wr * dt * .3; }
        var Rm = rot(o.yaw + Math.sin(t * .4 + o.ph) * .15, o.pitch, o.roll);
        var n = rv(Rm, 0, 0, 1), vx = toCam[0] - o.x, vy2 = toCam[1] - o.y, vz = toCam[2] - o.z, vl = Math.hypot(vx, vy2, vz);
        var facing = (n[0] * vx + n[1] * vy2 + n[2] * vz) / vl;
        var shade = .62 + .38 * Math.abs(n[0] * -.35 + n[1] * .55 + n[2] * .76); if (facing < 0) shade *= .7;
        quads.push({ c: [o.x, o.y, o.z], R: Rm, w: o.s.w * o.sc, h: o.s.h * o.sc, uv: o.s.uv, tint: [shade, shade, shade, 1] });
      });
      // headline: tilted like the reference (rises to the right, turned slightly away)
      var Rh = rot(-0.32, 0.12, 0.2), hq = [], back = rv(Rh, 0, 0, -1), hw = Math.min(mobile ? 6.6 : 12.5, 10.2 * W / H * 1.35), hh = hw / 2;
      head.forEach(function (l) {
        var d = l.k * .024 * (hw / 12.5), f = l.k / (l.L - 1), front = l.k === 0;
        var c = front ? [1, 1, 1, 1] : [0.98 - .3 * f, 0.62 - .3 * f, 0.78 - .3 * f, 1];
        hq.push({ c: [back[0] * d, back[1] * d, back[2] * d], R: Rh, w: hw, h: hh, uv: [0, 0, 1, 1], tint: c });
      });
      R.draw(vp, [{ tex: 'head', quads: hq }, { tex: 'atlas', quads: quads }]);
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    if (fine && !reduce) {
      window.addEventListener('pointermove', function (e) {
        tyaw = (e.clientX / innerWidth * 2 - 1) * 1.05;
        tpitch = (e.clientY / innerHeight * 2 - 1) * -.42;
      }, { passive: true });
    }
    window.addEventListener('resize', function () { size(); if (!running && items.length) frame(performance.now()); });
    if (!reduce && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { if (items.length) start(); } else stop(); }); }).observe(host);
    window.addEventListener('scroll', function () { P = clamp(scrollY / Math.max(1, H), 0, 1); }, { passive: true });
  }

  /* ================= 2. Sticker rails (edges of the paper sections) ================= */
  function rails(host) {
    var canvas = host.querySelector('canvas'); if (!canvas) return;
    var R = spriteRenderer(canvas); if (!R) return;
    var W = 0, H = 0, dpr = 1, items = [], running = false, raf = 0, t0 = performance.now(), mobile = false;
    function size() { dpr = Math.min(window.devicePixelRatio || 1, 1.75); W = innerWidth; H = innerHeight; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); mobile = W < 1024; }
    buildAtlas().then(function (atlas) {
      R.texture('atlas', atlas.canvas); size();
      var pick = atlas.sprites.filter(function (s) { return s.kind !== 'web'; });
      for (var i = 0; i < 10; i++) items.push({ s: pick[Math.floor(rand(i * 13 + 5) * pick.length)], side: i % 2 ? 1 : -1, slot: Math.floor(i / 2), ph: rand(i) * 6.28 });
      frame(performance.now()); if (!reduce) start();
    });
    function frame(now) {
      var t = (now - t0) / 1000, r = host.getBoundingClientRect(), scrolled = -r.top;
      var fov = .5, D = H / 2 / Math.tan(fov / 2), proj = persp(fov, W / H, 10, D * 3), view = lookAt([0, 0, D], [0, 0, 0], [0, 1, 0]), vp = mul(proj, view);
      var size = W < 768 ? 40 : mobile ? 56 : 92, gap = H / 3.2, quads = [];
      items.forEach(function (o, i) {
        var yy = (o.slot * gap + (o.side > 0 ? gap * .45 : 0) - scrolled * .35) % (gap * 5); if (yy < 0) yy += gap * 5; yy -= gap * .6;
        var x = o.side * (W / 2 - (W < 768 ? 2 : mobile ? 16 : 62)), y = H / 2 - yy;
        var Rm = rot(Math.sin(t * .7 + o.ph) * .75 + scrolled * .002 * o.side, Math.sin(t * .5 + o.ph) * .18, Math.sin(t * .4 + o.ph) * .12 - o.side * .12);
        var n = rv(Rm, 0, 0, 1), shade = .68 + .32 * Math.abs(n[2]);
        var k = size / Math.max(o.s.w, o.s.h);
        quads.push({ c: [x, y, 0], R: Rm, w: o.s.w * k, h: o.s.h * k, uv: o.s.uv, tint: [shade, shade, shade, 1] });
      });
      R.draw(vp, [{ tex: 'atlas', quads: quads }]);
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (running) return; running = true; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    window.addEventListener('resize', function () { size(); if (!running && items.length) frame(performance.now()); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && !reduce) start(); else { stop(); if (items.length) frame(performance.now()); } }); }).observe(host.parentElement);
    if (reduce) window.addEventListener('scroll', function () { if (items.length) frame(performance.now()); }, { passive: true });
  }

  /* ================= 3. Crumpled paper that unfolds into the card ================= */
  var PAPER_VS = 'attribute vec3 p;attribute vec3 n;uniform mat4 vp;varying vec3 vn;varying vec3 vp3;void main(){vn=n;vp3=p;gl_Position=vp*vec4(p,1.0);}';
  var PAPER_FS = 'precision mediump float;varying vec3 vn;varying vec3 vp3;uniform vec3 base;uniform vec3 lit;uniform float alpha;void main(){vec3 n=normalize(vn);if(!gl_FrontFacing)n=-n;vec3 l=normalize(vec3(-0.45,0.62,0.65));float d=max(dot(n,l),0.0);float r=pow(max(dot(reflect(-l,n),vec3(0,0,1)),0.0),18.0);vec3 c=base*(0.3+0.85*d)+lit*r*0.3;gl_FragColor=vec4(c*alpha,alpha);}';
  function paper(host, onProgress) {
    var canvas = host.querySelector('canvas'); if (!canvas) return;
    var gl = makeGL(canvas); if (!gl) { host.classList.add('is-nogl'); return; }
    var p = prog(gl, PAPER_VS, PAPER_FS);
    var loc = { p: gl.getAttribLocation(p, 'p'), n: gl.getAttribLocation(p, 'n'), vp: gl.getUniformLocation(p, 'vp'), base: gl.getUniformLocation(p, 'base'), lit: gl.getUniformLocation(p, 'lit'), alpha: gl.getUniformLocation(p, 'alpha') };
    var NX = 64, NY = 64, verts = [], buf = gl.createBuffer(), data = new Float32Array(NX * NY * 6 * 6), W = 0, H = 0, sheetW = 9, sheetH = 9, lastP = -1;
    // random crease field + crumpled ball position for every grid vertex
    var creases = []; for (var c = 0; c < 8; c++) { var a = rand(c + 40) * 6.28; creases.push({ dx: Math.cos(a), dy: Math.sin(a), ox: rand(c + 50) * 1.6 - .8, oy: rand(c + 60) * 1.6 - .8, amp: (rand(c + 70) > .5 ? 1 : -1) * (.12 + rand(c + 80) * .14) }); }
    function noise(u, v, s) { return Math.sin(u * 5.1 + s) * Math.cos(v * 4.3 - s * 1.7) * .5 + Math.sin(u * 11.7 - v * 9.1 + s * 2.3) * .3 + Math.sin(u * 23.3 + v * 19.7 + s) * .2; }
    for (var j = 0; j <= NY; j++) for (var i = 0; i <= NX; i++) {
      var u = i / NX * 2 - 1, v = j / NY * 2 - 1;
      var th = u * Math.PI, ph = v * Math.PI * .49, rr2 = 1 + .24 * noise(u * .45, v * .45, 1.3) + .07 * noise(v * .7, u * .7, 4.1) + (rand(i * 13 + j * 7) - .5) * .12;
      var ball = [Math.sin(th) * Math.cos(ph) * rr2, Math.sin(ph) * rr2, Math.cos(th) * Math.cos(ph) * rr2];
      var cz = 0; creases.forEach(function (k) { var dd = (u - k.ox) * k.dx + (v - k.oy) * k.dy; cz += k.amp * Math.min(Math.abs(dd), .7); });   // tent folds: planar facets with sharp creases
      verts.push({ u: u, v: v, ball: ball, crease: cz, jit: (rand(i * 3 + j * 17) - .5), delay: (Math.abs(u) + Math.abs(v)) * .5 * .35 });
    }
    function size() {
      var r = host.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      var card = host.parentElement.querySelector('[data-ct-paper-target]');
      var cw = card ? card.offsetWidth : Math.min(792, W * .9), ch = card ? card.offsetHeight : cw;
      var fov = .5, D = 20, perPx = 2 * D * Math.tan(fov / 2) / H;
      sheetW = cw * perPx; sheetH = ch * perPx;
      lastP = -1;
    }
    function render(pr) {
      if (Math.abs(pr - lastP) < .0005) return; lastP = pr;
      var fov = .5, D = 20, proj = persp(fov, W / H, 1, 60), view = lookAt([0, 0, D], [0, 0, 0], [0, 1, 0]), vp = mul(proj, view);
      var unf = smooth(.05, .78, pr), ball = Math.min(sheetW, sheetH) * .2, spin = (1 - unf) * 2.4, tilt = (1 - unf) * .7;
      var Rm = rot(spin, tilt, (1 - unf) * .4);
      var pos = verts.map(function (o) {
        var e = smooth(o.delay, o.delay + .62, unf);
        var b = rv(Rm, o.ball[0] * ball, o.ball[1] * ball, o.ball[2] * ball);
        var flat = 1 - smooth(.72, .97, pr), fx = o.u * sheetW / 2, fy = -o.v * sheetH / 2, fz = o.crease * .55 * flat * Math.min(sheetW, sheetH) * (1 - e * .3);
        var f = rv(rot((1 - e) * .5, (1 - e) * -.3, 0), fx, fy, fz);
        return [b[0] + (f[0] - b[0]) * e, b[1] + (f[1] - b[1]) * e, b[2] + (f[2] - b[2]) * e];
      });
      var n = 0;
      function tri(a, b, c) {
        var A = pos[a], B = pos[b], C = pos[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        [A, B, C].forEach(function (P) { data[n++] = P[0]; data[n++] = P[1]; data[n++] = P[2]; data[n++] = nx; data[n++] = ny; data[n++] = nz; });
      }
      for (var j = 0; j < NY; j++) for (var i = 0; i < NX; i++) {
        var a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
        if ((i + j) % 2) { tri(a, c, b); tri(b, c, d); } else { tri(a, c, d); tri(a, d, b); }
      }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.useProgram(p); gl.uniformMatrix4fv(loc.vp, false, vp);
      var dk = dark();
      gl.uniform3fv(loc.base, dk ? [.62, .52, .57] : [1, 1, 1]); gl.uniform3fv(loc.lit, dk ? [.94, .55, .69] : [1, 1, 1]);
      gl.uniform1f(loc.alpha, 1 - smooth(.86, 1, pr));
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(loc.p); gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(loc.n); gl.vertexAttribPointer(loc.n, 3, gl.FLOAT, false, 24, 12);
      gl.drawArrays(gl.TRIANGLES, 0, n / 6);
    }
    size();
    window.addEventListener('resize', function () { size(); render(cur); });
    var cur = 0;
    return { set: function (pr) { cur = pr; render(pr); }, refresh: function () { lastP = -1; render(cur); } };
  }

  window.PFContactGL = { universe: universe, rails: rails, paper: paper, atlas: buildAtlas };
})();
