import type { StaticImageData } from "next/image";
import blackoutFront from "@/content/products/blackout/01-front.webp";
import blackoutHem from "@/content/products/blackout/02-hem.webp";
import blackoutWithTee from "@/content/products/blackout/03-with-tee.webp";
import grapeFront from "@/content/products/grape/01-front.webp";
import grapeHem from "@/content/products/grape/02-hem.webp";
import limeFront from "@/content/products/lime/01-front.webp";
import limeHem from "@/content/products/lime/02-hem.webp";
import limeWithTee from "@/content/products/lime/03-with-tee.webp";
import orangeFront from "@/content/products/orange/01-front.webp";
import orangeHem from "@/content/products/orange/02-hem.webp";
import orangeWithTee from "@/content/products/orange/03-with-tee.webp";
import tideFront from "@/content/products/tide/01-front.webp";
import tideHem from "@/content/products/tide/02-hem.webp";
import tideWithTee from "@/content/products/tide/03-with-tee.webp";
import type { ColorwayId } from "@/lib/colorways";

/** Every size the label cuts, smallest first. */
export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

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

/** From `size chart shortpants.jpg`, measured with the shorts laid flat. */
export const SHORTS_CHART: SizeChart = {
  garment: "Shorts",
  measures: [
    { letter: "A", name: "Length" },
    { letter: "B", name: "Waist" },
  ],
  rows: {
    S: [45.5, 25.5],
    M: [47, 27],
    L: [48.5, 28.5],
    XL: [50, 30],
    XXL: [51.5, 31.5],
  },
};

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

/** The shop side of each colourway, from the catalog (`Asset katalog.ai`) and its katalog photos. */
export const CATALOG: Record<ColorwayId, Product> = {
  lime: {
    price: 200_000,
    sizes: SIZES,
    chart: SHORTS_CHART,
    photos: [
      { src: limeFront, shot: "Front", alt: "The shorts laid flat: white mesh with a green doodle line and lime hibiscus." },
      { src: limeHem, shot: "Hem", alt: "Close-up of a leg hem: white mesh, lime hibiscus and a green BA monogram." },
      {
        src: limeWithTee,
        shot: "With tee",
        alt: "The shorts laid out with a white tee, its back printed with a lime Ballers Addict arc.",
      },
    ],
  },
  grape: {
    price: 200_000,
    sizes: SIZES,
    chart: SHORTS_CHART,
    photos: [
      { src: grapeFront, shot: "Front", alt: "The shorts laid flat: lilac mesh with pink hibiscus and a pale line." },
      { src: grapeHem, shot: "Hem", alt: "Close-up of a leg hem: lilac mesh, pink hibiscus and a white BA monogram." },
    ],
  },
  orange: {
    // The catalog prints no price for the orange pair yet.
    sizes: SIZES,
    chart: SHORTS_CHART,
    photos: [
      { src: orangeFront, shot: "Front", alt: "The shorts laid flat: orange mesh with rose hibiscus and a pink line." },
      { src: orangeHem, shot: "Hem", alt: "Close-up of a leg hem: orange mesh, pink hibiscus and a white BA monogram." },
      {
        src: orangeWithTee,
        shot: "With tee",
        alt: "The shorts laid out with a white tee, its back printed with a coral Ballers Addict script.",
      },
    ],
  },
  tide: {
    price: 200_000,
    sizes: SIZES,
    chart: SHORTS_CHART,
    photos: [
      { src: tideFront, shot: "Front", alt: "The shorts laid flat: deep blue mesh with yellow hibiscus outlines and a sky line." },
      { src: tideHem, shot: "Hem", alt: "Close-up of a leg hem: blue mesh, a sky line and a pale yellow BA monogram." },
      {
        src: tideWithTee,
        shot: "With tee",
        alt: "The shorts laid out with a white tee, a sky blue BA monogram on its chest.",
      },
    ],
  },
  blackout: {
    price: 200_000,
    sizes: SIZES,
    chart: SHORTS_CHART,
    photos: [
      { src: blackoutFront, shot: "Front", alt: "The shorts laid flat: black mesh with white line work and a sky blue BA monogram." },
      { src: blackoutHem, shot: "Hem", alt: "Close-up of a leg hem: black mesh, white line work and a sky blue BA monogram." },
      {
        src: blackoutWithTee,
        shot: "With tee",
        alt: "The shorts laid out with a white tee, its back printed with a black Ballers Addict script.",
      },
    ],
  },
};

const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** "Rp 200.000": rupiah as Indonesians write them, with no decimals. */
// Currency spacing differs between browser and Node ICU releases. Keep the
// prefix explicit so the catalog's server and client text hydrate identically.
export const formatPrice = (idr: number) => `Rp\u00a0${rupiah.format(idr)}`;
