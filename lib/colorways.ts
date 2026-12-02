import type { BallVariant } from "@/components/art/basketball";

export type ColorwayId = BallVariant;

export type Colorway = {
  id: ColorwayId;
  name: string;
  /** One line on how the print reads. */
  blurb: string;
  /** Base, line and bloom colours of the print, from the artwork. */
  palette: { base: string; line: string; bloom: string };
  /** Text colour that reads on `palette.base`. */
  ink: string;
};

/** Drop 01, in lineup order. */
export const COLORWAYS: Colorway[] = [
  {
    id: "lime",
    name: "Lime Urban Doodle Shortpants",
    blurb: "Cream base, lime hibiscus and a green graffiti line.",
    palette: { base: "#f5edea", line: "#87b340", bloom: "#d5de24" },
    ink: "#2f4a12",
  },
  {
    id: "grape",
    name: "Purple Urban Doodle Shortpants",
    blurb: "Lilac base, bubblegum hibiscus and a pale pink line.",
    palette: { base: "#9e6aac", line: "#e3c0db", bloom: "#f28db9" },
    ink: "#ffffff",
  },
  {
    id: "orange",
    name: "Orange Urban Doodle Shortpants",
    blurb: "Tangerine base, rose hibiscus and a candy pink line.",
    palette: { base: "#f48044", line: "#f5a2af", bloom: "#ef5b82" },
    ink: "#3b1405",
  },
  {
    id: "tide",
    name: "Blue Urban Doodle Shortpants",
    blurb: "Deep teal base, mint-outlined hibiscus and a sky line.",
    palette: { base: "#0d5072", line: "#6891b7", bloom: "#b0dab3" },
    ink: "#ffffff",
  },
  {
    id: "blackout",
    name: "Black Urban Doodle Shortpants",
    blurb: "Jet black, white line work and a sky blue monogram.",
    palette: { base: "#0b0b0c", line: "#ffffff", bloom: "#92c0e7" },
    ink: "#ffffff",
  },
];
