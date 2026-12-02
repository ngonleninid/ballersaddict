# CMS (Directus)

Prices, product copy, sizes, size charts, product photos, collections and the
contact links are edited in Directus at <https://console.i7creative.id>, under
the **Ballersaddict** folder in the content module. Photos live in the
**Ballersaddict** file folder (`Products` and `Collections`).

The site is a static export, so it reads the content only when it builds: `npm
run dev` and `npm run build` first run `npm run cms:pull`
(`scripts/cms/pull.mjs`), which writes `content/cms/data.json` (gitignored),
and the `lib/` modules read that. **A change in Directus goes live with the
next deploy**; see [deployment.md](deployment.md#publishing-cms-changes).

Photos are the exception: visitors' browsers load them straight from
Directus's `/assets` endpoint, so the site needs console.i7creative.id up to
show them. See [Photos](#photos).

## Collections

```mermaid
erDiagram
  ballersaddict_categories ||--o{ ballersaddict_size_chart_rows : "size_chart"
  ballersaddict_categories ||--o{ ballersaddict_products : "products"
  ballersaddict_products ||--o{ ballersaddict_product_photos : "photos"
  ballersaddict_collections ||--o{ ballersaddict_collection_photos : "photos"
  ballersaddict_products |o--o{ ballersaddict_collection_photos : "product (shorts worn)"
  directus_files ||--o{ ballersaddict_product_photos : "image"
  directus_files ||--o{ ballersaddict_collection_photos : "image, cutout"
```

| Collection | What it holds |
| --- | --- |
| `ballersaddict_settings` (singleton) | WhatsApp number, Instagram profile and DM links, Google Maps link |
| `ballersaddict_categories` | Shorts, Tees, Crewnecks, Hoodies: filter label, garment noun, the line under product names, and the size chart's measure names and note. The id is used in `/catalog?category=<id>` |
| `ballersaddict_size_chart_rows` | One row per size (S–XXL) per category: A, B and C in cm |
| `ballersaddict_products` | Shorts and apparel in catalog order: name, slug, category, price, description, sizes on sale. Shorts pick a `colorway`; apparel has an `accent` colour |
| `ballersaddict_product_photos` | A product's photos in order: image, shot name, alt text |
| `ballersaddict_collections` | Lookbooks, newest first by sort. The home page banner shows the first published one |
| `ballersaddict_collection_photos` | A collection's slides in order: photo, optional cutout, alt text, two-line title, the shorts worn, focal point, and the landscape/portrait layout fields from [collections.md](collections.md#laying-out-a-slide) |

Deleting a category that still has products is refused; deleting a product or
collection deletes its photo rows (not the files). A file still used by a photo
row can't be deleted.

Products and collections have a status. Only **Published** ones reach the
site; drafts and archived items don't.

The site is English only, so nothing uses Directus translations. To add a
language, add `translations` fields to these collections with the shared
`languages` collection (`en-US`, `id-ID`), as the i7 website's collections do.

## What stays in code

Some content is drawn or laid out in code, so the CMS refers to it instead of
holding it:

- **Shorts prints.** `colorway` picks one of the five drawn prints
  (`components/art/shorts/`); their palette is in `lib/colorways.ts`. A new
  colourway needs new art.
- **Apparel mockups.** Apparel art is generated vector art in
  `public/art/apparel/<slug>-front.svg` and `-back.svg` (see
  [catalog.md](catalog.md#apparel-vectors-and-charts)). A new apparel product
  needs its art committed under its slug.
- **Size guide diagrams.** Each category needs an outline in
  `components/site/size-guide.tsx`; a category without one fails the build.
- The terms and privacy pages, page titles and descriptions, and the WhatsApp
  order message.

## Access

The pull needs no token. Anonymous access comes from the **Ballersaddict
public read** policy, attached to Public (Settings › Access Policies), next to
the default Public policy the i7 website uses. It can read:

- the Ballersaddict settings, categories and size chart rows;
- published products and collections, and the photo rows of published ones;
- files in the Ballersaddict file folder and its subfolders, without their
  `metadata` field.

Drafts and other projects' files stay private. The original files are public,
so upload photos with their metadata already stripped: the export scripts in
[catalog.md](catalog.md#adding-a-photo) and
[collections.md](collections.md#publishing-the-next-collection) do that.

## What the pull checks

`scripts/cms/pull.mjs` stops the build with a list of problems when:

- a chart is missing a size or a measurement, or has a size twice;
- a product has an unknown category or no sizes;
- shorts have no colourway, or apparel has no accent or no art files in the repo;
- a photo is missing or isn't an image;
- there's no published collection, or a collection has no photos.

## Photos

The pull records each photo's asset URL, its size and an 8 px WebP for the
blur placeholder. `next/image` then asks Directus for the width each screen
needs through `lib/image-loader.ts` (`/assets/<id>?width=828&quality=75&format=webp&withoutEnlargement=true`),
so phones don't load full-size photos and Directus drops the metadata from
what it serves. The widths are listed in `lib/image-sizes.json`.

The console runs with `ASSETS_TRANSFORM_MAX_CONCURRENT=4` (Directus's default
is 25). When more than four transforms are running or waiting, server-wide,
Directus rejects the next with 503 "Server too busy" instead of queueing it;
23 at once failed that way. A size Directus has already made is served from
storage without that check. So before the build, the pull asks for every
listed width of every photo, two at a time to leave room for editors'
thumbnails and the i7 website, and a first visit finds them all made. The
first pull after new photos takes a while (23 new photos took 77 s at four at
a time, so expect about twice that); later ones take seconds. `?v=` in each URL changes when a file is replaced, so
browsers and caches fetch the new one.

Set `DIRECTUS_URL` to pull from another Directus instance.
