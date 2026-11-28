/* ==========================================================================
   SCHWWAAA CONTACT — sends the form to Google Forms, behind an optional
   Cloudflare Turnstile check. Settings live in ../site-config.js under
   `contact`; setup steps are in ../CONTACT.md.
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

  const gform = conf.googleForm || {};
  const fields = gform.fields || {};
  const formUrl = /^[\w-]+$/.test(gform.id || '') && fields.name && fields.email && fields.message
    ? `https://docs.google.com/forms/d/e/${gform.id}/formResponse` : '';
  const siteKey = String(conf.turnstileSiteKey || '').trim();
  // The server check needs a token, so it is only used once the Turnstile box is switched on.
  // Accepts a path on this site ("/api/contact") or a full https address.
  const endpoint = (() => {
    if (!siteKey || !conf.verifyEndpoint) return '';
    try {
      const u = new URL(conf.verifyEndpoint, location.origin);
      return u.protocol === 'https:' || u.origin === location.origin ? u.href : '';
    } catch { return ''; }
  })();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(conf.email || '').trim()) ? String(conf.email).trim() : '';

  if (email) {
    emailLink.href = 'mailto:' + email;
    emailLink.textContent = email;
    emailLine.hidden = false;
  }
  if (!formUrl && !endpoint) {
    send.disabled = true;
    note.textContent = 'The contact form is unavailable right now. Please find us on any of the links below.';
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

  const orEmail = () => (email ? ' Or email us at ' + email + '.' : '');

  /* ---------------- Cloudflare Turnstile ---------------- */
  const box = document.getElementById('contact-captcha');
  let token = '';
  let widget = null;
  if (siteKey && box) {
    box.hidden = false;
    const broken = () => say('The "are you human" check could not load. Try turning off blockers and refresh.' + orEmail(), true);
    window.schwTurnstileReady = () => {
      widget = window.turnstile.render(box, {
        sitekey: siteKey,
        theme: 'light',
        size: box.clientWidth < 300 ? 'compact' : 'flexible',
        callback: t => { token = t; if (note.classList.contains('bad')) say(defaultNote, false); },
        'expired-callback': () => { token = ''; },
        'error-callback': () => { token = ''; broken(); },
      });
    };
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=schwTurnstileReady';
    s.async = true;
    s.addEventListener('error', broken);
    document.head.append(s);
  }
  // Each token works once, so a failed send needs a fresh one.
  const resetCheck = () => { token = ''; if (widget !== null) window.turnstile.reset(widget); };

  /* ---------------- sending ---------------- */
  const deliver = async values => {
    if (endpoint) {                       // the server verifies the token, then forwards to Google
      const res = await fetch(endpoint, { method: 'POST', body: new URLSearchParams({ ...values, token }) });
      if (!res.ok) throw new Error(res.status);
      return;
    }
    // Direct to Google Forms. Google does not allow other sites to read the reply ("no-cors"),
    // so only a network failure can be detected here.
    const answers = {
      [fields.name]: values.name,
      [fields.email]: values.email,
      [fields.message]: fields.topic ? values.message : `[${values.topic}]\n\n${values.message}`,
    };
    if (fields.topic) answers[fields.topic] = values.topic;
    await fetch(formUrl, {
      method: 'POST',
      mode: 'no-cors',
      body: new URLSearchParams(answers),
    });
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (send.disabled) return;
    say('', false);
    if (!validate()) return;
    const f = form.elements;
    if (f.website.value) { done(); return; }   // honeypot tripped: pretend success
    if (siteKey && !token) { say('Please complete the "are you human" check first.', true); return; }

    send.disabled = true;
    say('Sending ...', false);
    try {
      await deliver({
        topic: f.topic.value || 'Hello',
        name: f.name.value.trim(),
        email: f.email.value.trim(),
        message: f.message.value.trim(),
      });
      done();
    } catch {
      send.disabled = false;
      resetCheck();
      say('Hmm, that did not go through. Please try again in a moment.' + orEmail(), true);
    }
  });

  form.addEventListener('input', () => { if (note.classList.contains('bad')) say(defaultNote, false); });
})();
