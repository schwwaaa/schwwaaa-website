/* ==========================================================================
   The only server code on schwwaaa.net. Cloudflare serves the site's files
   directly and runs this for /api/*. It asks Cloudflare whether the Turnstile
   token from the contact form is genuine, and only then saves the message to
   the Google Form. Setup steps: ../CONTACT.md

   Required secret (project > Settings > Variables and Secrets):
     TURNSTILE_SECRET   the Turnstile widget's secret key
   No secrets belong in this file.
   ========================================================================== */
const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSev6QFhC28NCI8HGsEuKnCw_DWmiZBHrvsoRzMkidKssJRJ2g/formResponse';
// topic: entry number of the "What's this about?" question. Empty = write it atop the message.
const FIELDS = { name: 'entry.1580295316', email: 'entry.1382779836', message: 'entry.1740828291', topic: 'entry.1620273792' };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/contact') return env.ASSETS.fetch(request);

    const reply = (status, text) => new Response(text, { status, headers: { 'Cache-Control': 'no-store' } });
    if (request.method !== 'POST') return reply(405, 'POST only');
    // Only this site's own pages may use it (works on schwwaaa.net and on test addresses alike).
    if (request.headers.get('Origin') !== url.origin) return reply(403, 'Unknown origin');
    if (!env.TURNSTILE_SECRET) return reply(500, 'TURNSTILE_SECRET is not set');

    let data;
    try { data = await request.formData(); } catch { return reply(400, 'Bad request'); }
    const get = (key, max) => String(data.get(key) || '').trim().slice(0, max);
    const name = get('name', 200);
    const email = get('email', 200);
    const topic = get('topic', 80) || 'Hello';
    const message = get('message', 5000);
    const token = get('token', 2048);
    if (!name || !email.includes('@') || !message || !token) return reply(400, 'Missing fields');

    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
        remoteip: request.headers.get('CF-Connecting-IP') || '',
      }),
    });
    const result = await check.json();
    if (!result.success) return reply(403, 'Human check failed');

    const answers = {
      [FIELDS.name]: name,
      [FIELDS.email]: email,
      [FIELDS.message]: FIELDS.topic ? message : `[${topic}]\n\n${message}`,
    };
    if (FIELDS.topic) answers[FIELDS.topic] = topic;
    const saved = await fetch(FORM_URL, { method: 'POST', body: new URLSearchParams(answers) });
    return saved.ok ? reply(200, 'Sent') : reply(502, 'Could not save the message');
  },
};
