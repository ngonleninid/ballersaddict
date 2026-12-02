"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { DizzyHead } from "@/components/art/dizzy-head";
import { liftLoading } from "@/lib/loading";

/** Keep the screen up at least this long after navigation starts, in ms, so the spin registers. */
const MIN_SHOWN = 1800;
/** Lift anyway if the page still hasn't loaded by then. */
const MAX_WAIT = 8000;
/** The dive into the eye, then the hole opening onto the site, in ms. Match the CSS. */
const DIVE = 840;
const OPEN = 600;

const STARS = [
  { colour: "var(--sun)", angle: 0 },
  { colour: "var(--bubblegum)", angle: 120 },
  { colour: "var(--sky)", angle: 240 },
];

type Phase = "spinning" | "diving" | "gone";

/**
 * The first thing on every full load: the baller, hypnotised, with his
 * spiral eyes turning and stars circling his head. It is server-rendered, so
 * it spins before any script arrives. Once the page has loaded, the camera
 * dives into his right eye and the site opens up through it, on the hero's
 * close-up of the ball.
 */
export function LoadingScreen() {
  const root = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("spinning");

  useEffect(() => {
    const el = root.current!;
    const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((resolve) => timers.push(window.setTimeout(resolve, ms)));
    const loaded =
      document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((resolve) => window.addEventListener("load", () => resolve(), { once: true }));
    let cancelled = false;
    // Hold the page still underneath, keeping the scrollbar's space so nothing shifts.
    const html = document.documentElement;
    html.style.overflow = "hidden";
    html.style.scrollbarGutter = "stable";
    const unlock = () => {
      html.style.overflow = "";
      html.style.scrollbarGutter = "";
    };

    Promise.race([Promise.all([loaded, document.fonts.ready, wait(MIN_SHOWN - performance.now())]), wait(MAX_WAIT)]).then(
      async () => {
        if (cancelled) return;
        unlock();
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          liftLoading();
          setPhase("gone");
          return;
        }
        // Dive about the centre of the right spiral, where the hole opens.
        const eye = el.querySelector('[data-spiral="right"]')!.getBoundingClientRect();
        const stage = el.querySelector<HTMLElement>(".loading-stage")!.getBoundingClientRect();
        const x = eye.left + eye.width / 2;
        const y = eye.top + eye.height / 2;
        el.style.setProperty("--ix", `${x}px`);
        el.style.setProperty("--iy", `${y}px`);
        el.style.setProperty("--ox", `${x - stage.left}px`);
        el.style.setProperty("--oy", `${y - stage.top}px`);
        setPhase("diving");
        await wait(DIVE);
        if (cancelled) return;
        liftLoading();
        await wait(OPEN);
        if (!cancelled) setPhase("gone");
      },
    );
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      unlock();
    };
  }, []);

  if (phase === "gone") return null;
  return (
    <>
      <div ref={root} className="loading-screen" data-phase={phase} role="status">
        <div className="loading-rays" aria-hidden />
        <div className="loading-scene">
          <div className="loading-stage">
            <DizzyHead className="loading-head" />
            <div className="loading-orbit" aria-hidden>
              {STARS.map(({ colour, angle }) => (
                <span key={angle} className="loading-star" style={{ "--a": `${angle}deg` } as CSSProperties}>
                  <svg viewBox="-12 -12 24 24">
                    <path
                      d="M0-11C1-4 4-1 11 0C4 1 1 4 0 11C-1 4-4 1-11 0C-4-1-1-4 0-11Z"
                      fill={colour}
                      stroke="var(--ink)"
                      strokeWidth={1.6}
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              ))}
            </div>
          </div>
          <p className="font-display loading-copy">
            <span className="sticker -rotate-2 bg-paper">
              Getting hooked
              <span className="loading-dots" aria-hidden>
                <span>.</span>
                <span>.</span>
                <span>.</span>
              </span>
            </span>
          </p>
        </div>
        <div className="loading-ring" aria-hidden />
      </div>
      <noscript>
        <style>{".loading-screen{display:none}"}</style>
      </noscript>
    </>
  );
}
