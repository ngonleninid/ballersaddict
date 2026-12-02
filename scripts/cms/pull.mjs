// Pulls the published Ballersaddict content from Directus into
// content/cms/data.json (gitignored), which lib/cms.ts reads at build time.
// Photos stay in Directus: the site loads them from its /assets endpoint
// through lib/image-loader.ts. Runs before `next dev` and `next build`; see
// docs/cms.md.
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import imageSizes from "../../lib/image-sizes.json" with { type: "json" };

const BASE = process.env.DIRECTUS_URL ?? "https://console.i7creative.id";
const SIZES = ["S", "M", "L", "XL", "XXL"];
const OUT = path.resolve("content/cms");

// Published content is readable without a token: the Public policy reads the
// Ballersaddict collections (published items only) and the Ballersaddict files.
// The console sits behind Cloudflare, which rejects requests without a user agent.
const headers = { "User-Agent": "ballersaddict-build" };

async function get(url) {
  const res = await fetch(`${BASE}${url}`, { headers });
  if (!res.ok) throw new Error(`Directus ${res.status} for ${url}: ${await res.text()}`);
  return res;
}

async function items(collection, query) {
  const params = new URLSearchParams(Object.entries(query).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  return (await (await get(`/items/${collection}?${params}`)).json()).data;
}

const problems = [];
const fail = (message) => void problems.push(message);

const FILE = ["id", "type", "width", "height", "modified_on", "uploaded_on"];
const file = (prefix) => FILE.map((f) => `${prefix}.${f}`);
const published = { status: { _eq: "published" } };
const bySort = { _sort: ["sort"] };

const [settings, categories, products, collections] = await Promise.all([
  items("ballersaddict_settings", { fields: "whatsapp_number,instagram_url,instagram_dm_url,maps_url" }),
  items("ballersaddict_categories", {
    fields: "id,label,noun,kind,measure_a,measure_b,measure_c,chart_note,size_chart.size,size_chart.a,size_chart.b,size_chart.c",
    sort: "sort",
    limit: "-1",
  }),
  items("ballersaddict_products", {
    filter: published,
    fields: ["slug", "name", "category", "price", "description", "accent", "colorway", "sizes", "photos.shot", "photos.alt", ...file("photos.image")].join(","),
    deep: { photos: bySort },
    sort: "sort",
    limit: "-1",
  }),
  items("ballersaddict_collections", {
    filter: published,
    fields: [
      "slug", "label", "name",
      "photos.alt", "photos.title_line_1", "photos.title_line_2", "photos.focal", "photos.product.colorway", "photos.product.status",
      ...["wide", "tall"].flatMap((shape) => ["side", "top", "ball", "tilt", "focal", "zoom"].map((f) => `photos.${shape}_${f}`)),
      ...file("photos.image"), ...file("photos.cutout"),
    ].join(","),
    deep: { photos: bySort },
    sort: "sort",
    limit: "-1",
  }),
]);

/** Every photo the site shows, by Directus file id. */
const files = new Map();
const media = (f, where) => {
  if (!f) return fail(`${where}: the photo is missing or not public (outside the Ballersaddict file folders?).`);
  if (!f.type?.startsWith("image/") || !f.width || !f.height) return fail(`${where}: ${f.id} is not an image Directus could measure.`);
  files.set(f.id, f);
  return f.id;
};

const outCategories = categories.map((c) => {
  const measures = [c.measure_a, c.measure_b, c.measure_c].map((name, i) => name && { letter: "ABC"[i], name }).filter(Boolean);
  const rows = {};
  for (const row of c.size_chart) {
    if (rows[row.size]) fail(`Category ${c.id}: size ${row.size} has two chart rows.`);
    const values = [row.a, row.b, row.c].slice(0, measures.length).map((v) => (v == null ? NaN : Number(v)));
    if (values.some(Number.isNaN)) fail(`Category ${c.id}: size ${row.size} is missing a measurement.`);
    rows[row.size] = values;
  }
  for (const size of SIZES) if (!rows[size]) fail(`Category ${c.id}: the size chart has no ${size} row.`);
  return { id: c.id, label: c.label, noun: c.noun, kind: c.kind, measures, rows, ...(c.chart_note && { note: c.chart_note }) };
});
const categoryIds = new Set(outCategories.map((c) => c.id));

const outProducts = await Promise.all(products.map(async (p) => {
  const where = `Product ${p.slug}`;
  if (!categoryIds.has(p.category)) fail(`${where}: unknown category ${p.category}.`);
  const sizes = SIZES.filter((s) => p.sizes?.includes(s));
  if (!sizes.length) fail(`${where}: no sizes on sale.`);
  if (p.category === "shorts") {
    if (!p.colorway) fail(`${where}: shorts need a colorway.`);
  } else {
    if (!p.accent) fail(`${where}: apparel needs an accent colour.`);
    // The mockups are generated vector art kept in the repo, not CMS uploads.
    for (const side of ["front", "back"]) {
      const art = `public/art/apparel/${p.slug}-${side}.svg`;
      await access(art).catch(() => fail(`${where}: ${art} doesn't exist. Export the art or fix the slug.`));
    }
  }
  return {
    slug: p.slug,
    name: p.name,
    category: p.category,
    price: p.price ?? null,
    description: p.description,
    accent: p.accent ?? null,
    colorway: p.category === "shorts" ? p.colorway : null,
    sizes,
    photos: p.photos.map((ph, i) => ({ image: media(ph.image, `${where}, photo ${i + 1}`), shot: ph.shot, alt: ph.alt })),
  };
}));

const layout = (photo, shape) => {
  const entries = ["side", "top", "ball", "tilt", "focal", "zoom"].map((f) => [f, photo[`${shape}_${f}`]]).filter(([, v]) => v != null && v !== "");
  return entries.length ? Object.fromEntries(entries) : undefined;
};

const outCollections = collections.map((c) => {
  if (!c.photos.length) fail(`Collection ${c.slug}: it has no photos.`);
  return {
    slug: c.slug,
    label: c.label,
    name: c.name,
    photos: c.photos.map((ph, i) => {
      const where = `Collection ${c.slug}, photo ${i + 1}`;
      const wide = layout(ph, "wide");
      const tall = layout(ph, "tall");
      return {
        image: media(ph.image, where),
        ...(ph.cutout && { cutout: media(ph.cutout, `${where} cutout`) }),
        alt: ph.alt,
        title: [ph.title_line_1, ph.title_line_2],
        // Draft shorts aren't on the site, so a photo of them names no colourway.
        ...(ph.product?.status === "published" && ph.product.colorway && { colorway: ph.product.colorway }),
        ...(ph.focal && { focal: ph.focal }),
        ...((wide || tall) && { banner: { ...(wide && { wide }), ...(tall && { tall }) } }),
      };
    }),
  };
});
if (!outCollections.length) fail("No published collection: the home page banner needs one.");
if (!settings) fail("The Ballersaddict settings are empty.");

if (problems.length) {
  console.error(`Directus content isn't ready for the site:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}

/** Runs `task` over `list`, `limit` at a time. */
async function pool(list, limit, task) {
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < list.length) {
      const i = next++;
      results[i] = await task(list[i]);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

// The console runs with ASSETS_TRANSFORM_MAX_CONCURRENT=4: past four
// transforms at once, server-wide, Directus answers 503 "Server too busy"
// instead of queueing. Two at a time leaves room for editors' thumbnails and
// the i7 website.
const CONCURRENCY = 2;
const WIDTHS = [...imageSizes.imageSizes, ...imageSizes.deviceSizes];

// A photo is its Directus URL, its size for layout, and a tiny WebP for the
// blur placeholder. `v` changes when the file is replaced, so caches refetch.
const photos = Object.fromEntries(await pool([...files.values()], CONCURRENCY, async (f) => {
  const res = await get(`/assets/${f.id}?width=8&height=8&fit=inside&format=webp&quality=70`);
  const blur = Buffer.from(await res.arrayBuffer()).toString("base64");
  const version = Date.parse(f.modified_on ?? f.uploaded_on).toString(36);
  return [f.id, { src: `${BASE}/assets/${f.id}?v=${version}`, width: f.width, height: f.height, blurDataURL: `data:image/webp;base64,${blur}` }];
}));

// Visitors' browsers ask Directus for these widths. Asking for each one now
// makes Directus generate and store it, so a first visit doesn't queue up
// transforms. The query matches lib/image-loader.ts.
await pool(
  [...files.keys()].flatMap((id) => WIDTHS.map((width) => `/assets/${id}?width=${width}&quality=75&format=webp&withoutEnlargement=true`)),
  CONCURRENCY,
  async (url) => (await get(url)).arrayBuffer(),
);

await mkdir(OUT, { recursive: true });
await writeFile(
  path.join(OUT, "data.json"),
  `${JSON.stringify({ settings, categories: outCategories, products: outProducts, collections: outCollections, media: photos }, null, 2)}\n`,
);
console.log(`CMS: ${outProducts.length} products, ${outCollections.length} collections, ${files.size} photos from ${BASE}.`);
