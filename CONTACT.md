# Contact form

`/contact/` saves each message as a response in the **schwwaaa open contact** Google Form. The topic the visitor picks
goes in the `topic` question if its entry number is set (in both `site-config.js` and `workers/contact-form.js`).
Otherwise it is added to the top of the message, for example `[A project idea]`.

Settings are in [`site-config.js`](site-config.js) under `contact`.

## Reading messages

Open the form in Google Forms, then the **Responses** tab. For email alerts, turn on
**Responses → ⋮ → Get email notifications for new responses**.

## Turning on the Cloudflare check

Do this once the site is hosted on Cloudflare. The check is verified on the server by
[`workers/contact-form.js`](workers/contact-form.js), which runs at `/api/contact` as part of the same project.

1. Cloudflare dashboard → **Turnstile** → add a widget. Add the hostnames `schwwaaa.net` and your
   `...workers.dev` test address. Choose the **Managed** mode: Cloudflare decides whether a visitor must tick the box
   or passes automatically.
2. Open the **schwwaaa-website** project → **Settings → Variables and Secrets** (the runtime ones, not the build
   variables) → add a **secret** named `TURNSTILE_SECRET` with the widget's secret key. Never put it in a file here.
3. Put the widget's **site key** in `turnstileSiteKey` in `site-config.js`, then commit and push.
4. Send a test message and look for it in the form's responses.

Do step 2 before step 3, otherwise sending fails until the secret exists. While `turnstileSiteKey` is empty there is no
box, and the browser posts straight to Google.

**Still on GitHub Pages?** Leave `turnstileSiteKey` empty. GitHub Pages cannot run `/api/contact`, so sending would fail.

With the check on, the page also knows for certain whether a message was saved. Someone who already knows the Google
Form's ID could still post to it directly. To close that, make a new form, put its ID and entry numbers only in the
Worker, and clear `googleForm` in `site-config.js`. The ID is then only secret if the GitHub repository is private.

## If you change the form

Editing question wording is fine. Deleting and re-adding a question gives it a new `entry.` number. Find the numbers
with **⋮ → Get pre-filled link**, then update `site-config.js` and `workers/contact-form.js`. Keep the form accepting responses, with
no sign-in requirement and no questions marked required beyond these three. With the check off, the page **cannot tell**
if Google rejected a message, so send a test after any change.
