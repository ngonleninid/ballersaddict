import { SIZES, type SizeChart } from "./catalog";

/** From the brand's size chart tshirt.jpg and size chart crewneck.jpg, and the hoodie chart the client sent. */
export const TEE_CHART: SizeChart = {
  garment: "Tee",
  measures: [{ letter: "A", name: "Length" }, { letter: "B", name: "Chest width" }],
  rows: { S: [73.5, 55.5], M: [75, 57], L: [76.5, 58.5], XL: [78, 60], XXL: [79.5, 61.5] },
};
export const CREWNECK_CHART: SizeChart = {
  garment: "Crewneck",
  measures: [{ letter: "A", name: "Length" }, { letter: "B", name: "Chest width" }],
  rows: { S: [65, 51], M: [67, 53], L: [70, 56], XL: [73, 61], XXL: [76, 64] },
};
/** The client's chart: panjang (P), lingkaran dada (LD, all the way round) and lengan (L). It has no 3XL; its 2XL is XXL. */
export const HOODIE_CHART: SizeChart = {
  garment: "Hoodie",
  measures: [{ letter: "A", name: "Length" }, { letter: "B", name: "Chest circumference" }, { letter: "C", name: "Sleeve length" }],
  rows: { S: [65, 102, 59], M: [67, 106, 60], L: [70, 112, 61], XL: [73, 122, 62], XXL: [76, 128, 63] },
  note: "B goes all the way around the chest. Each piece can be 1–2.5 cm off.",
};

export type ApparelProduct = {
  id: string;
  name: string;
  category: "tees" | "crewnecks" | "hoodies";
  price: number;
  accent: string;
  description: string;
  sizes: typeof SIZES;
  chart: SizeChart;
};

/** The apparel categories in catalog order. The shorts are the colourways in `lib/colorways.ts`. */
export const APPAREL_CATEGORIES = [
  { id: "tees", label: "Tees", kind: "Graphic tee" },
  { id: "crewnecks", label: "Crewnecks", kind: "Graphic crewneck" },
  { id: "hoodies", label: "Hoodies", kind: "Graphic hoodie" },
] as const satisfies readonly { id: ApparelProduct["category"]; label: string; kind: string }[];

/**
 * Names, prices and front/back artwork are taken from Asset katalog.ai, except
 * the Halloween pieces, whose artwork is traced from the client's mockups.
 */
export const APPAREL: ApparelProduct[] = [
  { id: "pink-logo-tee", name: "Pink Logo Tee", category: "tees", price: 180_000, accent: "#f99bb4", description: "White tee. Pink chest monogram, oversized Ballers Addict script on the back.", sizes: SIZES, chart: TEE_CHART },
  { id: "black-logo-tee", name: "Black Logo Tee", category: "tees", price: 180_000, accent: "#231f20", description: "White tee. Black chest monogram and a bold script back print.", sizes: SIZES, chart: TEE_CHART },
  { id: "blue-curve-tee", name: "Blue Curve Tee", category: "tees", price: 180_000, accent: "#93bfe8", description: "White tee. Blue BA on the chest, curved Ballers Addict lettering across the back.", sizes: SIZES, chart: TEE_CHART },
  { id: "green-curve-tee", name: "Green Curve Tee", category: "tees", price: 180_000, accent: "#b2cf54", description: "White tee. Green BA on the chest, curved Ballers Addict lettering across the back.", sizes: SIZES, chart: TEE_CHART },
  { id: "courtside-icon-crewneck", name: "Courtside Icon Crewneck", category: "crewnecks", price: 250_000, accent: "#07965d", description: "Black crewneck. Graffiti lettering up front, four courtside icons on the back.", sizes: SIZES, chart: CREWNECK_CHART },
  { id: "courtside-icon-white-crewneck", name: "Courtside Icon White Crewneck", category: "crewnecks", price: 250_000, accent: "#f6f6f6", description: "White crewneck. Graffiti lettering up front, four courtside icons on the back.", sizes: SIZES, chart: CREWNECK_CHART },
  { id: "courtside-icon-lowback-crewneck", name: "Courtside Icon Lowback Crewneck", category: "crewnecks", price: 250_000, accent: "#f7ca19", description: "Black crewneck. Four chest icons and a graffiti script print just above the back hem.", sizes: SIZES, chart: CREWNECK_CHART },
  { id: "courtside-icon-lowback-white-crewneck", name: "Courtside Icon Lowback White Crewneck", category: "crewnecks", price: 250_000, accent: "#e53c55", description: "White crewneck. Four chest icons and a graffiti script print just above the back hem.", sizes: SIZES, chart: CREWNECK_CHART },
  { id: "courtside-icon-sleeve-crewneck", name: "Courtside Icon Sleeve Crewneck", category: "crewnecks", price: 250_000, accent: "#ff8238", description: "Black crewneck. Ballers Addict lettering down one sleeve, four icons down the other.", sizes: SIZES, chart: CREWNECK_CHART },
  { id: "halloween-crewneck", name: "Halloween Crewneck", category: "crewnecks", price: 250_000, accent: "#a27ab5", description: "White crewneck. Orange Hoops Spooks script up front, a jack-o'-lantern basketball print across the back.", sizes: SIZES, chart: CREWNECK_CHART },
  { id: "halloween-hoodie", name: "Halloween Hoodie", category: "hoodies", price: 350_000, accent: "#f6922b", description: "Black hoodie. Orange Hoops Spooks script up front, a jack-o'-lantern basketball print across the back.", sizes: SIZES, chart: HOODIE_CHART },
];
