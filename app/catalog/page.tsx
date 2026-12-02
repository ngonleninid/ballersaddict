import type { Metadata } from "next";
import { ProductCatalog } from "@/components/site/product-catalog";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "The catalog — Ballers Addict",
  description:
    "Every Ballers Addict piece in one place: five colourways of graffiti-print shorts, tees, crewnecks and hoodies, with prices and size charts.",
  openGraph: {
    title: "The catalog — Ballers Addict",
    description: "Drop 01 shorts, tees, crewnecks and hoodies, with prices and size charts.",
    type: "website",
  },
};

export default function CatalogPage() {
  return (
    <>
      <SiteHeader />
      {/* Clears the fixed header, which the home page leaves to the hero. */}
      <main className="flex-1 pt-20 sm:pt-24">
        <ProductCatalog />
      </main>
      <SiteFooter />
    </>
  );
}
