# Contact form

`/contact/` saves each message as a response in the **schwwaaa open contact** Google Form. The topic the visitor picks
is added to the top of the message, for example `[A project idea]`.

Settings are in [`site-config.js`](site-config.js) under `contact`.

## Reading messages

Open the form in Google Forms, then the **Responses** tab. For email alerts, turn on
**Responses → ⋮ → Get email notifications for new responses**.

## 1. Show the Cloudflare checkbox

1. In the Cloudflare dashboard, open **Turnstile** and add a widget.
2. Add the hostname `schwwaaa.net` (add `localhost` too if you want to preview locally). Choose the **Managed** mode.
   Cloudflare then decides whether a visitor must tick the box or passes automatically.
3. Copy the **site key** into `turnstileSiteKey`.

## 2. Enforce it (recommended)

The box alone only stops people and simple bots using the page. A bot can skip the page and post straight to Google.
Checking the box properly needs the **secret key** and a server, so use the small Worker in
[`workers/contact-form.js`](workers/contact-form.js):

1. Cloudflare dashboard → **Workers & Pages** → create a Worker, paste in that file, and deploy.
2. In the Worker's **Settings → Variables and Secrets**, add a secret named `TURNSTILE_SECRET` with the secret key.
3. Copy the Worker's `https://...workers.dev` address into `verifyEndpoint`.

With the Worker connected, the page also knows for certain whether a message was saved. Someone who already knows the
Google Form's ID could still post to it directly. To close that too, make a new form, put its ID and entry numbers only
in the Worker, and clear `googleForm` in `site-config.js`.

## If you change the form

Editing question wording is fine. Deleting and re-adding a question gives it a new `entry.` number. Find the numbers
with **⋮ → Get pre-filled link**, then update `site-config.js` and the Worker. Keep the form accepting responses, with
no sign-in requirement and no questions marked required beyond these three. Without the Worker, the page **cannot tell**
if Google rejected a message, so send a test after any change.
