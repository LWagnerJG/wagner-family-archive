# Wagner Family Archive

A phone-first, gallery-style family archive for the Wagner family and its connected lines (Wagner, Brittain, Haas, Wibbels/Hochgesang, Hale, Hilgefort and more). It opens on a crisp white graph-paper canvas with a bottom-up curved pedigree, plus a 360° ancestor wheel, Stories, a Places globe, Search, and an `Aa` text-size toggle.

**Live site:** https://wagner-family-tree.fan-jeans.workers.dev

The site is public and has no passcode.

## Files

| Path | What it is |
| --- | --- |
| `public/index.html` | Page shell, top text tabs (`Tree`, `360°`, `Stories`, `Places`, `Search`, `Aa`) |
| `public/styles.css` | Core styling |
| `public/gallery.css` | Gallery / graph-paper look |
| `public/app.js` | Main app: person cards, 360° wheel, search, text-size toggle |
| `public/ascent.js` | Bottom-up curved pedigree tree |
| `public/globe.js` | Places 3D globe (MapLibre, self-hosted) |
| `public/stories.js` | Stories view |
| `public/vendor/` | Self-hosted MapLibre GL JS and CSS (no outside CDN needed) |
| `public/data/archive.json` | The archive data: people, places, sources, events, stories |
| `public/artifacts/`, `public/assets/` | Record images, portraits, gravestones, place photos |
| `public/nate-tree/` | Nate's tree view and its data |
| `public/map-data.js`, `public/manifest.json`, icons | Map data and PWA assets |
| `wrangler.toml` | Cloudflare Workers static-assets config (serves `./dist`) |
| `package.json` | Project metadata |

`dist/` is the deploy folder and is not committed. It is an exact copy of `public/`.

## Standing rules for contributors and AI assistants

1. **Living people stay privacy-clean.** Living family members appear by name and relationship only: no birth dates, birth years, ages, email addresses, phone numbers, or home addresses.
2. **Jennifer (Haas) Wagner** is a graduate of the **University of Southern Indiana (USI)** and a former President of Haas Oil / Hoosier Oil. Do not change her school.
3. **Pop (Steve Wagner)** shows both his biological line (Lawrence January and Margaret Rose Salladay) and his raising line (Alfred and Virginia Wagner), unified in one tone. Do not add "By Blood" / "By Name" pills or split the lines visually.
4. **Public site, no passcode.** Keep the `Aa` text-size toggle and the self-hosted MapLibre 3D globe on the Places tab working.
5. Never commit secrets, tokens, or `.env` files.

## Run locally

```bash
npx serve public
# or
cp -a public dist && npx wrangler dev
```

## Deploy

`wrangler.toml` serves `./dist`, so refresh it from `public/` first:

```bash
rm -rf dist && cp -a public dist
CLOUDFLARE_API_TOKEN=... npx wrangler deploy
```

Set the Cloudflare token in your environment. Never write it into the repo.

## Data split (performance)

`public/data/archive-core.json` and `public/data/archive-extra.json` are generated from `public/data/archive.json` by `node scripts/split-archive.mjs`. The Vercel build runs that script, so edit only `archive.json`.
