import type { StaticImageData } from "next/image";
import data from "@/content/cms/data.json";
import { MEDIA } from "@/content/cms/media";

/**
 * The published content from Directus, as `scripts/cms/pull.mjs` left it in
 * content/cms/ before this build. The pull checks it, so the shapes hold.
 */
export type CmsData = {
  settings: { whatsapp_number: string; instagram_url: string; instagram_dm_url: string; maps_url: string };
  /** In catalog order. */
  categories: {
    id: string;
    label: string;
    noun: string;
    kind: string;
    measures: { letter: string; name: string }[];
    /** One entry per size, S to XXL, in the order of `measures`. */
    rows: Record<string, number[]>;
    note?: string;
  }[];
  /** In catalog order. */
  products: {
    slug: string;
    name: string;
    category: string;
    price: number | null;
    description: string;
    accent: string | null;
    colorway: string | null;
    sizes: string[];
    photos: { image: string; shot: string; alt: string }[];
  }[];
  /** Newest first. */
  collections: {
    slug: string;
    label: string;
    name: string;
    photos: {
      image: string;
      cutout?: string;
      alt: string;
      title: [string, string];
      colorway?: string;
      focal?: string;
      banner?: Partial<Record<"wide" | "tall", Record<string, string | number>>>;
    }[];
  }[];
};

// TypeScript types the JSON from whatever was pulled last, so go through unknown.
export const cms = data as unknown as CmsData;

/** A pulled photo, by its Directus file id. */
export function media(id: string): StaticImageData {
  const image = MEDIA[id];
  if (!image) throw new Error(`Photo ${id} wasn't pulled from Directus. Run npm run cms:pull.`);
  return image;
}
