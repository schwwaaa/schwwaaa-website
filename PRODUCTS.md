# Products: one file runs the whole site

Everything you sell or showcase lives in [`products.json`](products.json) at the site root. Edit it, commit, push, and
Cloudflare updates in about a minute.

Not driven by this file (edit by hand): news and bulletin text, the Videobeaux footer badge, and the campus pages
(Info Booth, Labs and so on) listed in `script.js`.

| Page | What it shows from `products.json` |
|---|---|
| Home (`/`) | Cards for projects with `"home": true` |
| Products (`/products/`) | Featured, search and filters, and five categories (below) |
| Webring (footer) | Every live project's `url` |
| Home TV (`/`) | Projects with an `onAir` block |
| Home ad box (`/`) | The first project with an `ad` block (none: no box) |
| Under construction (`/construction/`) | Projects whose `url` is `construction/?p=Name`, using `icon` and `tagline` |

## Where an item lands on the Products page

The page shows **Featured** first (always visible), then the search box, then five categories.

| You set | Category | Buttons |
|---|---|---|
| a project that is not free | **Software** | Buy It, Try It, Product Page |
| a project with `"free": true` | **Freeware** | OPEN |
| a project with `"status": "soon"` | **Software**, at the end, marked IN THE LAB | Buy It, Try It, Product Page |
| `"kind": "merch"` plus a `shop` block | **Merch** | price and Buy It |
| `"category": "releases"` | **Releases** | price (if set) and Buy It |
| `"category": "rares"` | **Rares** | price (if set) and Buy It |

`"featured": true` also puts an item in the Featured row. `"category"` (`software`, `freeware`, `merch`, `releases` or `rares`)
overrides the automatic choice. Items appear in file order, and empty categories hide themselves.

* Each row shows three cards (two on tablets, one and a peek on phones). Visitors swipe or use the arrows (the row loops forever), and the
  caret under the box opens it into a grid.
* Choosing a category shows only that box, opened into a grid. Searching or choosing tags replaces the categories
  with one A to Z grid. Featured always stays.
* Search covers names, descriptions, bullet points, merch `details` and `tags`. The tag list is built from every
  `tags` array, so spell a tag the same way everywhere. Selecting several tags shows items with any of them.

## Direct links

| Link (after `https://schwwaaa.net/products/`) | What the visitor sees |
|---|---|
| `#name=videobeaux` | Just that product as a search result, closed. Use the `id` (the exact name works too) |
| `#videobeaux` | That product in its category, with Details open |
| `#search=glitch` | Search results; the address updates as visitors type |
| `#tag=video` | Everything with that tag (`#tag=video&tag=audio` for several) |
| `#software`, `#freeware`, `#merch`, `#releases`, `#rares` | That category's box, opened (`#free` still works) |

Linked views scroll to the search box (or to the opened card) instead of starting at the top. The old `/shop/`
address forwards here. Project sites can use these links, and read prices and links live from
`https://schwwaaa.net/products.json`.

## Preview before you push

```bash
python3 -m http.server 8000   # then open http://localhost:8000/
```

(Double-clicking `index.html` will not work, because browsers block `fetch` on `file://`.)

## Two kinds of entry

### A project (a thing with its own site)

```json
{
  "id": "videobeaux",
  "name": "Videobeaux",
  "icon": "assets/icons/videobeaux.png",
  "url": "https://videobeaux.online",
  "status": "live",
  "tagline": "Broadcast the unreal.",
  "description": "A few sentences for the Products page.",
  "points": ["First bullet", "Second bullet", "Third bullet"],
  "tags": ["video", "toolkit"],
  "badge": "BETA",
  "home": true,
  "free": false,
  "featured": true,
  "tryUrl": "https://example.com/demo",
  "shop": { "price": 29, "buyUrl": "https://buy.polar.sh/xxxx" }
}
```

| field | notes |
|---|---|
| `id` | Short, lowercase, no spaces. It becomes the anchor (`/products/#id`). Never change it after publishing, or old links break. |
| `name`, `icon` | Required. `icon` is a path from the site root. |
| `url` | Where "View project" goes. Other sites open in a new tab automatically. For unfinished projects use `construction/?p=Name`. |
| `status` | `"live"` or `"soon"`. Soon projects go In the lab and are left out of the webring. |
| `tagline` | Optional one-liner under the name on the home card. |
| `description`, `points`, `tags` | Shown when a visitor opens **Details**. Tags are clickable and searchable. |
| `badge` | Optional sticker on the home card (`NEW`, `BETA`, 8 characters max). |
| `home` | `true` puts a card on the home page. Leave it off to keep it off the home page. |
| `free` | `true` puts the project in Freeware. |
| `featured` | `true` shows it in the Featured row. |
| `tryUrl` | The `https://` link for Try It on paid software. **Empty shows Try It · Soon.** |
| `shop` | Add this block to **sell** the project. |

Channel numbers (CH01, CH02, ...) come from the order in the file. **Append new projects at the end** so existing
numbers do not shift.

### Merch or anything sold that has no website

```json
{
  "id": "logo-tee",
  "name": "Schwwaaa Logo Tee",
  "kind": "merch",
  "shop": {
    "type": "physical",
    "price": 28,
    "blurb": "Heavy cotton tee with the big blobby logo.",
    "image": "products/images/logo-tee.jpg",
    "icon": "👕",
    "badge": "NEW",
    "details": ["S–XXL", "100% cotton"],
    "buyUrl": "https://buy.stripe.com/xxxx"
  }
}
```

## Home page extras

```json
"onAir": { "order": 1, "kicker": "NOW ON THE AIR", "blurb": "Slide text.", "button": "PLAY NOW" },
"ad": { "eyebrow": "NEW FROM SCHWWAAA LABS", "flash": "MAKE LOGIC BEND!", "button": "ENTER" }
```

`order` sets the slide sequence. Both link to the project's `url` and use its `name` and `icon` (`onAir.title` can shorten the name on the TV).

## The `shop` block

| field | notes |
|---|---|
| `buyUrl` | The Stripe or Polar checkout link. Must be `https://`. **Empty means the card shows Buy It · Soon**, which is how the samples ship. |
| `price` | A number (`28`, `4.5`) or text (`"pay what you want"`). Shown on merch, releases and rares only; leave it out to show no price. Display only: Stripe/Polar charge the real price, so keep them in sync. |
| `blurb` | Short line on the card. Projects fall back to their `tagline`, then the first sentence of `description`. |
| `image` | Path from the site root (e.g. `products/images/tee.jpg`) or an `https://` URL. Projects fall back to their `icon`. Merch with no image shows `icon`. |
| `icon`, `badge`, `details` | Emoji for no-photo items, sticker text, and up to 3 little chips. |
| `status` | `"available"` (default), `"soldout"`, or `"soon"`. |

Add `"hidden": true` to any entry to keep it in the file but off every page.
A top-level `"announcement": "Holiday orders ship by Dec 15!"` adds a banner to the Products page.

## Getting the checkout links

- **Physical goods: Stripe.** Dashboard → Product catalog → add product → **Create payment link**. Turn on
  **Collect customers' shipping addresses** and set shipping rates. Copy the `https://buy.stripe.com/...` link.
- **Software: Polar.** Create the product (add license keys or file downloads if you want them) and copy its checkout link.

The site only holds links to those hosted checkouts, so no payment or customer data ever touches this site.

## Gotchas

- **JSON is picky.** No trailing commas, straight `"` quotes. If a page says the catalog "could not load", paste the file
  into any JSON validator.
- **Sold out a physical item?** Set `"status": "soldout"` *and* deactivate its Payment Link in Stripe.
- **Sizes/variants:** Payment Links hold one price each. Use one item per variant, or a Stripe custom-field dropdown.
- **A real cart** (several items in one checkout) needs a small serverless function to create Stripe Checkout Sessions.
  The site does not have that yet, so each item has its own link.
- **Search engines** read the home and Products pages after JavaScript runs, which Google handles well. If you ever
  want guaranteed static HTML for the catalog, a small build step could pre-render it from this same file.
