# Ballers Addict

Brand site for Ballers Addict, a label making graffiti-print basketball shorts.
Every full load starts on the baller, hypnotised, and dives through his spiral
eye into the site. The home page opens on a scroll-driven dunk, shows the new
collection in a swipeable talent banner, and assembles the Drop 01 lineup (five
colourways, each with its own product dialog), lets visitors run a loupe over
the print and ends on the brand line. The catalog, with its size chart, has
its own page at `/catalog`. Orders go through WhatsApp or Instagram DMs.

## Tech Stack

- Next.js (App Router)
- React
- TypeScript
- Tailwind CSS
- [Lucide](https://lucide.dev) icons (`lucide-react`), through
  `components/site/icons.tsx`. Use those components instead of arrow or
  cross characters in copy.
- ESLint

## Setup & Run

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3008. The app binds to `127.0.0.1:3008` so it doesn't
clash with other apps on the shared dev box.

On the dev box, a Cloudflare tunnel also exposes the dev server at
https://ba.yorhagarden.xyz, which is why that hostname is listed in
`allowedDevOrigins` in `next.config.ts`.

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Pull the CMS, then start the dev server |
| `npm run build` | Pull the CMS, then build the static site |
| `npm run cms:pull` | Pull published content and photos from Directus |
| `npm run start` | Serve the production build |
| `npm run lint`  | Run ESLint               |

## Project Structure

```
app/               Root layout, the home, catalog, terms and privacy pages, site icons and global styles (tokens, grain, keyframes)
components/art/    SVG components generated from the brand artwork (see Artwork)
components/site/   Page sections: loading screen, hero, marquee, collection slider, lineup, product dialog, loupe, story, footer
content/cms/       Content and photos pulled from Directus before each dev and build (gitignored; see docs/cms.md)
content/size-charts/  Where the size charts came from
lib/               The CMS data as colourways, catalog and collections, the shared motion helpers and the loading-screen signal
scripts/artwork/   The Illustrator → SVG component pipeline
scripts/cms/       The Directus pull
scripts/baller-rig/  The Codex layer separation for the baller rig
scripts/collections/  The photo export for collections
scripts/products/  The product photo export
```

All motion runs on one `requestAnimationFrame` loop (`lib/motion.ts`) that only
ticks while an animated section is on screen. With
`prefers-reduced-motion: reduce` the hero becomes a static poster and the
idle animations stop.

The loading screen (`components/site/loading-screen.tsx`) is server-rendered,
so it spins before any script arrives. It lifts once the page has loaded and
1.8 s have passed since navigation started, and gives up waiting after 8 s.
Entrances that would otherwise play behind it wait for `onLoadingLifted`
(`lib/loading.ts`). Without script it never shows.

Below the marquee, `TalentBanner` shows the current collection's talent photos
as a layered campaign using `CollectionCarousel`. A transparent studio cutout
leads the sequence; other photos fill the banner with a dark overlay, and
each slide has its own two-line headline, placed beside the subject. The
scene reuses the hero's solid black monogram and basketballs, with yellow and pink
bursts, uppercase cream/yellow sticker headlines and overlapping photo
selectors. The ball dribbles, and the bursts, motion lines, lettering and photo loop
independently. The loops pause off screen and respect
reduced motion. Scenes crossfade in a clipped frame with no nested scrolling;
thumbnails, buttons, arrow keys, horizontal swipes and mouse drags change the
photo. Vertical gestures still scroll the page, and nothing advances by
itself. The photos, their alt text, headlines and per-slide layouts are edited
in Directus; see [docs/collections.md](docs/collections.md). A button under
the hero's heading, named after the collection, skips the dunk and jumps
straight to the photos (`#collection`), and so does "Shop the drop" at the end
of the dunk.

When the connection drops, `components/site/offline-overlay.tsx` covers the
page with the baller napping and blowing a gum bubble. It reads Next's
`useOffline` hook (`experimental.useOffline` in `next.config.ts`), which reacts
to the browser's `offline` event and to failed framework requests, then polls
until the server answers again. Visitors can wave it off to a corner chip, and
it clears by itself once the connection is back. Next's docs advise testing
this with `next build && next start` and DevTools' **Offline** throttling, not
in dev.

## Catalog

`ProductCatalog` has its own page, `/catalog` (`app/catalog/page.tsx`). The
header's "The catalog", the talent banner's "Find your pair" and the home
page's category section all lead there, and the other header links are
rooted at `/` so they lead back home. The page shows horizontally scrollable
vector cards: five shorts, four tees, six crewnecks and a hoodie, with category
filters, then the size guide (`#catalog-sizing`). Tees and crewnecks include
the original Illustrator front
and back views, prices and their own official size charts, edited in Directus.
The Halloween crewneck and hoodie are traced from the client's mockups
(`scripts/artwork/trace_apparel.py`); the hoodie has its own chart too.
The catalog's dialogs show mockups, sizes and order links without photography.

On the home page, `CategoryShowcase` (`components/site/category-showcase.tsx`)
sits between the talent banner and the lineup: "See the full catalog", then a
card per apparel category from the CMS categories (Tees,
Crewnecks and Hoodies for now), each fanning a few of its mockups with its
piece count and starting price. The shorts get the lineup right below, so they
have no card. A card opens `/catalog?category=<id>` with that filter and its
size guide picked; a new apparel category gets a card once it has pieces.
The illustrated lineup below keeps its existing product-photo views.

Each pair's product dialog shows its price, sizes, size chart and katalog
photos, with **Order on WhatsApp** opening a chat with the order typed in and **Order on Instagram** opening a DM. Names, prices, sizes,
charts and photos come from Directus ([docs/cms.md](docs/cms.md)); the print
colours stay in `lib/colorways.ts`, next to the drawn prints. The photos are
exported from the client's "katalog" Drive folder with
`scripts/products/export_photos.py`, which strips their metadata, then
uploaded. See [docs/catalog.md](docs/catalog.md) to change a price or size
chart, or to add a photo.

## Terms and privacy

`/terms` and `/privacy` (`app/terms/page.tsx`, `app/privacy/page.tsx`) share
`LegalPage` (`components/site/legal-page.tsx`): a short summary, then numbered
sections with a contents list. The footer links to both. Each page keeps its
copy next to the route, so update the text and the "last updated" date
together.

The privacy policy describes what the site actually does: no accounts, forms,
cookies, analytics or browser storage, and orders over WhatsApp or Instagram. By the
client's request, it doesn't name or describe the hosting provider. Update it
before adding anything that collects data, such as analytics, a newsletter or
an online checkout.

## Environment Variables

See `.env.example`. Real values go in `.env.local`, which is git-ignored.

## Artwork

The illustrations in `components/art/` are generated from the brand's
Illustrator file (`hero ballersaddict.ai`, kept in the shared Drive folder, not
in this repo). Don't edit them by hand; regenerate them instead:

```bash
python3 -m venv .venv && .venv/bin/pip install -r scripts/artwork/requirements.txt
.venv/bin/python scripts/artwork/convert_ai.py "path/to/hero ballersaddict.ai" /tmp/ba-art
.venv/bin/python scripts/artwork/build_components.py /tmp/ba-art
```

`convert_ai.py` keeps the vector paths and turns Illustrator's dithered grain
gradients into SVG gradients; the grain texture is added back in CSS.
`build_components.py` maps the drawing ops to components. The shorts patterns
are simplified to a half-unit grid, which keeps each colourway at roughly
110–170 KiB. Their print is a tiled pattern whose shapes only touch, so the
builder lays a copy of it, 1 pt wider, underneath; the seams then show the
neighbouring colour instead of the shorts' base. In the file, the four star
bursts and the seam clips of four balls are cut straight along the artboard
edge, which shows once the bursts breathe and the balls spin. So the builder
grows each cut spike back to where its two sides meet, and clips the seams to
the ball's own circle instead.

The loading screen's spiral-eyed head (`dizzy-head.tsx`) and the offline
overlay's bubble nap (`bubble-nap.tsx`) come from a second file,
`ballersaddict_loading_disconnect.ai`, in the same folder. Its artboard labels
are live text, which the converter skips:

```bash
.venv/bin/python scripts/artwork/convert_ai.py "path/to/ballersaddict_loading_disconnect.ai" /tmp/ba-status
.venv/bin/python scripts/artwork/build_status_art.py /tmp/ba-status
```

### Site icons

The favicon is that head, spiral eyes and all, on the site's ink black.
It is false-centred: shifted left, halfway toward centring the face rather
than the whole drawing, because the hair sweeps far to the left.
`build_favicon.py` reads the paths from `dizzy-head.tsx` and writes
`app/icon.svg`, `app/favicon.ico` (16, 32 and 48 px) and `app/apple-icon.png`
(180 px, square, since iOS rounds it). Next.js links all three. Rerun it after
regenerating the head:

```bash
.venv/bin/python scripts/artwork/build_favicon.py
```

### Find us map

The home page ends with "Come through." (`components/site/find-us.tsx`): a
street map of the spot in Bogor that opens Google Maps (`maps_url` in the
CMS settings), next to the WhatsApp and Instagram links. The streets come
from the client's map, a 2300 px PSD [in Drive](https://drive.google.com/file/d/13VcYun4rD2rQxgGgTgkOs9-dT63B3kmm/view).
It's i7 Creative Space's map without labels, so the link is i7's place.
`build_map.py` traces its roads into one path and measures its pin, writing
`components/art/street-map.tsx`. The page draws the rest in house style: a
sun-tinted ground, paper roads with ink edges, a blaze pin with the monogram
over the old pin's footprint (the art has no roads under it), and a
"BALLERS ADDICT" sticker:

```bash
.venv/bin/python scripts/artwork/build_map.py path/to/map.psd
```

### Baller rig

In the hero the baller comes alive: his hair spikes sway in a breeze that
picks up as you scroll, he blinks now and then, his hand squeezes the ball at
the top of each hang (the ball rolls, so the seams and logo turn) and his legs
dangle a beat behind the bob. His ears hold still. `BallerRig`
(`components/art/baller-rig.tsx`) draws the moving pieces (and the still left
ear) over the vector scene and `components/site/baller-rig.ts` poses them
every frame.

Every moving piece bends about its root line (a spike's base, the knuckles,
the shorts' hems), so the root never moves and no seam opens. Once the
entrance has landed, the vector copies of the rigged pieces are clipped out of
the baller layer. A blinking eye folds onto its lid line, then swaps to the
drawn closed lid over the bald skin behind it. Both ears overlap the eyes'
layers, which would otherwise repaint them: the left ear's sprite is drawn
over the eyes, and a mask cuts the right ear out of the right eye's layers.
The four fingers move as one piece: their outlines touch, so moving them apart
would open slivers. With `prefers-reduced-motion: reduce` everything holds its
resting pose, which matches the vector art.

The layers come from Codex image generation, which separated two crops of the
baller (`scripts/baller-rig/prompts.json`; the results are kept in
`scripts/baller-rig/source/`): the head into hair, a bald and eyeless
underpaint, open eyes, closed eyes, the left ear (the prompts and the
generated `layers.ts` call it the tongue) and the face without it; the legs
into the front leg and the whole back leg. `build_layers.py` keeps the
original pixels inside the Codex mattes, so the rig at rest matches the vector
art, and takes only what the original lacks from Codex's drawing: the skin
behind the eyes, the closed lids, what the ear hides and the part of the
back shoe behind the front leg. The hand needs no Codex layer; the ball, a
separate layer, shows behind a moving finger. To redo the layers after the
artwork changes (`generate_layers.sh` needs a signed-in Codex CLI;
`build_layers.py` needs `cwebp`):

```bash
.venv/bin/pip install -r scripts/baller-rig/requirements.txt
node scripts/baller-rig/render_originals.mjs
scripts/baller-rig/generate_layers.sh
.venv/bin/python scripts/baller-rig/build_layers.py
```

The root lines, cut polygons and eye split in `build_layers.py` are placed by
hand on each 1024 px crop, and the right ear's mask in `baller-rig.tsx` copies
its path from `dunk-scene.tsx`; check them if the artwork changes shape.

## Deployment

The site is a static export (`npm run build` writes `out/`), deployed to GitHub Pages
at <https://ballersaddict.com> by `.github/workflows/pages.yml` on every push to `main`.
Setup and constraints are in [docs/deployment.md](docs/deployment.md).

## Contributing

- Trunk-based: `main` is production-ready, `release` is the current production version.
- Branch as `feature/<desc>`, `fix/<desc>` or `chore/<desc>` and open a PR.
- Use [Conventional Commits](https://www.conventionalcommits.org/).

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full workflow, commit and pull
request rules, and the code review checklist.
