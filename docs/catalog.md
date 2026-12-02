# Catalog and product photos

The product dialog (`components/site/product-dialog.tsx`) shows the shop side of
each colourway: the price, the sizes, the size chart, the katalog photos, and
**Order on WhatsApp** (the order typed in) and **Order on Instagram** (a DM).
Most of it comes from two places in the repo; the WhatsApp number and order
message live in `lib/contact.ts`.

| What | Where |
| --- | --- |
| The catalog page (`/catalog`) and its size guide | `app/catalog/page.tsx`, `components/site/product-catalog.tsx` |
| Name, blurb, print colours | `lib/colorways.ts` |
| WhatsApp number, order messages, Instagram links | `lib/contact.ts` |
| Shorts price, sizes, size chart, photos and their alt text | `lib/catalog.ts` |
| Tee/crewneck/hoodie names, prices, sizes, charts and descriptions | `lib/apparel.ts` |
| Front/back apparel vectors and their source hashes | `public/art/apparel/` |
| Halloween mockups the traced vectors come from | `scripts/artwork/source/halloween/` |
| Tee/crewneck chart source filenames, hashes and Drive folder | `content/size-charts/source.json` |
| Product photos, as shipped | `content/products/<colorway>/` |
| Photo export | `scripts/products/export_photos.py` |

The sources stay in the client's shared Drive, not in this repo: prices in
`Asset katalog.ai`, size charts such as `size chart shortpants.jpg`, and the
photos in the "katalog" folder. The Halloween mockups are the exception: they
came over chat, not from the Drive, so they're kept in the repo.

## Catalog data

`CATALOG` in `lib/catalog.ts` holds one entry per colourway, keyed by its id
(`lime`, `grape`, `orange`, `tide`, `blackout`):

- `price`: in rupiah, as a number (`200_000`). Leave it out while the catalog
  has no price, and the dialog shows none. `formatPrice` writes it as
  "Rp 200.000".
- `sizes`: the sizes on sale, smallest first, from `SIZES` (S to XXL).
- `chart`: the size chart for the garment. `SHORTS_CHART` is the shortpants
  chart, measured flat in cm. A tee or crewneck gets its own `SizeChart` next
  to it, with its lettered measures and one row per size.
- `photos`: shown after the illustrated print, in this order. Each has a
  static import (`src`), a short `shot` name for the photo strip ("Front",
  "Hem", "With tee") and `alt` text that says what the photo shows.

`CATALOG` is a `Record<ColorwayId, Product>`, so TypeScript fails the build if
a colourway has no entry. A new colourway also needs an entry in
`lib/colorways.ts` and its art (see Artwork in the README).

## Apparel vectors and charts

`lib/apparel.ts` supplies four tees (Rp180.000) and five crewnecks
(Rp250.000), following the names and prices on artboards 1, 2 and 4 of
`Asset katalog.ai`. All four tees have white bodies; Pink/Black/Blue/Green
refer to their prints. The Halloween Crewneck (Rp250.000) and Halloween Hoodie
(Rp350.000) follow; see [Traced Halloween pieces](#traced-halloween-pieces).
`ProductCatalog` offers All, Shorts, Tees, Crewnecks and Hoodies filters; the
apparel ones come from `APPAREL_CATEGORIES`, which also drives the home page's
category cards. `/catalog?category=tees` (or `crewnecks`, `hoodies`, `shorts`)
opens on that filter; the page is still prerendered on All and switches after
hydration. Each apparel dialog has front/back vectors, size selection, the
matching chart, previous/next products and ordering on WhatsApp or Instagram.

To add an apparel category, add it to the `category` union and
`APPAREL_CATEGORIES` in `lib/apparel.ts` with a label and a "Graphic …" kind.
The filter and the home page card follow from there; give it a chart in
`size-guide.tsx` when the brand has one.

The 18 transparent SVGs contain original paths, strokes and clipping, without
photos, embedded bitmaps or live fonts. Re-export with the artwork Python
dependencies installed:

```bash
python scripts/artwork/export_apparel.py '/path/to/Asset katalog.ai'
```

`public/art/apparel/source.json` records the source hash, PyMuPDF version,
artboard and crop for each view. The checked-in export used PyMuPDF 1.26.7.
The exporter intentionally checks the flat catalog structure, so
review its silhouette mappings when the source changes. Compare all views to
the original artboards before committing.

The official tee and crewneck charts come from the shared
[brand asset folder](https://drive.google.com/drive/folders/19OYSVhHRN_UKLNomu-0hvo4c1wq5uxxh).
The hoodie chart came from the client directly on 31 October 2026 and isn't in
that folder yet. All their source hashes are recorded in
`content/size-charts/source.json`. Tees and crewnecks use A for length and B
for chest width, laid flat in cm. The hoodie chart (the client's second
version) has three: A for length (panjang), B for chest circumference
(lingkaran dada, all the way round, so twice a flat width) and C for sleeve
length (lengan), with a 1–2.5 cm tolerance that its `note` shows under the
table. It has no 3XL; its 2XL is our XXL. The shorts chart uses B for waist
width. The open size guide below the catalog pairs one chart with a
measurement diagram (an arrow per letter) and garment selector. Filtering the catalog
selects the matching guide; the guide's selector can also change it directly.
Each product dialog only shows its garment's chart. Preserve the source values:
crewneck increments are intentionally not uniform across sizes.

A new garment's chart goes next to the others in `lib/apparel.ts`, with a
`GARMENTS` entry in `components/site/size-guide.tsx` (an outline for its
diagram and the name of its B measure) and its source in
`content/size-charts/source.json`.

## Traced Halloween pieces

`Asset katalog.ai` has no Halloween artboards. The Halloween Crewneck and
Hoodie only exist as the client's 2000 px transparent mockups (front and back,
in `scripts/artwork/source/halloween/`), so their SVGs are traced:

```bash
.venv/bin/python scripts/artwork/trace_apparel.py
```

- The crewneck mockups use the same garment as the Courtside Icon White
  Crewneck, to within 0.2%. The script keeps that garment's original paths
  from `courtside-icon-white-crewneck-*.svg`, fits the mockup to it, and
  traces only the print on top, so the two crewnecks share one viewBox.
- The hoodie has no vector garment, so its whole mockup is traced, in the
  crewneck's units and with the exporter's padding, so it sits in the frame
  like the others.
- Before tracing, every pixel is snapped to the mockups' flat colours, so WebP
  noise and anti-aliasing don't turn into slivers of in-between colour. The
  [vtracer](https://github.com/visioncortex/vtracer) shapes are then written
  as simplified polylines, which keeps the backs under 200 KB.

`public/art/apparel/traced.json` records each mockup's hash and the tracing
settings. Traced art is close to the mockups but is not the designer's
artwork: if the client can send the Halloween `.ai`, export those pieces like
the others instead.

## Adding a photo

1. Pick the photo from the "katalog" folder. The dialog shows photos in a 3:4
   portrait card and crops anything else to fit, so shoot or crop portrait 3:4.
2. Export it with the script. It needs Python with
   `scripts/products/requirements.txt` and libwebp's `cwebp` on the `PATH`
   (a build with `-sharp_yuv`; there is no fallback encoder). The photos in
   the repo were exported on a Mac and haven't been re-exported since; the
   cwebp version used wasn't recorded.

   ```bash
   python3 -m venv .venv && .venv/bin/pip install -r scripts/products/requirements.txt
   .venv/bin/python scripts/products/export_photos.py content/products/lime \
       04-back=~/Downloads/IMG_8210.HEIC
   ```

   Each `NAME=PHOTO` pair writes `content/products/<colorway>/NAME.webp`. The
   script turns the photo upright, converts it to sRGB, scales it down to at
   most 1600 px on the long edge (never up) and writes WebP with no metadata,
   so no EXIF, GPS or camera details ship. Number the files in the order they
   should show.
3. Import the file at the top of `lib/catalog.ts` and add it to that
   colourway's `photos`, with a `shot` name and alt text.
4. Commit the exported photos on their own (`chore(products): …`), then the
   catalog change.

`next/image` makes the smaller sizes and the blur placeholder from the one
file, so there is nothing else to generate. A colourway can have any number of
photos; with none, the dialog shows the print without a photo strip.
