(function () {
  'use strict';
  var form = document.getElementById('estimate-form');
  if (!form) return;
  form.noValidate = true;

  var name = form.elements.namedItem('name');
  var phone = form.elements.namedItem('phone');
  var email = form.elements.namedItem('email');
  var project = document.getElementById('project');
  var button = form.querySelector('button[type="submit"]');
  var status = document.getElementById('form-status');
  var sending = false;

  // Choosing a service starts the message. Never overwrites the visitor's words.
  var choices = Array.prototype.slice.call(document.querySelectorAll('[data-service]'));
  choices.forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var opening = link.dataset.service + ': ';
      var text = project.value;
      choices.forEach(function (c) {
        var old = c.dataset.service + ': ';
        if (text.indexOf(old) === 0) text = text.slice(old.length);
        c.removeAttribute('aria-current');
      });
      link.setAttribute('aria-current', 'true');
      project.value = opening + text;
      project.focus();
      project.setSelectionRange(project.value.length, project.value.length);
    });
  });

  function setError(id, inputs, message) {
    var el = document.getElementById(id);
    el.textContent = message;
    el.hidden = !message;
    inputs.forEach(function (i) {
      var hint = i === project ? 'project-hint' : '';
      if (message) {
        i.setAttribute('aria-invalid', 'true');
        i.setAttribute('aria-describedby', (hint + ' ' + id).trim());
      } else {
        i.removeAttribute('aria-invalid');
        if (hint) i.setAttribute('aria-describedby', hint); else i.removeAttribute('aria-describedby');
      }
    });
  }

  function validPhone(v) {
    var digits = v.replace(/\D/g, '');
    return /^[\d\s().+\-]+(\s*(x|ext\.?)\s*\d+)?$/i.test(v) && digits.length >= 10 && digits.length <= 20;
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && email.validity.valid; }

  function validate() {
    var first = null;
    var p = phone.value.trim(), m = email.value.trim();

    var n = name.value.trim() ? '' : 'Please enter your name.';
    setError('name-err', [name], n);
    if (n) first = name;

    var bad = [], msg = '';
    if (!p && !m && email.validity.valid) { bad = [phone, email]; msg = 'Please enter a phone number or an email address.'; }
    else {
      if (p && !validPhone(p)) { bad.push(phone); msg = 'Please check the phone number, including the area code.'; }
      if ((m || !email.validity.valid) && !validEmail(m)) { bad.push(email); msg = (msg ? msg + ' ' : '') + 'Please check the email address.'; }
    }
    setError('contact-err', [phone, email], '');
    if (msg) { setError('contact-err', bad, msg); first = first || bad[0]; }

    var t = project.value.trim();
    var bare = choices.some(function (c) { return t === c.dataset.service + ':'; });
    var q = t ? '' : 'Please tell us what you need.';
    setError('project-err', [project], bare ? '' : q);
    if (q) first = first || project;

    if (first) first.focus();
    return !first;
  }

  function show(text, kind) {
    status.className = 'status' + (kind ? ' ' + kind : '');
    status.textContent = text;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    show('', '');
    if (!validate()) return;

    sending = true;
    button.setAttribute('aria-disabled', 'true');
    show('Sending your message…', 'wait');

    var data = new FormData(form);
    data.append('_page', window.location.href);
    var unsure = 'We could not confirm that your message was sent. It may have been saved. Everything you typed is still here.';

    fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (res) {
        return res.json().then(function (body) {
          if (res.ok && body && body.ok === true) {
            show('Thanks, your message was sent.', 'ok');
            form.reset();
            choices.forEach(function (c) { c.removeAttribute('aria-current'); });
          } else {
            show('Your message did not send. Everything you typed is still here, so please try again.', '');
          }
        });
      })
      .catch(function () { show(unsure, ''); })
      .then(function () {
        sending = false;
        button.removeAttribute('aria-disabled');
        status.focus();
      });
  });
})();
