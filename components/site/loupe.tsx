"use client";

import { useEffect, useRef, useState } from "react";
import { Basketball } from "@/components/art/basketball";
import { SHORTS_BOXES } from "@/components/art/shorts/boxes";
import { COLORWAYS, type ColorwayId } from "@/lib/colorways";
import { damp, onFrame } from "@/lib/motion";
import { ShortsArt } from "./shorts-art";

const ZOOM = 2.6;
/** Lens diameter as a share of the frame width. */
const LENS = 0.34;

/**
 * A magnifier over the print. The zoomed copy is laid out at full size, not
 * scaled, so the vectors stay sharp, and only translations change per frame.
 */
export function Loupe() {
  const [colorway, setColorway] = useState<ColorwayId>("blackout");
  const frame = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const zoomed = useRef<HTMLDivElement>(null);
  const box = SHORTS_BOXES[colorway];

  useEffect(() => {
    const el = frame.current!;
    const glass = lens.current!;
    const inner = zoomed.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const at = { x: 0.42, y: 0.4 };
    let target: { x: number; y: number } | null = null;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      target = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    };
    const onLeave = () => {
      target = null;
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);

    const born = performance.now();
    const tick = (now: number, dt: number) => {
      const t = (now - born) / 1000;
      // With no mouse on it, the lens drifts over the print on its own.
      const tour = reduced
        ? { x: 0.42, y: 0.4 }
        : { x: 0.5 + Math.sin(t * 0.37) * 0.27, y: 0.45 + Math.sin(t * 0.53 + 1) * 0.2 };
      const goal = target ?? tour;
      at.x = damp(at.x, goal.x, target ? 14 : 3, dt);
      at.y = damp(at.y, goal.y, target ? 14 : 3, dt);
      const w = el.clientWidth;
      const h = el.clientHeight;
      const d = w * LENS;
      const x = at.x * w;
      const y = at.y * h;
      glass.style.width = glass.style.height = `${d}px`;
      glass.style.transform = `translate3d(${x - d / 2}px, ${y - d / 2}px, 0)`;
      inner.style.width = `${w * ZOOM}px`;
      inner.style.height = `${h * ZOOM}px`;
      inner.style.transform = `translate3d(${d / 2 - x * ZOOM}px, ${d / 2 - y * ZOOM}px, 0)`;
    };

    let stop: (() => void) | null = null;
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !stop) stop = onFrame(tick);
      else if (!entry.isIntersecting && stop) {
        stop();
        stop = null;
      }
    });
    seen.observe(el);
    return () => {
      stop?.();
      seen.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const current = COLORWAYS.find((c) => c.id === colorway)!;

  return (
    <section id="details" aria-labelledby="details-title" className="relative overflow-hidden bg-ink py-24 text-paper sm:py-32">
      <div className="mx-auto grid max-w-[1500px] items-center gap-14 px-5 sm:px-10 lg:grid-cols-[1fr_1.35fr]">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-sun">Up close</p>
          <h2 id="details-title" className="font-display mt-4 text-[clamp(2.75rem,6.5vw,6rem)] font-extrabold leading-[0.88]">
            Every inch is
            <br />a <span className="sticker -rotate-2 bg-bubblegum text-ink">doodle.</span>
          </h2>
          <p className="mt-6 max-w-md text-lg text-paper/75">
            Angry baller faces, hibiscus blooms, a number one and more BYs than we can count. Run the lens over
            the print, or let it wander.
          </p>
          <fieldset className="mt-10">
            <legend className="mb-3 font-mono text-xs uppercase tracking-[0.3em] text-paper/60">
              Now viewing · {current.name}
            </legend>
            <div className="flex gap-3">
              {COLORWAYS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColorway(c.id)}
                  aria-pressed={c.id === colorway}
                  aria-label={c.name}
                  title={c.name}
                  className="size-12 rounded-full transition-transform duration-300 ease-spring hover:-translate-y-1 aria-pressed:scale-110 aria-pressed:ring-4 aria-pressed:ring-sun aria-pressed:ring-offset-4 aria-pressed:ring-offset-ink"
                >
                  <Basketball variant={c.id} className="size-full" />
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div
          ref={frame}
          className="relative mx-auto w-full max-w-[820px] cursor-none"
          style={{ aspectRatio: `${box.width} / ${box.height}` }}
        >
          <ShortsArt
            key={colorway}
            colorway={colorway}
            role="img"
            aria-label={current.name}
            className="loupe-art absolute inset-0 size-full"
          />
          <div
            ref={lens}
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 overflow-hidden rounded-full bg-ink shadow-[0_0_0_4px_var(--sun),8px_10px_0_4px_rgb(0_0_0_/_0.45)]"
          >
            <div ref={zoomed} className="absolute left-0 top-0 will-change-transform">
              <ShortsArt colorway={colorway} className="size-full" />
            </div>
            <span className="absolute bottom-[8%] left-1/2 -translate-x-1/2 rounded-full bg-ink px-2 py-0.5 font-mono text-[0.65rem] text-sun">
              ×{ZOOM}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
