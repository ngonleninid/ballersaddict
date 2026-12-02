import Link from "next/link";
import { APPAREL, APPAREL_CATEGORIES, type ApparelProduct } from "@/lib/apparel";
import { formatPrice } from "@/lib/catalog";
import { ApparelArt } from "./apparel-art";
import { ArrowRightIcon, ArrowUpRightIcon } from "./icons";

/** Where each fanned mockup sits on a card, by how many there are. */
const FAN = {
  2: [
    "left-[-2%] top-[12%] w-[66%] -rotate-[8deg] group-hover:-translate-x-2 group-hover:-rotate-[14deg]",
    "right-[-2%] top-[22%] w-[66%] rotate-[8deg] group-hover:translate-x-2 group-hover:rotate-[14deg]",
  ],
  3: [
    "left-[-9%] top-[20%] w-[60%] -rotate-[12deg] group-hover:-translate-x-3 group-hover:-rotate-[18deg]",
    "right-[-9%] top-[20%] w-[60%] rotate-[12deg] group-hover:translate-x-3 group-hover:rotate-[18deg]",
    "left-[18%] top-[9%] z-10 w-[64%] group-hover:-translate-y-2 group-hover:scale-105",
  ],
};

/** Backs first, since that's where most prints are; a lone piece shows both sides. */
function views(pieces: ApparelProduct[]) {
  if (pieces.length === 1) return [{ product: pieces[0], side: "back" as const }, { product: pieces[0], side: "front" as const }];
  return pieces.slice(0, 3).map((product) => ({ product, side: "back" as const }));
}

/** The apparel categories as cards into the catalog. The shorts get the lineup right below. */
export function CategoryShowcase() {
  const categories = APPAREL_CATEGORIES.map((category) => {
    const pieces = APPAREL.filter((product) => product.category === category.id);
    const prices = pieces.flatMap((product) => product.price ?? []);
    return { ...category, pieces, from: prices.length ? Math.min(...prices) : undefined };
  }).filter((category) => category.pieces.length);

  return (
    <section id="categories" aria-labelledby="categories-title" className="mx-auto max-w-[1500px] px-5 pt-20 sm:px-10 sm:pt-28">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em]">Drop 01 — Shop by category</p>
          <h2 id="categories-title" className="font-display mt-4 text-[clamp(2.75rem,7vw,6.5rem)] font-extrabold leading-[0.88]">
            More than
            <br />
            <span className="sticker mt-2 rotate-1 bg-bubblegum">shorts.</span>
          </h2>
        </div>
        <div className="max-w-sm">
          <p className="text-lg text-ink/75">The graffiti doesn&rsquo;t stop at the waistband. Pick a category, or browse every piece.</p>
          <Link
            href="/catalog"
            className="mt-5 inline-flex items-center gap-3 rounded-full border-2 border-ink bg-paper px-5 py-3 font-medium shadow-[3px_3px_0_var(--ink)] transition-[rotate,scale,background-color] duration-300 ease-spring hover:-rotate-2 hover:scale-105 hover:bg-sun focus-visible:-rotate-2 focus-visible:scale-105 focus-visible:bg-sun focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-dashed focus-visible:outline-ink"
          >
            See the full catalog
            <ArrowRightIcon />
          </Link>
        </div>
      </div>

      <ul className="-mx-5 mt-10 flex scroll-px-5 snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain px-5 pb-3 pt-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:p-0">
        {categories.map((category, index) => {
          const shown = views(category.pieces);
          return (
            <li key={category.id} className="w-[78%] shrink-0 snap-start sm:w-auto">
              <Link href={`/catalog?category=${category.id}`} className="group block rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
                <div className="relative aspect-square overflow-hidden rounded-[22px] border-2 border-ink bg-paper shadow-[4px_4px_0_var(--ink)] transition-[background-color,translate,box-shadow] duration-300 ease-spring group-hover:-translate-y-1 group-hover:bg-sun group-hover:shadow-[6px_8px_0_var(--ink)]">
                  <span className="absolute left-5 top-4 font-mono text-xs text-ink/50" aria-hidden>
                    BA / {String(index + 1).padStart(2, "0")}
                  </span>
                  <div aria-hidden>
                    {shown.map((view, i) => (
                      <ApparelArt
                        key={`${view.product.id}-${view.side}`}
                        product={view.product}
                        side={view.side}
                        decorative
                        className={`absolute drop-shadow-[-3px_3px_0_rgb(11_11_12_/_0.15)] transition-transform duration-500 ease-spring ${FAN[shown.length as 2 | 3][i]}`}
                      />
                    ))}
                  </div>
                  <span className="absolute bottom-4 right-4 grid size-11 place-items-center rounded-full border-2 border-ink bg-sun text-xl transition-transform group-hover:rotate-45 group-hover:bg-paper" aria-hidden>
                    <ArrowUpRightIcon />
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="font-display text-3xl font-extrabold">{category.label}</h3>
                  <p className="text-sm font-semibold">
                    {category.pieces.length} {category.pieces.length === 1 ? "piece" : "pieces"}{category.from !== undefined && ` · from ${formatPrice(category.from)}`}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
