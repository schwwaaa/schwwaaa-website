# Products: one file runs the whole site

Everything you sell or showcase lives in [`products.json`](products.json) at the site root. Edit it, commit, push, and
GitHub Pages updates in about a minute. **Nothing is typed in more than one place.**

| Page | What it shows from `products.json` |
|---|---|
| Home (`/`) | Cards for projects with `"home": true` |
| Products (`/products/`) | Everything, sorted onto four shelves (below) |
| Webring (footer) | Every live project's `url` |

## Where an item lands on the Products page

| You set | Shelf | Button |
|---|---|---|
| a `shop` block | **The goods** | BUY NOW (COMING SOON until `buyUrl` is filled in) |
| `"free": true` | **Free to use** | OPEN |
| neither | **More projects** | VISIT |
| `"status": "soon"` | **In the lab** (wins over the others) | UNDER CONSTRUCTION |

Nothing is called free unless you say so. If an item has both `shop` and `free`, it goes in The goods.
Empty shelves and filter buttons hide themselves.

Each project's own site (`name.schwwaaa.net`) can link straight to `https://schwwaaa.net/products/#project-id`,
which opens that item with its details showing. `#software`, `#merch` and `#free` open the page filtered.
The old `/shop/` address forwards here. Those sites can also read prices and links live from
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
  "statusLabel": "streaming",
  "tagline": "Broadcast the unreal.",
  "description": "A few sentences for the Products page.",
  "points": ["First bullet", "Second bullet", "Third bullet"],
  "tags": ["video", "toolkit"],
  "badge": "BETA",
  "home": true,
  "free": false,
  "shop": { "price": 29, "buyUrl": "https://buy.polar.sh/xxxx" }
}
```

| field | notes |
|---|---|
| `id` | Short, lowercase, no spaces. It becomes the anchor (`/products/#id`). Never change it after publishing, or old links break. |
| `name`, `icon` | Required. `icon` is a path from the site root. |
| `url` | Where "View project" goes. Other sites open in a new tab automatically. For unfinished projects use `construction/?p=Name`. |
| `status` | `"live"` or `"soon"`. Soon projects go In the lab and are left out of the webring. |
| `statusLabel` | The little pill on the Products page (`"on air"`, `"streaming"`, ...). |
| `tagline` | Optional one-liner under the name on the home card. |
| `description`, `points`, `tags` | Shown when a visitor opens **Details**. |
| `badge` | Optional sticker on the home card (`NEW`, `BETA`, 8 characters max). |
| `home` | `true` puts a card on the home page. Leave it off to keep it off the home page. |
| `free` | `true` puts the project on the Free to use shelf. |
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

## The `shop` block

| field | notes |
|---|---|
| `buyUrl` | The Stripe or Polar checkout link. Must be `https://`. **Empty means the card shows COMING SOON**, which is how the samples ship. |
| `price` | A number (`28`, `4.5`) or text (`"pay what you want"`). Display only: Stripe/Polar charge the real price, so keep them in sync. |
| `type` | `"digital"` (shows ⬇ INSTANT DOWNLOAD) or `"physical"` (shows 📦 SHIPS TO YOU). Projects default to digital. |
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
  GitHub Pages cannot do that on its own, so each item has its own link.
- **Search engines** read the home and Products pages after JavaScript runs, which Google handles well. If you ever
  want guaranteed static HTML for the catalog, a small build step could pre-render it from this same file.
