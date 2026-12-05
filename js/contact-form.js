/* Contact form: delivers through Formspree. Success is shown only when Formspree confirms it.
   Recipient and notifications are managed in the Formspree dashboard.
   The endpoint is a public form address, not a secret key. */
(function () {
  var FORMSPREE_ENDPOINT = 'https://formspree.io/f/xgayevle';

  var form = document.getElementById('contact-form');
  if (!form) return;
  var btn = document.getElementById('submit-btn'), label = btn.querySelector('span');
  var ok = document.getElementById('success-message'), fail = document.getElementById('error-message');
  var count = form.querySelector('[data-ct-count]'), message = form.elements.message;
  var fields = ['name', 'email', 'subject', 'message'].map(function (n) { return form.elements[n]; });
  var sending = false;

  function problem(f) {
    var v = f.value.trim();
    if (!v) return { name: 'Please enter your full name.', email: 'Please enter your email address.', subject: 'Please enter a subject.', message: 'Please write a message.' }[f.name];
    if (f.name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Please enter a valid email address, like name@example.com.';
    return '';
  }
  function check(f) {
    var text = problem(f), wrap = f.closest('.ct-field');
    wrap.classList.toggle('is-invalid', !!text);
    wrap.classList.toggle('is-valid', !text);
    f.setAttribute('aria-invalid', String(!!text));
    document.getElementById(f.id + '-error').textContent = text;
    return !text;
  }
  fields.forEach(function (f) {
    f.addEventListener('blur', function () { if (f.value) check(f); });
    f.addEventListener('input', function () { if (f.getAttribute('aria-invalid') === 'true') check(f); });
  });
  message.addEventListener('input', function () {
    count.textContent = message.value.length + ' / 500 characters';
    count.classList.toggle('is-near', message.value.length >= 450);
  });

  function busy(on) {
    sending = on;
    btn.disabled = on;
    form.setAttribute('aria-busy', String(on));
    label.textContent = on ? 'Sending Message...' : 'Send Message';
  }
  function restart(cls) { form.classList.remove(cls); void form.offsetWidth; form.classList.add(cls); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    ok.classList.add('hidden');
    fail.classList.add('hidden');
    var bad = fields.filter(function (f) { return !check(f); });
    if (bad.length) { restart('is-shake'); bad[0].focus(); return; }

    function failed(why) {
      busy(false);
      fail.classList.remove('hidden');
      console.warn('Contact form not sent: ' + why);
    }
    if (!FORMSPREE_ENDPOINT) { failed('Formspree endpoint is not configured in js/contact-form.js'); return; }

    var data = new FormData(form);
    data.set('_subject', 'Portfolio enquiry: ' + form.elements.subject.value.trim());
    var abort = new AbortController(), timer = setTimeout(function () { abort.abort(); }, 15000);
    busy(true);
    fetch(FORMSPREE_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: abort.signal })
      .then(function (res) {
        if (!res.ok) throw new Error('service answered ' + res.status);
        busy(false);
        form.reset();
        fields.forEach(function (f) { f.closest('.ct-field').classList.remove('is-valid'); f.removeAttribute('aria-invalid'); });
        count.textContent = '0 / 500 characters';
        form.dispatchEvent(new Event('change', { bubbles: true }));
        restart('is-sent');
        ok.classList.remove('hidden');
      })
      .catch(function (err) { failed(err.message); })
      .then(function () { clearTimeout(timer); });
  });
})();
