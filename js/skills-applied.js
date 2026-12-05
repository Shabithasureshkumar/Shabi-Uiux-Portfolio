/* Skills page: rolling counters and a category -> "Applied in" graph, built from the cards already on the page. */
(function () {
  var doc = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var stats = doc.querySelector('[data-tg-stats]');
  if (stats && !reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      stats.querySelectorAll('dd').forEach(function (dd) {
        var end = +dd.textContent, t0 = null;
        requestAnimationFrame(function step(t) {
          if (t0 === null) t0 = t;
          var p = Math.min(1, (t - t0) / 1400);
          dd.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        });
      });
    }, { threshold: 0.4 });
    io.observe(stats);
  }

  var ask = doc.querySelector('[data-tg-ask]');
  if (!ask) return;
  var tabs = ask.querySelector('.pf-tg-ask__tabs'), map = ask.querySelector('.pf-tg-ask__map'),
      svg = map.querySelector('svg'), hub = map.querySelector('p'), list = map.querySelector('ul');
  var data = ['uiux', 'tools', 'frontend', 'aiml'].map(function (id) {
    var card = doc.getElementById(id), ev = card && card.querySelector('.pf-scard__evid');
    if (!ev) return null;
    var text = ev.textContent.replace(ev.querySelector('span').textContent, '');
    return { name: card.querySelector('h3').textContent, places: text.split(/[,;]\s*/) };
  }).filter(Boolean);

  function draw() {
    var box = map.getBoundingClientRect(), h = hub.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    svg.innerHTML = Array.prototype.map.call(list.children, function (li) {
      var r = li.getBoundingClientRect();
      return '<line pathLength="1" x1="' + (h.left + h.width / 2 - box.left) + '" y1="' + (h.top + h.height / 2 - box.top) +
        '" x2="' + (r.left + r.width / 2 - box.left) + '" y2="' + (r.top + r.height / 2 - box.top) + '"/>';
    }).join('');
  }
  function show(i) {
    Array.prototype.forEach.call(tabs.children, function (b, n) { b.setAttribute('aria-pressed', String(n === i)); });
    hub.textContent = data[i].name;
    list.textContent = '';
    data[i].places.forEach(function (name, n) {
      var li = doc.createElement('li');
      li.textContent = name;
      li.style.setProperty('--i', n);
      list.appendChild(li);
    });
    // measure before the entrance animation offsets the nodes
    list.classList.remove('is-in');
    draw();
    void list.offsetWidth;
    list.classList.add('is-in');
  }
  data.forEach(function (d, i) {
    var b = doc.createElement('button');
    b.type = 'button';
    b.textContent = d.name;
    b.addEventListener('click', function () { show(i); });
    tabs.appendChild(b);
  });
  ask.hidden = false;
  show(0);
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(map);
})();
