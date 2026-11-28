/* ==========================================================================
   SCHWWAAA SHOP — renders products.json into the storefront.
   No build step, no framework, no CMS. Edit products.json, push, done.
   Everything from the JSON is inserted as text (never HTML) and checkout
   links must be https:, so a typo in the JSON cannot break or hijack the page.
   ========================================================================== */
(() => {
  'use strict';

  const grid = document.getElementById('shop-grid');
  const filters = document.getElementById('shop-filters');
  const status = document.getElementById('shop-status');
  const count = document.getElementById('shop-count');
  const announce = document.getElementById('shop-announce');
  if (!grid) return;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  };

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

  // Images are paths from the site root (e.g. "shop/images/tee.jpg") or https URLs.
  // Anything else falls back to the glyph.
  const safeImage = raw => {
    if (!raw) return '';
    const u = window.SCHWWAAA_CATALOG.abs(raw);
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


  // A product shows in the shop when it has a `shop` block. Projects reuse their own name,
  // icon and tagline, so nothing is typed twice. Merch has only a `shop` block.
  function toShopItem(p) {
    const s = p.shop;
    if (!s) return null;
    const isProject = p.kind !== 'merch';
    const firstSentence = String(p.description || '').split(/(?<=[.!?])\s/)[0];
    return {
      id: p.id,
      name: p.name,
      category: s.category || (isProject ? 'software' : 'other'),
      type: s.type || (isProject ? 'digital' : 'physical'),
      price: s.price,
      blurb: s.blurb || p.tagline || firstSentence,
      image: s.image || (isProject ? p.icon : ''),
      icon: s.icon,
      badge: s.badge,
      details: s.details,
      status: s.status,
      buyUrl: s.buyUrl,
      learnUrl: isProject && p.status !== 'soon' ? p.url : '',
    };
  }

  const label = s => String(s || 'other').trim().toLowerCase();

  function buildCard(p, i) {
    const url = safeUrl(p.buyUrl);
    let state = String(p.status || 'available').toLowerCase();
    if (state === 'available' && !url) state = 'soon';
    const digital = String(p.type || '').toLowerCase() === 'digital';

    const card = el('article', 'item');
    card.id = p.id;
    card.dataset.category = label(p.category);
    card.dataset.state = state;
    card.style.setProperty('--n', i);

    const art = el('div', 'item-art');
    const img = safeImage(p.image);
    if (img) {
      const im = el('img');
      im.src = img;
      im.alt = '';
      im.loading = 'lazy';
      im.addEventListener('error', () => { im.remove(); art.append(glyph(p)); });
      art.append(im);
    } else {
      art.append(glyph(p));
    }
    card.append(art);

    if (state === 'soldout') card.append(el('span', 'item-sticker out', 'SOLD OUT'));
    else if (p.badge) card.append(el('span', 'item-sticker', String(p.badge).slice(0, 10)));

    const body = el('div', 'item-body');
    body.append(el('h3', 'item-name', p.name || 'Untitled'));
    const tags = el('p', 'item-tags');
    tags.append(el('span', 'tag', digital ? '⬇ INSTANT DOWNLOAD' : '📦 SHIPS TO YOU'));
    (Array.isArray(p.details) ? p.details : []).slice(0, 3).forEach(d => tags.append(el('span', 'tag', String(d))));
    body.append(tags);
    if (p.blurb) body.append(el('p', 'item-blurb', p.blurb));

    const foot = el('div', 'item-foot');
    foot.append(el('span', 'item-price', money(p.price)));
    let btn;
    if (state === 'available') {
      btn = el('a', 'play-btn item-buy', '▶ BUY NOW');
      btn.href = url;
      btn.rel = 'noopener noreferrer';
      btn.setAttribute('aria-label', `Buy ${p.name || 'item'} for ${money(p.price)}`);
    } else {
      btn = el('span', 'play-btn item-buy off', state === 'soldout' ? 'SOLD OUT' : 'COMING SOON');
      btn.setAttribute('aria-disabled', 'true');
    }
    foot.append(btn);
    body.append(foot);

    const learn = safeUrl(p.learnUrl);
    if (learn) {
      const l = el('a', 'item-learn', 'Learn more about ' + p.name);
      l.href = learn;
      body.append(C.decorate(l));
    }

    const prov = state === 'available' ? providerOf(url) : '';
    if (prov) body.append(el('p', 'item-prov', `secure checkout · ${prov}`));
    card.append(body);
    return card;
  }

  function glyph(p) {
    const g = el('span', 'item-glyph', p.icon || '✳');
    g.setAttribute('aria-hidden', 'true');
    return g;
  }

  function applyFilter(cat) {
    let shown = 0;
    grid.querySelectorAll('.item').forEach(c => {
      const on = cat === 'all' || c.dataset.category === cat;
      c.hidden = !on;
      if (on) shown++;
    });
    filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
    count.textContent = `${shown} ${shown === 1 ? 'item' : 'items'}`;
    try { history.replaceState(null, '', cat === 'all' ? location.pathname + location.search : '#' + cat); } catch { /* ignore */ }
  }

  function render(data) {
    const products = (Array.isArray(data.products) ? data.products : []).filter(p => p && p.name && p.hidden !== true);
    grid.replaceChildren();
    if (!products.length) {
      grid.append(el('p', 'shop-status', 'The shelves are empty right now. Check back soon!'));
      return;
    }
    products.forEach((p, i) => grid.append(buildCard(p, i)));

    if (data.announcement) { announce.textContent = String(data.announcement); announce.hidden = false; }

    // Filter chips are generated from whatever categories exist in the JSON.
    const cats = [...new Set(products.map(p => label(p.category)))];
    if (cats.length > 1) {
      filters.replaceChildren();
      ['all', ...cats].forEach(c => {
        const b = el('button', 'chip', c.toUpperCase());
        b.type = 'button';
        b.dataset.cat = c;
        b.addEventListener('click', () => applyFilter(c));
        filters.append(b);
      });
      filters.hidden = false;
    }
    const start = decodeURIComponent(location.hash.slice(1));
    const target = start && grid.querySelector('.item[id="' + CSS.escape(start) + '"]');
    applyFilter(cats.includes(start.toLowerCase()) ? start.toLowerCase() : 'all');
    if (target) {                       // /shop/#videobeaux scrolls to and highlights that item
      target.classList.add('target');
      requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
    }
  }

  const C = window.SCHWWAAA_CATALOG;
  if (!C) { if (status) status.textContent = 'The store could not load its inventory. Please refresh.'; return; }
  C.load().then(data => render({ announcement: data.announcement, products: data.products.map(toShopItem).filter(Boolean) }))
    .catch(() => {
      if (status) status.textContent = 'The store could not load its inventory. Please refresh, or try again in a bit.';
    });
})();
