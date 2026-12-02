"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BASKETBALL_BOXES, Basketball } from "@/components/art/basketball";
import { BURST_BOXES, Burst, type BurstVariant } from "@/components/art/burst";
import { LOGO_BOX, Logo } from "@/components/art/logo";
import { SHORTS_BOXES } from "@/components/art/shorts/boxes";
import { COLORWAYS, type ColorwayId } from "@/lib/colorways";
import { damp, onFrame } from "@/lib/motion";
import { ArrowRightIcon } from "./icons";
import { ProductDialog } from "./product-dialog";
import { ShortsArt } from "./shorts-art";

type Box = { x: number; y: number; width: number; height: number };

/** Position a box from the 2560 × 1440 lineup artboard as percentages. */
const place = (box: Box, extra: Record<string, string | number> = {}): CSSProperties => ({
  left: `${(box.x / 2560) * 100}%`,
  top: `${(box.y / 1440) * 100}%`,
  width: `${(box.width / 2560) * 100}%`,
  height: `${(box.height / 1440) * 100}%`,
  ...extra,
});

const BURSTS: BurstVariant[] = ["flare", "flareLow", "sun", "sunRight"];
/** Balls drop left to right; each pair of shorts lands once its ball settles. */
const DROP: Record<ColorwayId, number> = { lime: 0.2, blackout: 0.32, grape: 0.44, tide: 0.56, orange: 0.68 };
/** Paint order of the artwork; the logo sits between lime and blackout. */
const BALLS: ColorwayId[] = ["orange", "grape", "tide", "lime", "blackout"];
const SHORTS: ColorwayId[] = ["orange", "tide", "grape", "lime", "blackout"];
const SPIN: Record<ColorwayId, string> = { lime: "70s", grape: "-90s", orange: "80s", tide: "-60s", blackout: "100s" };
/** How far a tag keeps inside the edges of the lineup, in px: the phone gutter. */
const TAG_INSET = 20;

const byId = Object.fromEntries(COLORWAYS.map((c) => [c.id, c]));

/**
 * The Drop 01 product shot, assembled live, with a dialog per colourway.
 * `collection`, the photo slider, sits between the heading and the shot.
 */
export function Lineup({ collection }: { collection?: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState<ColorwayId | null>(null);
  const [open, setOpen] = useState<ColorwayId | null>(null);

  // Hide the pieces until the lineup scrolls into view, then drop them in.
  // Without JS nothing is hidden, so the composition still shows.
  useEffect(() => {
    const el = stage.current!;
    if (el.getBoundingClientRect().top > window.innerHeight * 0.75) el.dataset.armed = "";
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.in = "";
        seen.disconnect();
      },
      { threshold: 0.25 },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  // Pointer parallax: one pair of CSS variables, each piece scales it by depth.
  useEffect(() => {
    const el = stage.current!;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      target.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
    };
    const stop = onFrame((_, dt) => {
      now.x = damp(now.x, target.x, 5, dt);
      now.y = damp(now.y, target.y, 5, dt);
      el.style.setProperty("--mx", now.x.toFixed(4));
      el.style.setProperty("--my", now.y.toFixed(4));
    });
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      stop();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Pick up a pair and keep its tag on screen. Where the lineup scrolls, a pair
  // reached with the keyboard first comes to the middle; a tag that would still
  // cross an edge, as at either end, is nudged back in.
  const take = (pair: HTMLElement, id: ColorwayId, centre: boolean) => {
    setHot(id);
    const strip = stage.current!.parentElement!;
    const view = strip.getBoundingClientRect();
    const mid = (r: DOMRect) => r.left + r.width / 2;
    if (centre) strip.scrollTo({ left: strip.scrollLeft + mid(pair.getBoundingClientRect()) - mid(view) });
    const tag = pair.querySelector<HTMLElement>(".lineup-tag")!;
    const at = mid(pair.getBoundingClientRect());
    const half = tag.offsetWidth / 2 + TAG_INSET;
    const min = Math.max(view.left, 0) + half;
    const max = Math.min(view.right, document.documentElement.clientWidth) - half;
    tag.style.setProperty("--nudge", `${Math.min(Math.max(at, min), max) - at}px`);
  };

  const shorts = (id: ColorwayId) => {
    const c = byId[id];
    return (
      <button
        key={id}
        type="button"
        onClick={() => setOpen(id)}
        onPointerEnter={(e) => take(e.currentTarget, id, false)}
        onPointerLeave={() => setHot(null)}
        onFocus={(e) => take(e.currentTarget, id, e.currentTarget.matches(":focus-visible"))}
        onBlur={() => setHot(null)}
        aria-label={`${c.name}: take a closer look`}
        className="lineup-item lineup-shorts group absolute snap-center outline-none"
        style={place(SHORTS_BOXES[id], { "--d": `${DROP[id] + 0.55}s`, "--depth": 2.2 })}
      >
        <ShortsArt colorway={id} aria-hidden className="lineup-shorts-art size-full" />
        <span className="lineup-tag pointer-events-none absolute top-0 whitespace-nowrap rounded-full border-2 border-ink bg-paper px-3 py-1 text-sm font-semibold shadow-[3px_3px_0_var(--ink)]">
          {c.name} <ArrowRightIcon />
        </span>
      </button>
    );
  };

  return (
    <section id="lineup" aria-labelledby="lineup-title" className="relative overflow-x-clip pb-16 pt-20 sm:pb-28">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-6 px-5 sm:px-10 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em]">Drop 01 — The lineup</p>
          <h2 id="lineup-title" className="font-display mt-4 text-[clamp(2.75rem,7vw,6.5rem)] font-extrabold leading-[0.88]">
            Five colourways.
            <br />
            <span className="sticker mt-2 -rotate-1 bg-sun">One obsession.</span>
          </h2>
        </div>
        <div className="max-w-sm">
          <p className="text-lg text-ink/75">
            The same graffiti print (angry baller faces, hibiscus blooms and a whole lot of BY) in five moods.
            Pick a pair to look closer.
          </p>
        </div>
      </div>

      {collection && (
        // Above the stage, so the dropping balls fall behind the photos.
        <div id="collection" className="relative z-10 mt-14 scroll-mt-24 sm:mt-20">
          {collection}
        </div>
      )}

      {/* Swiping makes this a scroll box, which would clip the balls and bursts
          poking above and below the stage; the padding makes room for them. */}
      <div className="mt-[calc(2.5rem-6vw)] overflow-x-auto overscroll-x-contain px-5 pb-[9vw] pt-[6vw] [scrollbar-width:none] snap-x snap-mandatory md:mt-10 md:overflow-visible md:px-10 md:py-0">
        <div
          ref={stage}
          className="lineup relative mx-auto aspect-[16/9] w-[230vw] max-w-[1500px] md:w-full"
        >
          {BURSTS.map((v, i) => (
            <div
              key={v}
              className="lineup-item lineup-burst absolute"
              style={place(BURST_BOXES[v], { "--d": `${i * 0.08}s`, "--depth": -0.8 })}
            >
              <Burst variant={v} className="size-full" />
            </div>
          ))}
          {BALLS.map((id) => (
            <div
              key={id}
              data-hot={hot === id || undefined}
              className="lineup-item lineup-ball absolute"
              style={place(BASKETBALL_BOXES[id], { "--d": `${DROP[id]}s`, "--depth": 1, "--spin": SPIN[id] })}
            >
              <div className="lineup-ball-bounce size-full">
                <Basketball variant={id} className="lineup-ball-spin size-full" />
              </div>
            </div>
          ))}
          {SHORTS.slice(0, 4).map(shorts)}
          <div className="lineup-item lineup-logo absolute" style={place(LOGO_BOX, { "--d": "1.6s", "--depth": 1.4 })}>
            <Logo className="size-full" title="" />
          </div>
          {shorts("blackout")}
        </div>
      </div>
      <p className="mt-4 px-5 font-mono text-xs uppercase tracking-[0.3em] md:hidden" aria-hidden>
        Swipe the lineup <ArrowRightIcon />
      </p>

      <ProductDialog colorway={open} onSelect={setOpen} onClose={() => setOpen(null)} />
    </section>
  );
}
