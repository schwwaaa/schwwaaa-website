/* ==========================================================================
   SCHWWAAA PRODUCTS — sorts products.json onto four shelves.
     the goods     anything with a `shop` block (software for sale, merch)
     free to use   projects marked "free": true
     more projects every other live project
     in the lab    projects with "status": "soon"
   No build step, no framework, no CMS. Edit products.json, push, done.
   Everything from the JSON is inserted as text (never HTML) and checkout
   links must be https:, so a typo in the JSON cannot break or hijack the page.
   ========================================================================== */
(() => {
  'use strict';

  const C = window.SCHWWAAA_CATALOG;
  const status = document.getElementById('shop-status');
  const filters = document.getElementById('shop-filters');
  const announce = document.getElementById('shop-announce');
  if (!status) return;
  const FAILED = 'The shelves could not be loaded. Please refresh, or try again in a bit.';
  if (!C) { status.textContent = FAILED; return; }
  const { el } = C;

  const shelves = [...document.querySelectorAll('[data-shelf]')];
  const FILTERS = [['all', 'EVERYTHING'], ['software', 'SOFTWARE'], ['merch', 'MERCH'], ['free', 'FREE']];

  const money = value => {
    if (typeof value === 'number' && isFinite(value)) {
      return '$' + (Number.isInteger(value) ? value : value.toFixed(2));
    }
    return String(value ?? '').trim();   // e.g. "pay what you want", "$5+"
  };

  const safeUrl = raw => {
    try {
      const u = new URL(String(raw || ''), location.href);
      return u.protocol === 'https:' ? u.href : '';
    } catch { return ''; }
  };

  // Images are paths from the site root (e.g. "products/images/tee.jpg") or https URLs.
  // Anything else falls back to the glyph.
  const safeImage = raw => {
    if (!raw) return '';
    const u = C.abs(raw);
    return /^https?:/i.test(u) ? u : '';
  };

  const providerOf = url => {
    try {
      const h = new URL(url).hostname;
      if (/(^|\.)stripe\.com$/.test(h)) return 'STRIPE';
      if (/(^|\.)polar\.sh$/.test(h)) return 'POLAR';
    } catch { /* ignore */ }
    return '';
  };

  const isProject = p => p.kind !== 'merch';
  const list = v => (Array.isArray(v) ? v : []);

  // Which shelf an entry sits on. Returns '' for merch with nothing to sell.
  const shelfOf = p => {
    if (isProject(p) && p.status === 'soon') return 'lab';
    if (p.shop) return 'goods';
    if (!isProject(p)) return '';
    return p.free === true ? 'free' : 'more';
  };

  function glyph(icon) {
    const g = el('span', 'item-glyph', icon || '✳');
    g.setAttribute('aria-hidden', 'true');
    return g;
  }

  // A link to the project's own site (or any other page). C.decorate adds new-tab handling.
  function link(cls, text, url, label) {
    const a = el('a', cls, text);
    a.href = url;
    if (label) a.setAttribute('aria-label', label);
    C.decorate(a);
    if (label && a.target) a.setAttribute('aria-label', label + ' (opens in a new tab)');
    return a;
  }

  // The long write-up: description, bullet points and tags.
  function writeUp(p) {
    const box = el('div', 'item-more');
    if (p.statusLabel) box.append(el('span', 'item-status', p.statusLabel));
    if (p.description) box.append(el('p', null, p.description));
    if (list(p.points).length) {
      const ul = el('ul'); p.points.forEach(t => ul.append(el('li', null, t))); box.append(ul);
    }
    if (list(p.tags).length) {
      const tags = el('p', 'item-tags');
      p.tags.forEach(t => tags.append(el('span', 'tag', t)));
      box.append(tags);
    }
    return box;
  }

  function buildCard(p, shelf) {
    const s = p.shop || {};
    const project = isProject(p);
    const selling = shelf === 'goods';
    const buyUrl = selling ? safeUrl(s.buyUrl) : '';
    let state = String(s.status || 'available').toLowerCase();
    if (selling && state === 'available' && !buyUrl) state = 'soon';
    const siteUrl = project ? C.safeHref(p.url) : '';

    const card = el('article', 'item');
    card.id = p.id;
    card.dataset.state = state;
    const kinds = [project ? 'software' : 'merch'];
    if (project && p.free === true) kinds.push('free');
    card.dataset.kinds = kinds.join(' ');

    const art = el('div', 'item-art');
    const src = safeImage(s.image || (project ? p.icon : ''));
    if (src) {
      const im = el('img');
      im.src = src;
      im.alt = '';
      im.loading = 'lazy';
      im.addEventListener('error', () => { im.remove(); art.append(glyph(s.icon)); });
      art.append(im);
    } else {
      art.append(glyph(s.icon));
    }
    card.append(art);

    const sticker = s.badge || p.badge;
    if (selling && state === 'soldout') card.append(el('span', 'item-sticker out', 'SOLD OUT'));
    else if (sticker) card.append(el('span', 'item-sticker', String(sticker).slice(0, 10)));

    const body = el('div', 'item-body');
    if (p.channel) body.append(el('span', 'item-chan', p.channel));
    body.append(el('h3', 'item-name', p.name));

    if (selling) {
      const digital = String(s.type || (project ? 'digital' : 'physical')).toLowerCase() === 'digital';
      const tags = el('p', 'item-tags');
      tags.append(el('span', 'tag', digital ? '⬇ INSTANT DOWNLOAD' : '📦 SHIPS TO YOU'));
      list(s.details).slice(0, 3).forEach(d => tags.append(el('span', 'tag', String(d))));
      body.append(tags);
    }
    const firstSentence = String(p.description || '').split(/(?<=[.!?])\s/)[0];
    const blurb = s.blurb || p.tagline || firstSentence;
    // A blurb borrowed from the description is hidden once the full write-up is open.
    const borrowed = !s.blurb && !p.tagline;
    if (blurb) body.append(el('p', 'item-blurb' + (borrowed ? ' borrowed' : ''), blurb));

    const foot = el('div', 'item-foot');
    if (selling) {
      foot.append(el('span', 'item-price', money(s.price)));
      if (state === 'available') {
        const a = el('a', 'play-btn item-buy', '▶ BUY NOW');
        a.href = buyUrl;
        a.setAttribute('aria-label', `Buy ${p.name} for ${money(s.price)} (opens in a new tab)`);
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        foot.append(a);
      } else {
        const off = el('span', 'play-btn item-buy off', state === 'soldout' ? 'SOLD OUT' : 'COMING SOON');
        off.setAttribute('aria-disabled', 'true');
        foot.append(off);
      }
    } else {
      if (shelf === 'free') foot.append(el('span', 'item-price', 'FREE'));
      if (siteUrl) foot.append(link('play-btn item-buy', shelf === 'free' ? '▶ OPEN' : '▶ VISIT', siteUrl, (shelf === 'free' ? 'Open ' : 'Visit ') + p.name));
    }
    body.append(foot);

    const prov = selling && state === 'available' ? providerOf(buyUrl) : '';
    if (prov) body.append(el('p', 'item-prov', `secure checkout · ${prov}`));

    if (project) {
      const links = el('div', 'item-links');
      const toggle = el('button', 'item-toggle', 'Details +');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', p.id + '-more');
      toggle.setAttribute('aria-label', 'Details about ' + p.name);
      // Free/visit cards have room beside their button; priced cards use a second row.
      (selling ? links : foot).append(toggle);
      if (selling && siteUrl) links.append(link('item-learn', 'Visit site ↗', siteUrl, 'Visit the ' + p.name + ' site'));
      if (links.childElementCount) body.append(links);
      const more = writeUp(p);
      more.id = p.id + '-more';
      more.hidden = true;
      body.append(more);
      toggle.addEventListener('click', () => {
        const open = more.hidden;
        setOpen(card, open);
        remember(open ? p.id : '');
        if (open) card.scrollIntoView({ block: 'nearest' });
      });
    }
    card.append(body);
    return card;
  }

  function setOpen(card, open) {
    const toggle = card.querySelector('.item-toggle');
    if (!toggle) return;
    card.classList.toggle('open', open);
    card.querySelector('.item-more').hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close −' : 'Details +';
  }

  // Unreleased projects: a compact row that opens to the write-up.
  function buildLabRow(p) {
    const row = el('details', 'lab-item');
    row.id = p.id;
    row.dataset.kinds = p.free === true ? 'software free' : 'software';
    const head = el('summary');
    const im = el('img'); im.src = C.abs(p.icon); im.alt = ''; im.loading = 'lazy';
    const name = el('span', 'lab-name');
    name.append(el('span', 'item-chan', p.channel), el('b', null, p.name));
    head.append(im, name, el('span', 'item-status', p.statusLabel || 'soon'));
    const more = writeUp({ ...p, statusLabel: '' });
    const url = C.safeHref(p.url);
    if (url) more.append(link('play-btn dig', '⚒ UNDER CONSTRUCTION', url, p.name + ' is under construction'));
    row.append(head, more);
    return row;
  }

  // The address bar mirrors what is open, so any view can be shared.
  const remember = hash => {
    try { history.replaceState(null, '', hash ? '#' + encodeURIComponent(hash) : location.pathname + location.search); } catch { /* ignore */ }
  };

  function applyFilter(kind) {
    shelves.forEach(shelf => {
      const entries = [...shelf.querySelectorAll('.item, .lab-item')];
      let shown = 0;
      entries.forEach(n => {
        const on = kind === 'all' || n.dataset.kinds.split(' ').includes(kind);
        n.hidden = !on;
        if (on) shown++;
      });
      shelf.hidden = shown === 0;
      shelf.querySelector('.shop-count').textContent = `${shown} ${shown === 1 ? 'item' : 'items'}`;
    });
    filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === kind)));
  }

  // /products/#videobeaux opens that entry; /products/#free (etc.) applies a filter.
  function followHash() {
    let hash = '';
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch { /* malformed hash */ }
    const target = hash && document.querySelector('[data-shelf] [id="' + CSS.escape(hash) + '"]');
    const isFilter = !target && !!filters.querySelector('[data-kind="' + CSS.escape(hash) + '"]');
    applyFilter(isFilter ? hash : 'all');
    if (!target) return;
    if (target.matches('details')) target.open = true; else setOpen(target, true);
    target.classList.add('target');
    requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
  }

  function render({ announcement, products }) {
    shelves.forEach(shelf => shelf.querySelector('.shop-grid, .lab-list').replaceChildren());
    let total = 0;
    products.forEach(p => {
      const name = shelfOf(p);
      if (!name) return;
      const box = document.querySelector(`[data-shelf="${name}"] > div`);
      box.append(name === 'lab' ? buildLabRow(p) : buildCard(p, name));
      total++;
    });
    if (!total) { status.textContent = 'The shelves are empty right now. Check back soon!'; return; }
    status.hidden = true;

    if (announcement) { announce.textContent = String(announcement); announce.hidden = false; }

    // A filter button only appears if something would be behind it.
    filters.replaceChildren();
    FILTERS.forEach(([kind, text]) => {
      if (kind !== 'all' && !document.querySelector(`[data-shelf] [data-kinds~="${kind}"]`)) return;
      const b = el('button', 'chip', text);
      b.type = 'button';
      b.dataset.kind = kind;
      b.addEventListener('click', () => { applyFilter(kind); remember(kind === 'all' ? '' : kind); });
      filters.append(b);
    });
    filters.hidden = false;

    followHash();
    window.addEventListener('hashchange', followHash);
  }

  C.load().then(render).catch(() => { status.hidden = false; status.textContent = FAILED; });
})();
