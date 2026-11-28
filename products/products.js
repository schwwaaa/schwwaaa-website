/* ==========================================================================
   SCHWWAAA PRODUCTS — builds the Products page from products.json.
     featured   anything marked "featured": true (always on show)
     software   paid and other non-free projects, including ones still in the lab
     freeware   projects marked "free": true
     merch      entries with "kind": "merch"
     releases   entries with "category": "releases" (tapes, discs)
     rares      entries with "category": "rares"
   Each category is an endlessly looping row of three that can be opened into a
   grid. Choosing a category shows just that box, opened. Searching or choosing
   tags replaces the categories with one A-to-Z grid of matches.
   No build step, no framework, no CMS. Edit products.json, push, done.
   Everything from the JSON is inserted as text (never HTML) and checkout
   links must be https:, so a typo in the JSON cannot break or hijack the page.
   ========================================================================== */
(() => {
  'use strict';

  const C = window.SCHWWAAA_CATALOG;
  const $ = id => document.getElementById(id);
  const status = $('shop-status');
  if (!status) return;
  const FAILED = 'The shelves could not be loaded. Please refresh, or try again in a bit.';
  if (!C) { status.textContent = FAILED; return; }
  const { el } = C;

  const CATEGORIES = [['software', 'SOFTWARE'], ['freeware', 'FREEWARE'], ['merch', 'MERCH'], ['releases', 'RELEASES'], ['rares', 'RARES']];
  const ALIASES = { free: 'freeware' };   // old shared links

  // Button artwork: one little object per category (our own markup, not from the JSON).
  const svg = body => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" stroke="#333366" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const ICONS = {
    '': svg('<circle cx="13" cy="13" r="8" fill="#FF6666"/><rect x="28" y="6" width="14" height="14" rx="3" fill="#FFCC33"/><path d="M13 27 L22 43 H4 Z" fill="#6666FF"/><path d="M35 26 L38 32 L45 33 L40 38 L41 45 L35 41 L29 45 L30 38 L25 33 L32 32 Z" fill="#FF99CC"/>'),
    software: svg('<path d="M6 9 Q6 6 9 6 H35 L42 13 V39 Q42 42 39 42 H9 Q6 42 6 39 Z" fill="#6666FF"/><rect x="14" y="6" width="18" height="12" fill="#FFFFFF"/><path d="M26 10 V14"/><rect x="12" y="26" width="24" height="16" fill="#FFCC33"/><path d="M17 32 H31 M17 37 H27"/>'),
    freeware: svg('<rect x="8" y="22" width="32" height="21" rx="2" fill="#33CCCC"/><rect x="5" y="14" width="38" height="10" rx="2" fill="#FFCC33"/><path d="M24 14 V43" stroke="#FF6666" stroke-width="6"/><path d="M24 14 C14 14 11 4 17 4 C22 4 24 9 24 14 C24 9 26 4 31 4 C37 4 34 14 24 14 Z" fill="#FF6666"/>'),
    merch: svg('<path d="M17 6 Q24 13 31 6 L44 13 L39 23 L34 21 V42 H14 V21 L9 23 L4 13 Z" fill="#33CCCC"/><path d="M24 22 L26.5 27 L32 28 L28 32 L29 37.5 L24 35 L19 37.5 L20 32 L16 28 L21.5 27 Z" fill="#FFCC33" stroke-width="2"/>'),
    releases: svg('<circle cx="24" cy="24" r="20" fill="#CCFFFF"/><path d="M24 4 A20 20 0 0 1 44 24 H24 Z" fill="#FF99CC"/><path d="M24 44 A20 20 0 0 1 4 24 H24 Z" fill="#FFCC33"/><circle cx="24" cy="24" r="7" fill="#FFFFFF"/><circle cx="24" cy="24" r="1" fill="#333366"/>'),
    rares: svg('<path d="M13 9 H35 L44 20 L24 43 L4 20 Z" fill="#33CCCC"/><path d="M4 20 H44 M13 9 L18 20 L24 43 L30 20 L35 9 M18 20 L24 9 L30 20" fill="none" stroke-width="2"/><path d="M41 2 L43 7 L47 8 L43 10 L41 15 L39 10 L35 8 L39 7 Z" fill="#FFCC33" stroke-width="2"/>')
  };

  const finder = $('finder');
  const search = $('finder-q');
  const chips = $('shop-filters');
  const tagToggle = $('tag-toggle');
  const tagPanel = $('tag-panel');
  const active = $('finder-active');
  const results = $('shop-results');
  const grid = $('results-grid');

  let items = [];                                   // everything that can be shown
  const state = { category: '', tags: new Set(), name: '' };  // the search text lives in the input
  const rails = [];

  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const list = v => (Array.isArray(v) ? v : []);
  const isProject = p => p.kind !== 'merch';
  const tagsOf = p => list(p.tags).map(t => String(t).trim().toLowerCase()).filter(Boolean);
  // Lower-case words separated by single spaces, so "ai" does not match "mail".
  const words = text => ' ' + String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

  const money = value => {
    if (typeof value === 'number' && isFinite(value)) {
      return '$' + (Number.isInteger(value) ? value : value.toFixed(2));
    }
    return String(value ?? '').trim();   // e.g. "pay what you want", "$5+"
  };

  const safeUrl = raw => {
    if (!raw) return '';
    try {
      const u = new URL(String(raw), location.href);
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

  // Which category an entry belongs to. Returns '' for merch with nothing to sell.
  const categoryOf = p => {
    if (!isProject(p) && !p.shop) return '';
    if (CATEGORIES.some(([key]) => key === p.category)) return p.category;
    if (!isProject(p)) return 'merch';
    return p.free === true && !p.shop && p.status !== 'soon' ? 'freeware' : 'software';
  };

  /* ---------------- one card ---------------- */

  function glyph(icon) {
    const g = el('span', 'item-glyph', icon || '✳');
    g.setAttribute('aria-hidden', 'true');
    return g;
  }

  // A button-shaped link. Without a URL it is shown greyed out, so the row keeps its shape.
  function action(cls, text, url, label, newTab) {
    if (!url) {
      const off = el('span', 'play-btn item-btn off ' + cls, text);
      off.setAttribute('aria-disabled', 'true');
      return off;
    }
    const a = el('a', 'play-btn item-btn ' + cls, text);
    a.href = url;
    if (newTab || C.isExternal(url)) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', label + ' (opens in a new tab)');
    } else {
      a.setAttribute('aria-label', label);
    }
    return a;
  }

  function actions(p, foot) {
    const s = p.shop || {};
    const project = isProject(p);
    const buyUrl = safeUrl(s.buyUrl);
    let stock = String(s.status || 'available').toLowerCase();
    if (stock === 'available' && !buyUrl) stock = 'soon';
    const siteUrl = project ? C.safeHref(p.url) : '';

    // Anything sold, and every project that is not free, gets the same buttons.
    const paid = !!p.shop || (project && p.free !== true);

    if (paid) {
      if (!project && money(s.price)) foot.append(el('span', 'item-price', money(s.price)));
      const soldOut = stock === 'soldout';
      foot.append(action('buy', soldOut ? 'Sold Out' : stock === 'available' ? '▶ Buy It' : 'Buy It · Soon',
        stock === 'available' ? buyUrl : '', 'Buy ' + p.name, true));
      if (project) {
        const tryUrl = safeUrl(p.tryUrl);
        foot.append(action('alt', tryUrl ? 'Try It' : 'Try It · Soon', tryUrl, 'Try ' + p.name, true));
        if (siteUrl) foot.append(action('site wide', 'Product Page ↗', siteUrl, p.name + ' product page', true));
      }
    } else if (siteUrl && p.status === 'soon') {
      foot.append(action('dig', '⚒ UNDER CONSTRUCTION', siteUrl, p.name + ' is under construction'));
    } else if (siteUrl) {
      foot.append(action('buy', '▶ OPEN', siteUrl, 'Open ' + p.name));
    }
    return stock === 'available' && p.shop ? providerOf(buyUrl) : '';
  }

  // The long write-up: description, bullet points and tags (each tag searches for itself).
  function writeUp(p) {
    const box = el('div', 'item-more');
    if (p.description) box.append(el('p', null, p.description));
    if (list(p.points).length) {
      const ul = el('ul'); p.points.forEach(t => ul.append(el('li', null, t))); box.append(ul);
    }
    if (tagsOf(p).length) {
      const tags = el('p', 'item-tags');
      tagsOf(p).forEach(t => {
        const b = el('button', 'tag', '#' + t);
        b.type = 'button';
        b.setAttribute('aria-label', 'Show everything tagged ' + t);
        b.addEventListener('click', () => showTag(t));
        tags.append(b);
      });
      box.append(tags);
    }
    return box;
  }

  let serial = 0;
  function buildCard(p, position) {
    const s = p.shop || {};
    const project = isProject(p);
    const stock = String(s.status || '').toLowerCase();

    const card = el('article', 'item');
    card.dataset.id = p.id;
    card.dataset.tint = position % 6;
    card.dataset.state = stock || 'available';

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
    if (stock === 'soldout') card.append(el('span', 'item-sticker out', 'SOLD OUT'));
    else if (project && p.status === 'soon') card.append(el('span', 'item-sticker lab', 'IN THE LAB'));
    else if (sticker) card.append(el('span', 'item-sticker', String(sticker).slice(0, 10)));

    const body = el('div', 'item-body');
    body.append(el('h3', 'item-name', p.name));

    const firstSentence = String(p.description || '').split(/(?<=[.!?])\s/)[0];
    const blurb = s.blurb || p.tagline || firstSentence;
    // A blurb borrowed from the description is hidden once the full write-up is open.
    const borrowed = !s.blurb && !p.tagline;
    if (blurb) body.append(el('p', 'item-blurb' + (borrowed ? ' borrowed' : ''), blurb));
    if (!project && list(s.details).length) {
      const facts = el('p', 'item-tags');
      s.details.slice(0, 3).forEach(d => facts.append(el('span', 'tag', String(d))));
      body.append(facts);
    }

    const foot = el('div', 'item-foot');
    const provider = actions(p, foot);
    body.append(foot);
    if (provider) body.append(el('p', 'item-prov', `secure checkout · ${provider}`));

    if (project || p.description) {
      const toggle = el('button', 'item-toggle', 'Details +');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'false');
      const more = writeUp(p);
      more.id = `more-${++serial}`;
      more.hidden = true;
      toggle.setAttribute('aria-controls', more.id);
      toggle.addEventListener('click', () => {
        const open = more.hidden;
        setOpen(card, open);
        remember(open ? encodeURIComponent(p.id) : currentHash());
      });
      // A second close button at the bottom, so nobody has to scroll back up.
      const close = el('button', 'item-toggle', 'Close −');
      close.type = 'button';
      close.addEventListener('click', () => {
        setOpen(card, false);
        remember(currentHash());
        toggle.focus({ preventScroll: true });
        card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
      more.append(close);
      card.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || more.hidden) return;
        setOpen(card, false);
        remember(currentHash());
        toggle.focus();
      });
      body.append(toggle, more);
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
    // While something is open, its neighbours keep their own height.
    const row = card.parentElement;
    if (row) row.classList.toggle('has-open', !!row.querySelector('.item.open'));
  }

  /* ---------------- a shelf: looping row + arrows + expand caret ----------------
     The row has no end. Instead of cloning cards, cards that are out of sight are
     moved from one end of the row to the other and the scroll position is adjusted
     to match, so nothing visibly jumps and an opened card stays open. */

  function buildShelf(section, products, label) {
    section.querySelector('.shop-count').textContent = `${products.length} ${products.length === 1 ? 'item' : 'items'}`;
    const rail = el('div', 'rail');
    const track = el('div', 'track');
    track.id = section.dataset.shelf + '-track';
    const cards = products.map(buildCard);
    track.append(...cards);

    const arrow = (cls, text, name) => {
      const b = el('button', 'rail-arrow ' + cls, text);
      b.type = 'button';
      b.setAttribute('aria-label', `${name} ${label}`);
      b.setAttribute('aria-controls', track.id);
      return b;
    };
    const prev = arrow('prev', '‹', 'Previous');
    const next = arrow('next', '›', 'Next');

    // Sizes right now: distance between cards, how many fit whole, how many are at least partly visible.
    const measure = () => {
      const css = getComputedStyle(track);
      const gap = parseFloat(css.columnGap) || 0;
      const step = track.firstElementChild.offsetWidth + gap;
      const room = track.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
      const whole = Math.max(1, Math.floor((room + gap) / step + 0.01));
      const seen = Math.max(whole, Math.ceil(room / step - 0.05));
      return { step, whole, spare: cards.length - seen, index: Math.round(track.scrollLeft / step) };
    };
    const looping = () => !section.classList.contains('expanded') && track.clientWidth > 0 &&
      track.scrollWidth - track.clientWidth > 4;

    // Put the card now at position `index` at position `want`, without it moving on screen.
    const shift = (index, want, step) => {
      for (let n = index; n < want; n++) track.prepend(track.lastElementChild);
      for (let n = want; n < index; n++) track.append(track.firstElementChild);
      track.scrollLeft = want * step;
    };

    let moving = null;     // the arrow animation in progress
    let touching = false;
    let rest = 0;          // where the row last came to rest
    let timer;

    const finish = () => {
      if (!moving) return;
      cancelAnimationFrame(moving.frame);
      clearTimeout(moving.timeout);
      track.scrollLeft = moving.target;
      track.style.scrollSnapType = '';
      rest = track.scrollLeft;
      moving = null;
    };

    const page = direction => {
      finish();
      if (!looping()) return;
      const m = measure();
      track.style.scrollSnapType = 'none';
      let target;
      if (m.spare < 1) {                       // too few cards to rotate: flip to the other end
        target = direction > 0 && m.index < cards.length - 1 ? (m.index + 1) * m.step
          : direction < 0 && m.index > 0 ? (m.index - 1) * m.step
          : direction > 0 ? 0 : track.scrollWidth;
      } else {
        const move = Math.min(m.whole, m.spare);
        let index = Math.min(m.index, cards.length - 1);
        // Make sure enough cards are waiting on the side we are heading to.
        const want = direction > 0 ? Math.min(index, m.spare - move) : Math.max(index, move);
        if (want !== index) { shift(index, want, m.step); index = want; }
        target = (index + direction * move) * m.step;
      }
      target = Math.max(0, Math.min(target, track.scrollWidth - track.clientWidth));
      moving = { target };
      if (calm()) { finish(); return; }
      track.scrollTo({ left: target, behavior: 'smooth' });
      const watch = () => {
        if (!moving) return;
        if (Math.abs(track.scrollLeft - moving.target) < 1) finish();
        else moving.frame = requestAnimationFrame(watch);
      };
      moving.frame = requestAnimationFrame(watch);
      moving.timeout = setTimeout(finish, 900);
    };
    prev.addEventListener('click', () => page(-1));
    next.addEventListener('click', () => page(1));

    // After a swipe, line up spare cards so the next swipe has somewhere to go.
    const settle = () => {
      if (moving || touching || !looping()) return;
      const m = measure();
      if (m.spare < 1) return;
      const forward = track.scrollLeft >= rest;
      const index = Math.min(m.index, cards.length - 1);
      const want = m.spare > 1 ? Math.max(1, Math.min(index, m.spare - 1)) : forward ? 0 : 1;
      if (want !== index) {
        track.style.scrollSnapType = 'none';
        shift(index, want, m.step);
        track.style.scrollSnapType = '';
      }
      rest = track.scrollLeft;
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(settle, 160); };
    track.addEventListener('scroll', later, { passive: true });
    track.addEventListener('touchstart', () => { finish(); touching = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(type => track.addEventListener(type, () => { touching = false; later(); }, { passive: true }));

    const caret = el('button', 'rail-caret');
    caret.type = 'button';
    caret.setAttribute('aria-controls', track.id);

    let primed = false;
    const update = () => {
      if (!track.clientWidth) return;   // shelf is hidden right now
      const expanded = section.classList.contains('expanded');
      const overflow = track.scrollWidth - track.clientWidth > 4;
      // In the grid, the caret stays only if the row could not hold everything.
      const first = track.firstElementChild;
      const needed = expanded
        ? !!first && track.lastElementChild.offsetTop > first.offsetTop + 4
        : overflow;
      prev.hidden = next.hidden = expanded || !overflow;
      caret.hidden = !needed;
      // Once, so the very first swipe can also go backwards.
      if (!primed && overflow && !expanded) { primed = true; rest = -1; settle(); }
    };
    const expand = on => {
      finish();
      section.classList.toggle('expanded', on);
      caret.setAttribute('aria-expanded', String(on));
      const text = on ? `Collapse ${label} to one row` : `Show all ${label}`;
      caret.setAttribute('aria-label', text);
      caret.title = text;
      track.append(...cards);           // back to catalog order
      track.scrollLeft = 0;
      rest = 0;
      primed = false;
      update();
    };
    caret.addEventListener('click', () => {
      const on = !section.classList.contains('expanded');
      expand(on);
      if (!on && section.getBoundingClientRect().top < 0) section.scrollIntoView({ block: 'start' });
    });

    rail.append(prev, track, next);
    section.append(rail, caret);
    section.hidden = false;
    expand(false);
    if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(update)).observe(track);
    else window.addEventListener('resize', update);
    rails.push({ section, track, update, expand, chosen: false });
  }

  /* ---------------- search + filters ---------------- */

  // Searching or picking tags can cross categories, so only those swap in the A to Z grid.
  const filtering = () => !!(state.name || state.tags.size || words(search.value).trim());

  // The address bar mirrors what is open or filtered, so a view can be shared:
  //   #merch   #name=videobeaux   #search=glitch   #tag=video&tag=audio
  const currentHash = () => {
    if (state.name) return 'name=' + encodeURIComponent(state.name);
    const query = words(search.value).trim() ? search.value.trim() : '';
    if (!query && !state.tags.size) return state.category;
    const params = new URLSearchParams();
    if (query) params.set('search', query);
    state.tags.forEach(t => params.append('tag', t));
    if (state.category) params.set('category', state.category);
    return params.toString();
  };
  const remember = hash => {
    try { history.replaceState(null, '', hash ? '#' + hash : location.pathname + location.search); } catch { /* ignore */ }
  };

  const matches = (item, terms) =>
    state.name ? item.product.id === state.name :
      (!state.category || item.category === state.category) &&
      (!state.tags.size || item.tags.some(t => state.tags.has(t))) &&
      terms.every(t => item.text.includes(t));

  function apply() {
    const on = filtering();
    chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === state.category)));
    tagPanel.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(state.tags.has(b.dataset.tag))));
    // A category on its own keeps its box, opened up; the other boxes step aside.
    rails.forEach(r => {
      const key = r.section.dataset.shelf;
      if (key === 'featured') return;
      r.section.hidden = on || (!!state.category && key !== state.category);
      const chosen = !on && key === state.category;
      if (chosen !== r.chosen) { r.chosen = chosen; r.expand(chosen); }
    });
    results.hidden = !on;
    active.hidden = !on;

    const picked = $('finder-picked');
    picked.replaceChildren();
    state.tags.forEach(t => {
      const b = el('button', 'tag-btn', `#${t} ×`);
      b.type = 'button';
      b.setAttribute('aria-pressed', 'true');
      b.setAttribute('aria-label', 'Remove tag ' + t);
      b.addEventListener('click', () => { dropName(); state.tags.delete(t); apply(); remember(currentHash()); });
      picked.append(b);
    });

    grid.replaceChildren();
    grid.classList.remove('has-open');
    if (!on) {
      $('finder-count').textContent = '';
      rails.forEach(r => r.update());
      return;
    }
    const terms = words(search.value).split(' ').filter(Boolean).map(t => ' ' + t);
    const found = items.filter(i => matches(i, terms))
      .sort((a, b) => a.product.name.localeCompare(b.product.name, undefined, { sensitivity: 'base', numeric: true }));
    found.forEach((i, n) => grid.append(buildCard(i.product, n)));
    $('shop-empty').hidden = found.length > 0;
    $('finder-count').textContent = found.length === 1 ? '1 result' : `${found.length} results, A to Z`;
  }

  // Leaving a one-product link: its name should not linger in the search box.
  function dropName() {
    if (!state.name) return;
    state.name = '';
    search.value = '';
  }

  function reset() {
    state.name = '';
    state.category = '';
    state.tags.clear();
    search.value = '';
  }

  // A tag pressed inside a card: show everything that shares it.
  function showTag(tag) {
    reset();
    state.tags.add(tag);
    apply();
    remember(currentHash());
    finder.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
    const picked = $('finder-picked').querySelector('button');
    if (picked) picked.focus({ preventScroll: true });
  }

  function buildFinder() {
    const used = CATEGORIES.filter(([key]) => items.some(i => i.category === key));
    chips.replaceChildren();
    [['', 'ALL'], ...used].forEach(([kind, text]) => {
      const b = el('button', 'chip');
      b.type = 'button';
      b.dataset.kind = kind;
      const art = el('span', 'chip-art');
      art.innerHTML = ICONS[kind];
      b.append(art, el('span', 'chip-label', text));
      b.addEventListener('click', () => {
        if (!kind) reset();
        else { dropName(); state.category = state.category === kind ? '' : kind; }
        apply();
        remember(currentHash());
      });
      chips.append(b);
    });

    const all = [...new Set(items.flatMap(i => i.tags))].sort((a, b) => a.localeCompare(b));
    tagPanel.replaceChildren();
    all.forEach(t => {
      const b = el('button', 'tag-btn', '#' + t);
      b.type = 'button';
      b.dataset.tag = t;
      b.addEventListener('click', () => {
        dropName();
        if (!state.tags.delete(t)) state.tags.add(t);
        apply();
        remember(currentHash());
      });
      tagPanel.append(b);
    });
    tagToggle.hidden = !all.length;
    tagToggle.addEventListener('click', () => {
      const open = tagPanel.hidden;
      tagPanel.hidden = !open;
      tagToggle.setAttribute('aria-expanded', String(open));
    });

    search.addEventListener('input', () => { state.name = ''; apply(); remember(currentHash()); });
    $('finder-form').addEventListener('submit', e => { e.preventDefault(); search.blur(); });
    $('finder-clear').addEventListener('click', () => { reset(); apply(); remember(''); search.focus({ preventScroll: true }); });
    finder.hidden = false;
  }

  // Bring a linked view into sight (again once everything has loaded, in case the page shifted).
  const bringIntoView = (node, options) => {
    const go = () => node.scrollIntoView(options);
    requestAnimationFrame(go);
    if (document.readyState !== 'complete') window.addEventListener('load', () => requestAnimationFrame(go), { once: true });
  };

  const isCategory = key => CATEGORIES.some(([k]) => k === key);
  const findItem = value => {
    const wanted = words(value);
    return items.find(i => i.product.id.toLowerCase() === value.toLowerCase()) ||
      items.find(i => words(i.product.name) === wanted);
  };

  /* /products/#videobeaux opens that entry in its category.
     #name=videobeaux shows just that product, closed, as a search result.
     #search=..., #tag=... and #merch (and friends) filter the page. */
  function followHash() {
    const raw = location.hash.slice(1);
    reset();

    if (raw.includes('=')) {
      const params = new URLSearchParams(raw);
      const name = (params.get('name') || '').trim();
      if (name) {
        const item = findItem(name);
        if (item) state.name = item.product.id;
        search.value = item ? item.product.name : name;
      } else {
        search.value = params.get('search') || '';
        params.getAll('tag').forEach(t => state.tags.add(t.toLowerCase()));
        if (isCategory(params.get('category'))) state.category = params.get('category');
      }
      apply();
      bringIntoView(finder, { block: 'start' });
      if (state.name && grid.firstElementChild) grid.firstElementChild.classList.add('target');
      return;
    }

    let hash = '';
    try { hash = decodeURIComponent(raw); } catch { /* malformed hash */ }
    const item = items.find(i => i.product.id === hash);
    const kind = ALIASES[hash] || hash;
    if (!item) {
      if (isCategory(kind)) state.category = kind;
      apply();
      if (state.category) bringIntoView(finder, { block: 'start' });
      return;
    }
    apply();
    const shelf = rails.find(r => r.section.dataset.shelf === item.category);
    const card = shelf && shelf.track.querySelector(`[data-id="${CSS.escape(hash)}"]`);
    if (!card) return;
    setOpen(card, true);
    card.classList.add('target');
    bringIntoView(card, { block: 'start', inline: 'start' });
  }

  function render({ announcement, products }) {
    items = products.map(p => {
      const category = categoryOf(p);
      if (!category) return null;
      const s = p.shop || {};
      const label = CATEGORIES.find(([key]) => key === category)[1];
      const tags = tagsOf(p);
      const text = words([p.name, p.tagline, p.description, s.blurb, ...list(p.points), ...tags,
        ...list(s.details), label].filter(Boolean).join(' '));
      return { product: p, category, tags, text };
    }).filter(Boolean);

    if (!items.length) { status.textContent = 'The shelves are empty right now. Check back soon!'; return; }
    status.hidden = true;

    const announce = $('shop-announce');
    if (announcement) { announce.textContent = String(announcement); announce.hidden = false; }

    document.querySelectorAll('[data-shelf]').forEach(section => {
      const key = section.dataset.shelf;
      const members = key === 'featured'
        ? items.filter(i => i.product.featured === true)
        : items.filter(i => i.category === key);
      // Finished things first; anything still in the lab goes to the end of the row.
      const ordered = members.map(i => i.product)
        .sort((a, b) => (a.status === 'soon') - (b.status === 'soon'));
      if (ordered.length) buildShelf(section, ordered, key);
    });
    buildFinder();

    // A linked view decides where the page starts, not the browser's memory of last time.
    if (location.hash && 'scrollRestoration' in history) history.scrollRestoration = 'manual';
    followHash();
    window.addEventListener('hashchange', followHash);
  }

  C.load().then(render).catch(() => { status.hidden = false; status.textContent = FAILED; });
})();
