import type { BallVariant } from "@/components/art/basketball";
import { cms } from "@/lib/cms";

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

/**
 * The prints are drawn in code (`components/art/shorts/`), so their colours
 * live here with them. A shorts product in the CMS picks one by its id.
 */
const PRINTS: Record<ColorwayId, Pick<Colorway, "palette" | "ink">> = {
  lime: { palette: { base: "#f5edea", line: "#87b340", bloom: "#d5de24" }, ink: "#2f4a12" },
  grape: { palette: { base: "#9e6aac", line: "#e3c0db", bloom: "#f28db9" }, ink: "#ffffff" },
  orange: { palette: { base: "#f48044", line: "#f5a2af", bloom: "#ef5b82" }, ink: "#3b1405" },
  tide: { palette: { base: "#0d5072", line: "#6891b7", bloom: "#b0dab3" }, ink: "#ffffff" },
  blackout: { palette: { base: "#0b0b0c", line: "#ffffff", bloom: "#92c0e7" }, ink: "#ffffff" },
};

export const isColorway = (id: string | null | undefined): id is ColorwayId => !!id && Object.hasOwn(PRINTS, id);

/** The published shorts in lineup order, named and described in the CMS. */
export const COLORWAYS: Colorway[] = cms.products
  .filter((product) => product.category === "shorts")
  .map((product) => {
    if (!isColorway(product.colorway)) throw new Error(`Shorts ${product.slug}: colorway ${product.colorway} has no print in lib/colorways.ts.`);
    return { id: product.colorway, name: product.name, blurb: product.description, ...PRINTS[product.colorway] };
  });
