import type { StaticImageData } from "next/image";
import drop01LimeFront from "@/content/collections/drop-01/01-lime-front.webp";
import drop01GrapeTerrace from "@/content/collections/drop-01/02-grape-terrace.webp";
import drop01OrangeBack from "@/content/collections/drop-01/03-orange-back.webp";
import drop01TideStudio from "@/content/collections/drop-01/04-tide-studio.webp";
import drop01TideCutout from "@/content/collections/drop-01/04-tide-cutout.webp";
import drop01BlackoutDetail from "@/content/collections/drop-01/05-blackout-detail.webp";
import drop01LimeStudioBack from "@/content/collections/drop-01/06-lime-studio-back.webp";
import drop01TideBack from "@/content/collections/drop-01/07-tide-back.webp";
import drop01GrapeDetail from "@/content/collections/drop-01/08-grape-detail.webp";
import { COLORWAYS, type ColorwayId } from "@/lib/colorways";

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
  /** Its folder in content/collections/. */
  id: string;
  /** Short tag, such as "Drop 01". */
  label: string;
  name: string;
  /** In slider order. */
  photos: CollectionPhoto[];
};

/** "Lime Fizz shorts", read from the colourway data so a rename carries through. */
const shorts = (id: ColorwayId) => `${COLORWAYS.find((c) => c.id === id)!.name} shorts`;

/** Newest first. The slider shows the first one. */
export const COLLECTIONS: Collection[] = [
  {
    id: "drop-01",
    label: "Drop 01",
    // A placeholder until the collection is named.
    name: "New collection",
    photos: [
      {
        src: drop01TideStudio,
        cutout: drop01TideCutout,
        colorway: "tide",
        focal: "50% 60%",
        title: ["Wear the", "addiction."],
        alt: `${shorts("tide")} and a black long-sleeve with a mustard Ballers Addict script, crouching with a basketball.`,
      },
      {
        src: drop01LimeFront,
        colorway: "lime",
        focal: "50% 40%",
        title: ["In the", "limelight."],
        banner: { wide: { side: "left", top: 34, tilt: -2, focal: "50% 27%" }, tall: { side: "left", top: 21, tilt: -2, focal: "0% 50%" } },
        alt: `${shorts("lime")} and a white tee with a lime BA logo, worn leaning on a brick pillar by a mossy wall.`,
      },
      {
        src: drop01GrapeTerrace,
        colorway: "grape",
        focal: "50% 75%",
        title: ["Above", "the rim."],
        banner: { wide: { side: "right", top: 34, tilt: 2, focal: "50% 36%" }, tall: { side: "left", top: 62, ball: "left", tilt: 2, focal: "50% 50%" } },
        alt: `A black tee with a white Ballers Addict back print over ${shorts("grape")}, seen from behind on a terrace above a valley.`,
      },
      {
        src: drop01OrangeBack,
        colorway: "orange",
        title: ["No look.", "All heat."],
        banner: { wide: { side: "left", top: 34, tilt: -1.5, focal: "50% 24%" }, tall: { side: "left", top: 21, tilt: -1.5, focal: "0% 50%" } },
        alt: `${shorts("orange")} and a white tee with a pink Ballers Addict back print, seen from behind against a mossy wall.`,
      },
      {
        src: drop01BlackoutDetail,
        colorway: "blackout",
        focal: "50% 55%",
        title: ["Lights", "out."],
        banner: { wide: { side: "right", top: 46, ball: "right", tilt: 2.5, focal: "50% 55%" }, tall: { side: "right", top: 57, ball: "right", tilt: 2.5, focal: "100% 50%" } },
        alt: `Close-up of the ${shorts("blackout")}: black mesh, white line work and a light-blue BA monogram under a white tee.`,
      },
      {
        src: drop01LimeStudioBack,
        colorway: "lime",
        focal: "50% 25%",
        title: ["Hooked", "on hoops."],
        banner: { wide: { side: "left", top: 34, tilt: -2.5, focal: "50% 10%" }, tall: { side: "left", top: 20, ball: "left", tilt: -2.5, focal: "0% 50%" } },
        alt: `${shorts("lime")} and a white tee with a green Ballers Addict back print, seen from behind with a basketball on the shoulder.`,
      },
      {
        src: drop01TideBack,
        colorway: "tide",
        focal: "50% 40%",
        title: ["Ice in", "the veins."],
        banner: { wide: { side: "right", top: 34, tilt: 1.5, focal: "50% 21%" }, tall: { side: "right", top: 21, ball: "right", tilt: 1.5, focal: "100% 50%" } },
        alt: `${shorts("tide")} and a white tee with a black Ballers Addict back print, seen from behind with a hand on the head.`,
      },
      {
        src: drop01GrapeDetail,
        colorway: "grape",
        focal: "50% 60%",
        title: ["Fresh off", "the vine."],
        banner: { wide: { side: "left", top: 12, tilt: -1, focal: "50% 50%" }, tall: { side: "left", top: 10, tilt: -1, focal: "0% 50%" } },
        alt: `${shorts("grape")}, lilac mesh printed with pink hibiscus, worn with a black tee and a hand in the pocket.`,
      },
    ],
  },
];

export const CURRENT_COLLECTION = COLLECTIONS[0];
