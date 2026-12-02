import type { StaticImageData } from "next/image";
import { cms, media } from "@/lib/cms";
import { isColorway, type ColorwayId } from "@/lib/colorways";

export type CollectionPhoto = {
  src: StaticImageData;
  /** Optional transparent treatment. The original remains the thumbnail. */
  cutout?: StaticImageData;
  alt: string;
  /** The banner headline over this photo, one entry per line. */
  title: [string, string];
  /** The shorts worn in the shot. */
  colorway?: ColorwayId;
  /** CSS `object-position` for the photo and its thumbnail. */
  focal?: string;
  /**
   * How the banner lays out this slide on landscape screens (`wide`) and
   * portrait ones (`tall`). The photo always fills the banner; the opening
   * poster ignores this.
   */
  banner?: { wide?: BannerLayout; tall?: BannerLayout };
};

/** One banner slide's arrangement at one screen shape. */
export type BannerLayout = {
  /**
   * The side the title, its button and the accents take. Crop the photo so
   * that side is clear of the subject. Defaults to the left.
   */
  side?: "left" | "right";
  /** The title's top edge, as a percentage of the banner's height. Defaults to 32. On a short banner the title rises above the controls instead. */
  top?: number;
  /**
   * The top corner the lime ball takes; the pink flare takes the bottom
   * corner across from it. Defaults to the corner across from the title.
   */
  ball?: "left" | "right";
  /** Degrees the title leans, clockwise. */
  tilt?: number;
  /** CSS `object-position` of the photo. Defaults to `focal`. */
  focal?: string;
  /** Zoom into the photo from its focal point. Defaults to 1. */
  zoom?: number;
};

export type Collection = {
  /** Its slug in the CMS. */
  id: string;
  /** Short tag, such as "Drop 01". */
  label: string;
  name: string;
  /** In slider order. */
  photos: CollectionPhoto[];
};

/** The published collections from the CMS, newest first. The slider shows the first one. */
export const COLLECTIONS: Collection[] = cms.collections.map((collection) => ({
  id: collection.slug,
  label: collection.label,
  name: collection.name,
  photos: collection.photos.map((photo) => ({
    src: media(photo.image),
    ...(photo.cutout && { cutout: media(photo.cutout) }),
    alt: photo.alt,
    title: photo.title,
    ...(isColorway(photo.colorway) && { colorway: photo.colorway }),
    ...(photo.focal && { focal: photo.focal }),
    // The CMS offers only the values BannerLayout allows.
    ...(photo.banner && { banner: photo.banner as CollectionPhoto["banner"] }),
  })),
}));

export const CURRENT_COLLECTION = COLLECTIONS[0];
