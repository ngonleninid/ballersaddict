import type { StaticImageData } from "next/image";
import { cms, media } from "@/lib/cms";
import { isColorway, type ColorwayId } from "@/lib/colorways";

/** Every size the label cuts, smallest first. */
export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

const isSize = (size: string): size is Size => (SIZES as readonly string[]).includes(size);

/** A garment's measurements per size, in cm, from the brand's size chart. */
export type SizeChart = {
  /** The garment, as in "Shorts size chart". */
  garment: string;
  /** The lettered measurements, in the order the chart's drawing labels them. */
  measures: { letter: string; name: string }[];
  rows: Record<Size, number[]>;
  /** A line under the table: how a measure is taken, or the chart's tolerance. */
  note?: string;
};

/** A product category from the CMS: a catalog filter, and one garment's size chart. */
export type Category = {
  id: string;
  /** Plural, for filters and cards: "Tees". */
  label: string;
  /** The line under each product name: "Graphic tee". */
  kind: string;
  chart: SizeChart;
};

/** In catalog order. The CMS pull checks that every chart has a row for every size. */
export const CATEGORIES: Category[] = cms.categories.map((c) => ({
  id: c.id,
  label: c.label,
  kind: c.kind,
  chart: { garment: c.noun, measures: c.measures, rows: c.rows as Record<Size, number[]>, ...(c.note && { note: c.note }) },
}));

export function categoryOf(id: string) {
  const category = CATEGORIES.find((c) => c.id === id);
  if (!category) throw new Error(`No category ${id} in the CMS.`);
  return category;
}

/** The sizes a CMS product is on sale in, smallest first. */
export const sizesOf = (sizes: string[]) => sizes.filter(isSize);

export type ProductPhoto = {
  src: StaticImageData;
  /** Names the view in the dialog's view switcher. */
  shot: string;
  alt: string;
};

export type Product = {
  /** In rupiah. Left out until the catalog prices it, and then no price shows. */
  price?: number;
  sizes: readonly Size[];
  chart: SizeChart;
  /** Shown after the illustrated print, in this order. */
  photos: ProductPhoto[];
};

/**
 * The shop side of each published colourway, from the shorts products in the
 * CMS. Built from the same products as `COLORWAYS`, so each of those has one.
 */
export const CATALOG = Object.fromEntries(
  cms.products
    .filter((product) => product.category === "shorts" && isColorway(product.colorway))
    .map((product) => [
      product.colorway!,
      {
        price: product.price ?? undefined,
        sizes: sizesOf(product.sizes),
        chart: categoryOf("shorts").chart,
        photos: product.photos.map((photo) => ({ src: media(photo.image), shot: photo.shot, alt: photo.alt })),
      },
    ]),
) as Partial<Record<ColorwayId, Product>> as Record<ColorwayId, Product>;

const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** "Rp 200.000": rupiah as Indonesians write them, with no decimals. */
// Currency spacing differs between browser and Node ICU releases. Keep the
// prefix explicit so the catalog's server and client text hydrate identically.
export const formatPrice = (idr: number) => `Rp\u00a0${rupiah.format(idr)}`;
