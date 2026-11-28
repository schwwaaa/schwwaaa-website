/* ==========================================================================
   SCHWWAAA CATALOG — the one loader for products.json.
   products.json is the ONLY place products are defined. This file:
     - exposes window.SCHWWAAA_CATALOG.load() for any page (the shop uses it)
     - fills the home page cards   (element with data-render="home-cards")
     - fills the Products page     (elements with data-render="catalog-list" / "catalog-dir")
   Everything from the JSON is inserted as text, never HTML.
   ========================================================================== */
(() => {
  'use strict';

  // Site root = the folder this script lives in (works at /, /shop/, a local server, anywhere).
  const ROOT = new URL('.', document.currentScript.src).href;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  };

  const abs = path => { try { return new URL(String(path || ''), ROOT).href; } catch { return ''; } };
  const isExternal = url => { try { return new URL(url).host !== location.host; } catch { return false; } };

  // Only http(s) links are allowed from the JSON.
  const safeHref = path => {
    const u = abs(path);
    return /^https?:/i.test(u) ? u : '';
  };

  // External links always open in a new tab, with a screen-reader hint.
  const decorate = a => {
    if (!isExternal(a.href)) return a;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    const hint = el('span', 'sr-only', ' (opens in a new tab)');
    a.append(hint);
    return a;
  };

  let cache;
  const load = () => cache || (cache = fetch(ROOT + 'products.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => {
      const all = (Array.isArray(d.products) ? d.products : []).filter(p => p && p.id && p.name && p.hidden !== true);
      const projects = all.filter(p => p.kind !== 'merch');
      projects.forEach((p, i) => { p.channel = 'CH' + String(i + 1).padStart(2, '0'); });
      return { announcement: d.announcement || '', products: all, projects };
    }));

  window.SCHWWAAA_CATALOG = { ROOT, el, abs, safeHref, isExternal, decorate, load };

  /* ---------------- HOME: trading-card grid ---------------- */
  const homeCards = document.querySelector('[data-render="home-cards"]');
  if (homeCards) {
    load().then(({ projects }) => {
      homeCards.replaceChildren();
      projects.filter(p => p.home).forEach(p => {
        const href = safeHref(p.url);
        if (!href) return;
        const a = el('a', 'card' + (p.status === 'soon' ? ' soon' : ''));
        a.href = href;
        if (p.badge) a.append(el('span', 'sticker', String(p.badge).slice(0, 8)));
        const ch = el('span', 'ch'); ch.append(el('span', null, p.channel), el('span', null, '★'));
        const art = el('span', 'art'); const img = el('img'); img.src = abs(p.icon); img.alt = ''; art.append(img);
        a.append(ch, art, el('b', null, p.name));
        if (p.tagline) a.append(el('i', null, p.tagline));
        a.append(el('span', 'go', p.status === 'soon' ? 'under construction' : 'view project »'));
        decorate(a);
        homeCards.append(a);
      });
    }).catch(() => {
      homeCards.replaceChildren();
      const p = el('p', 'cards-fallback');
      p.append('The catalog could not load. ');
      const a = el('a', null, 'Browse all products'); a.href = ROOT + 'products/';
      p.append(a, '.');
      homeCards.append(p);
    });
  }

  /* ---------------- PRODUCTS PAGE: directory + detail entries ---------------- */
  const list = document.querySelector('[data-render="catalog-list"]');
  const dir = document.querySelector('[data-render="catalog-dir"]');
  if (list) {
    load().then(({ projects }) => {
      list.replaceChildren();
      if (dir) dir.replaceChildren();
      document.querySelectorAll('[data-render="catalog-count"]').forEach(n => { n.textContent = String(projects.length); });

      projects.forEach(p => {
        const soon = p.status === 'soon';
        const href = safeHref(p.url);

        if (dir) {
          const li = el('li'); const a = el('a'); a.href = '#' + p.id;
          const im = el('img'); im.src = abs(p.icon); im.alt = '';
          a.append(im, p.name); li.append(a); dir.append(li);
        }

        const art = el('article', 'detail'); art.id = p.id;
        const head = el('header');
        const im = el('img'); im.src = abs(p.icon); im.alt = '';
        const title = el('div'); title.append(el('span', 'chan', p.channel), el('h2', null, p.name));
        head.append(im, title, el('span', 'status', p.statusLabel || (soon ? 'soon' : 'on air')));

        const body = el('div', 'body');
        body.append(el('p', null, p.description || p.tagline || ''));
        if (Array.isArray(p.points) && p.points.length) {
          const ul = el('ul'); p.points.forEach(t => ul.append(el('li', null, t))); body.append(ul);
        }

        const foot = el('footer');
        (Array.isArray(p.tags) ? p.tags : []).forEach(t => foot.append(el('span', 'tag', t)));
        const btns = el('span', 'btns');
        if (href) {
          const go = el('a', 'play-btn' + (soon ? ' dig' : ''), soon ? '⚒ UNDER CONSTRUCTION' : '▶ VIEW PROJECT');
          go.href = href; decorate(go); btns.append(go);
        }
        if (p.shop && !soon) {
          const buy = el('a', 'play-btn buy', '🛒 BUY');
          buy.href = ROOT + 'shop/#' + encodeURIComponent(p.id);
          buy.setAttribute('aria-label', 'Buy ' + p.name + ' in the shop');
          btns.append(buy);
        }
        foot.append(btns);
        art.append(head, body, foot);
        list.append(art);
      });

      // If the visitor arrived at /products/#some-id, jump there now that it exists.
      const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView();
    }).catch(() => {
      list.replaceChildren(el('p', 'cards-fallback', 'The catalog could not load. Please refresh the page.'));
    });
  }
})();
