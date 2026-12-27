# musikblogger.dk

Danish music blog with affiliate guides. Static Node ESM + sharp build, deployed as a Cloudflare Worker with static assets. Every push to `main` builds and deploys.

## Structure

- `content/site.json` – name, tagline, e-mail, stores, UI strings
- `content/categories.json` – categories. A category shows in the menu once it has an article, and it is indexed once it has two. The same goes for `/grejguides/`
- `content/articles/*.json` – one file per article. `"type": "post"` is a blog post, `"type": "guide"` a buying guide
- `content/pages/*.json` – home, article lists, info pages
- `images/` – sources, converted to WebP. `hero-*.jpg` 16:9 and about 1600 px wide, `p-<product id>.png` on white
- `static/om/rasmus-klit.jpg` – the author photo. Served as the original file, never converted or resized. The validator compares its checksum
- `src/` – templates, `site.css`, `site.js`
- `tools/make-brand.py` – icons
- `build.mjs` → `dist/`, `check.mjs` – validator and Danish style lint. An error stops the deploy

## Rules

- The author's name appears on `/om-os/` only, and it is never a heading. The validator enforces it
- The public e-mail (`email` in `site.json`) is shown as text in the footer, on `/om-os/`, on `/kontakt/` and in the sidebar
- Unique titles, descriptions and H2s, H1 different from the SEO title, `{year}` instead of a fixed year in a guide's `seoTitle`
- No exact prices in running text, no colons, no em dashes, no "jeg", products in descending score order, four scores per product

## Blocks in an article

Text is a string. Others are `h3`, `ul`, `ol` (numbered steps), `note`, `table`, `album` (year, title, artist, text, track) and `gear` (one product with a store button inside a blog post).

`{year}` becomes next year from 1 December. The GitHub Action in `.github/workflows` rebuilds the site on 1 December and 1 January.

## Affiliate links

Store links are under `stores` (the first is the red button, the second the outlined one). They are plain store links until the tracking links are ready. Buttons get `rel="nofollow sponsored noopener"` automatically.

## Cloudflare

Worker name `musikblogger-dk` (must match `wrangler.jsonc`), build command `npm run build`, deploy command `npx wrangler deploy`, production branch `main`.
