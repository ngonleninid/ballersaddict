import Image from "next/image";
import type { ApparelProduct } from "@/lib/apparel";

/** Transparent SVG mockups: original Illustrator paths, or traced for the Halloween pieces. Vectors need no resizing. */
export function ApparelArt({ product, side, className = "", decorative = false }: {
  product: ApparelProduct;
  side: "front" | "back";
  className?: string;
  decorative?: boolean;
}) {
  return <Image src={`/art/apparel/${product.id}-${side}.svg`} width={900} height={900} alt={decorative ? "" : `${product.name}, ${side} vector mockup`} className={className} draggable={false} unoptimized />;
}
