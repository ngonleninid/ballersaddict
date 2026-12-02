import { BallerRig } from "@/components/art/baller-rig";
import { DunkScene } from "@/components/art/dunk-scene";
import { CategoryShowcase } from "@/components/site/category-showcase";
import { DunkHero } from "@/components/site/dunk-hero";
import { FindUs } from "@/components/site/find-us";
import { Lineup } from "@/components/site/lineup";
import { Loupe } from "@/components/site/loupe";
import { Manifesto } from "@/components/site/manifesto";
import { Marquee } from "@/components/site/marquee";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { TalentBanner } from "@/components/site/talent-banner";
import { CURRENT_COLLECTION } from "@/lib/collections";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <DunkHero skip={{ href: "#collection", label: `See the ${CURRENT_COLLECTION.label} lookbook` }}>
          <DunkScene />
          <BallerRig />
        </DunkHero>
        <Marquee />
        <TalentBanner collection={CURRENT_COLLECTION} />
        <CategoryShowcase />
        <Lineup />
        <Loupe />
        <Manifesto />
        <FindUs />
      </main>
      <SiteFooter />
    </>
  );
}
