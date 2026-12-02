import { cms } from "@/lib/cms";
import { CATEGORIES, categoryOf, sizesOf, type Size, type SizeChart } from "./catalog";

export type ApparelProduct = {
  /** The CMS slug, which also names its art: public/art/apparel/<id>-front.svg and -back.svg. */
  id: string;
  name: string;
  category: string;
  /** In rupiah. Left out until the piece is priced, and then no price shows. */
  price?: number;
  accent: string;
  description: string;
  sizes: readonly Size[];
  chart: SizeChart;
};

/** The apparel categories in catalog order. The shorts are the colourways in `lib/colorways.ts`. */
export const APPAREL_CATEGORIES = CATEGORIES.filter((category) => category.id !== "shorts");

/** The published tees, crewnecks and hoodies from the CMS, in catalog order. */
export const APPAREL: ApparelProduct[] = cms.products
  .filter((product) => product.category !== "shorts")
  .map((product) => ({
    id: product.slug,
    name: product.name,
    category: product.category,
    price: product.price ?? undefined,
    // The pull fails on apparel without an accent.
    accent: product.accent!,
    description: product.description,
    sizes: sizesOf(product.sizes),
    chart: categoryOf(product.category).chart,
  }));
