/* ==========================================================================
   Cloudflare Worker for the schwwaaa contact form.
   GitHub Pages cannot run server code, so this does the part that must be
   private: it asks Cloudflare whether the Turnstile token is genuine, and only
   then saves the message to the Google Form. Setup steps: ../CONTACT.md

   Required secret (Worker > Settings > Variables and Secrets):
     TURNSTILE_SECRET   the Turnstile widget's secret key
   No secrets belong in this file.
   ========================================================================== */
const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSev6QFhC28NCI8HGsEuKnCw_DWmiZBHrvsoRzMkidKssJRJ2g/formResponse';
const FIELDS = { name: 'entry.1580295316', email: 'entry.1382779836', message: 'entry.1740828291' };
const ORIGINS = ['https://schwwaaa.net', 'https://www.schwwaaa.net'];

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = { 'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0], Vary: 'Origin' };
    const reply = (status, text) => new Response(text, { status, headers });

    if (request.method !== 'POST') return reply(405, 'POST only');
    if (!ORIGINS.includes(origin)) return reply(403, 'Unknown origin');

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

    const saved = await fetch(FORM_URL, {
      method: 'POST',
      body: new URLSearchParams({
        [FIELDS.name]: name,
        [FIELDS.email]: email,
        [FIELDS.message]: `[${topic}]\n\n${message}`,
      }),
    });
    return saved.ok ? reply(200, 'Sent') : reply(502, 'Could not save the message');
  },
};
