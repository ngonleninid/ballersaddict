"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { APPAREL, APPAREL_CATEGORIES } from "@/lib/apparel";
import { CATALOG, formatPrice } from "@/lib/catalog";
import { COLORWAYS, type ColorwayId } from "@/lib/colorways";
import { ApparelArt } from "./apparel-art";
import { ApparelDialog } from "./apparel-dialog";
import { ArrowDownRightIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "./icons";
import { ProductDialog } from "./product-dialog";
import { SizeGuide, type GarmentCategory } from "./size-guide";
import { ShortsArt } from "./shorts-art";

const CATEGORIES = [
  { id: "all", label: "All", count: COLORWAYS.length + APPAREL.length },
  { id: "shorts", label: "Shorts", count: COLORWAYS.length },
  ...APPAREL_CATEGORIES.map(({ id, label }) => ({ id, label, count: APPAREL.filter((p) => p.category === id).length })),
] as const;
type Category = (typeof CATEGORIES)[number]["id"];
const KINDS = { shorts: "Graffiti basketball shorts", ...Object.fromEntries(APPAREL_CATEGORIES.map((c) => [c.id, c.kind])) } as Record<Exclude<Category, "all">, string>;
const PIECES = [
  ...COLORWAYS.map((colorway) => ({ ...CATALOG[colorway.id], id: colorway.id, name: colorway.name, category: "shorts" as const, accent: colorway.palette.bloom, colorway })),
  ...APPAREL,
];

const unsubscribed = () => () => {};
/** `?category=` from the URL, read after hydration so the prerendered page still opens on All. */
function useLinkedCategory() {
  const search = useSyncExternalStore(unsubscribed, () => window.location.search, () => "");
  const wanted = new URLSearchParams(search).get("category");
  return CATEGORIES.find((item) => item.id === wanted)?.id ?? null;
}

/** Original vector mockups, with garment-specific sizes and front/back views. */
export function ProductCatalog() {
  const track = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<ColorwayId | null>(null);
  const [openApparel, setOpenApparel] = useState<string | null>(null);
  // The URL's category (/catalog?category=tees, from the home page's cards) applies until a filter is picked.
  const linked = useLinkedCategory();
  const [picked, setPicked] = useState<Category | null>(null);
  const category = picked ?? linked ?? "all";
  const [pickedGuide, setGuideCategory] = useState<GarmentCategory | null>(null);
  const guideCategory = pickedGuide ?? (linked && linked !== "all" ? linked : "shorts");
  const [edge, setEdge] = useState({ start: true, end: false });
  const pieces = PIECES.filter((item) => category === "all" || item.category === category);
  const choose = (id: Category) => {
    setPicked(id);
    if (id !== "all") setGuideCategory(id);
  };

  useEffect(() => {
    const el = track.current!;
    const update = () => setEdge({ start: el.scrollLeft < 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [category]);

  const step = (direction: number) => {
    const el = track.current!;
    const first = el.children[0] as HTMLElement;
    const gap = parseFloat(getComputedStyle(el).gap);
    el.scrollBy({
      left: direction * (first.offsetWidth + gap),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  const control = "grid size-11 place-items-center rounded-full border-2 border-ink bg-paper text-xl transition-colors enabled:hover:bg-sun disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";

  return (
    <section id="catalog" aria-labelledby="catalog-title" className="scroll-mt-24 border-y-2 border-ink bg-[#f0eee7] py-14 sm:py-20">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em]">Drop 01 / The catalog</p>
            <h1 id="catalog-title" className="font-display mt-4 text-[clamp(2.75rem,6vw,5.5rem)] font-extrabold leading-[0.9]">Made for your rotation.</h1>
          </div>
          <a href="#catalog-sizing" className="rounded-full border-2 border-ink px-5 py-3 text-sm font-semibold transition-colors hover:bg-sun focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">Find your size <ArrowDownRightIcon /></a>
        </div>
        <div className="mt-8 flex items-center justify-between gap-4 border-t border-ink/20 pt-4">
          <p className="font-mono text-xs uppercase tracking-[0.16em]">{PIECES.length} pieces. One obsession.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => step(-1)} disabled={edge.start} aria-label="Previous products" aria-controls="catalog-track" className={control}><ArrowLeftIcon /></button>
            <button type="button" onClick={() => step(1)} disabled={edge.end} aria-label="Next products" aria-controls="catalog-track" className={control}><ArrowRightIcon /></button>
          </div>
        </div>
        <div role="group" aria-label="Product categories" className="mt-5 flex flex-wrap gap-2">
          {CATEGORIES.map((item) => <button key={item.id} type="button" aria-pressed={category === item.id} aria-controls="catalog-track" onClick={() => choose(item.id)} className="rounded-full border-2 border-ink px-4 py-2 text-sm font-semibold transition-colors hover:bg-sun aria-pressed:bg-ink aria-pressed:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blaze">{item.label} <span className="ml-1 text-xs opacity-60">{item.count}</span></button>)}
        </div>
        <ul
          key={category}
          ref={track}
          id="catalog-track"
          aria-label={`Drop 01 ${category === "all" ? "products" : category}`}
          onScroll={(event) => {
            const el = event.currentTarget;
            setEdge({ start: el.scrollLeft < 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
          }}
          className="mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain pb-5 [scrollbar-width:thin]"
        >
          {pieces.map((product) => {
            const index = PIECES.findIndex((item) => item.id === product.id);
            return (
              <li key={product.id} className="basis-[83%] shrink-0 snap-start sm:basis-[47%] lg:basis-[calc((100%-2.5rem)/3)]">
                <button type="button" onClick={() => "colorway" in product ? setOpen(product.colorway.id) : setOpenApparel(product.id)} aria-label={`View ${product.name} details and sizes`} className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
                  <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[22px] border-2 border-ink bg-paper transition-colors group-hover:bg-white">
                    <span className="absolute left-5 top-4 font-mono text-xs text-ink/50">BA / {String(index + 1).padStart(2, "0")}</span>
                    <span className="absolute right-5 top-4 size-4 rounded-full border border-ink/30" style={{ backgroundColor: product.accent }} aria-hidden />
                    {"colorway" in product ? <ShortsArt colorway={product.colorway.id} aria-hidden className="w-[85%] transition-transform duration-500 ease-spring group-hover:-rotate-3 group-hover:scale-105" /> : (
                      <div className="relative size-full" aria-hidden>
                        <ApparelArt product={product} side="back" decorative className="absolute left-[2%] top-[8%] w-[76%] -rotate-6 transition-transform duration-500 ease-spring group-hover:-translate-x-2 group-hover:-rotate-12" />
                        <ApparelArt product={product} side="front" decorative className="absolute bottom-[3%] right-[-1%] w-[76%] rotate-6 drop-shadow-[-3px_3px_0_rgb(11_11_12_/_0.15)] transition-transform duration-500 ease-spring group-hover:translate-x-2 group-hover:rotate-12" />
                        <span className="absolute bottom-5 left-5 font-mono text-[10px] uppercase tracking-widest text-ink/50">Front + back</span>
                      </div>
                    )}
                    <span className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full border-2 border-ink bg-sun text-xl transition-transform group-hover:rotate-45" aria-hidden><ArrowUpRightIcon /></span>
                  </div>
                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-extrabold">{product.name}</h2>
                      <p className="mt-1 text-sm text-ink/60">{KINDS[product.category]}</p>
                    </div>
                    <p className="shrink-0 pt-1 text-sm font-semibold">{product.price === undefined ? "Ask for price" : formatPrice(product.price)}</p>
                  </div>
                  <p className="mt-3 font-mono text-xs tracking-[0.15em] text-ink/60">{product.sizes.join(" / ")}</p>
                </button>
              </li>
            );
          })}
        </ul>
        <SizeGuide value={guideCategory} onChange={setGuideCategory} />
      </div>
      <ProductDialog colorway={open} onSelect={setOpen} onClose={() => setOpen(null)} illustrationOnly />
      <ApparelDialog productId={openApparel} onSelect={setOpenApparel} onClose={() => setOpenApparel(null)} />
    </section>
  );
}
