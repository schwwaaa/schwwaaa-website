/* ==========================================================================
   SCHWWAAA CONTACT — wires up the contact form. Settings live in
   ../site-config.js under `contact`:
     formAction  an https:// form endpoint (Formspree, Web3Forms, Formsubmit...)
     email       a fallback address; opens the visitor's email app if no formAction
   ========================================================================== */
(() => {
  'use strict';
  const form = document.getElementById('contact-form');
  if (!form) return;

  const conf = window.SCHWWAAA_CONFIG?.contact || {};
  const note = document.getElementById('contact-note');
  const send = document.getElementById('contact-send');
  const thanks = document.getElementById('contact-thanks');
  const emailLine = document.getElementById('contact-email');
  const emailLink = document.getElementById('contact-email-link');
  const defaultNote = note.textContent;

  const action = (() => {
    try { const u = new URL(String(conf.formAction || '')); return u.protocol === 'https:' ? u.href : ''; }
    catch { return ''; }
  })();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(conf.email || '').trim()) ? String(conf.email).trim() : '';

  if (email) {
    emailLink.href = 'mailto:' + email;
    emailLink.textContent = email;
    emailLine.hidden = false;
  }
  if (!action && !email) {
    send.disabled = true;
    note.textContent = 'The contact form is still being connected. In the meantime, find us on any of the links below.';
  }

  const say = (msg, bad) => { note.textContent = msg; note.classList.toggle('bad', !!bad); };

  const validate = () => {
    const f = form.elements;
    const problems = [];
    if (!f.name.value.trim()) problems.push([f.name, 'your name']);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) problems.push([f.email, 'a valid email']);
    if (f.message.value.trim().length < 3) problems.push([f.message, 'a message']);
    [f.name, f.email, f.message].forEach(x => x.removeAttribute('aria-invalid'));
    problems.forEach(([x]) => x.setAttribute('aria-invalid', 'true'));
    if (problems.length) {
      problems[0][0].focus();
      const names = problems.map(p => p[1]);
      const last = names.length > 1 ? ' and ' + names.pop() : '';
      say('Please add ' + names.join(', ') + last + '.', true);
      return false;
    }
    return true;
  };

  const done = () => {
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    say('', false);
    if (!validate()) return;
    if (form.elements.website.value) { done(); return; }   // honeypot tripped: pretend success

    const data = new FormData(form);
    data.delete('website');
    const topic = data.get('topic') || 'Hello';

    if (action) {
      send.disabled = true;
      say('Sending ...', false);
      try {
        data.set('_subject', 'schwwaaa.net contact: ' + topic);
        const res = await fetch(action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        done();
      } catch {
        send.disabled = false;
        say('Hmm, that did not go through.' + (email ? ' Please try again, or email us at ' + email + '.' : ' Please try again in a moment.'), true);
      }
      return;
    }

    // No form service connected: hand the message to the visitor's own email app.
    const body = `${data.get('message')}\n\n— ${data.get('name')} (${data.get('email')})`;
    window.location.href = 'mailto:' + email +
      '?subject=' + encodeURIComponent('schwwaaa.net contact: ' + topic) +
      '&body=' + encodeURIComponent(body);
    say('Opening your email app ... if nothing happens, write to ' + email + '.', false);
  });

  form.addEventListener('input', () => { if (note.classList.contains('bad')) say(defaultNote, false); });
})();
