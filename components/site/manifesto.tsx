"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Basketball } from "@/components/art/basketball";
import { Burst } from "@/components/art/burst";
import { Logo } from "@/components/art/logo";
import { damp, onFrame, progress } from "@/lib/motion";

const TEXT =
  "For the ones who stay until the court lights cut out. Loud prints, easy fits and a little attitude in every pair. Addicted to the game, and to looking good playing it.";
const LOUD = new Set(["Loud", "prints,", "Addicted"]);
const WORDS = TEXT.split(" ");

/**
 * The brand line, lit word by word as it scrolls past. One CSS variable per
 * frame drives every word, so the work stays in CSS.
 */
export function Manifesto() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = section.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      el.style.setProperty("--p", "1");
      return;
    }
    let p = 0;
    let stop: (() => void) | null = null;
    const tick = (_: number, dt: number) => {
      const r = el.getBoundingClientRect();
      const target = progress(window.innerHeight - r.top, window.innerHeight * 0.35, r.height + window.innerHeight * 0.1);
      p = damp(p, target, 6, dt);
      el.style.setProperty("--p", p.toFixed(4));
    };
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
    };
  }, []);

  return (
    <section
      ref={section}
      id="story"
      aria-labelledby="story-title"
      className="manifesto relative overflow-hidden px-5 py-32 sm:px-10 sm:py-44"
      style={{ "--words": WORDS.length } as CSSProperties}
    >
      <div aria-hidden className="manifesto-float absolute -bottom-20 -right-10 w-28 sm:bottom-auto sm:-left-10 sm:right-auto sm:top-16 sm:w-56" style={{ "--rate": -160 } as CSSProperties}>
        <Basketball variant="orange" className="w-full" />
      </div>
      <div aria-hidden className="manifesto-float absolute -right-24 -top-10 w-44 sm:-right-16 sm:top-1/3 sm:w-80" style={{ "--rate": 120 } as CSSProperties}>
        <Burst variant="sun" className="w-full" />
      </div>
      <div aria-hidden className="manifesto-float absolute bottom-10 left-5 w-20 sm:bottom-12 sm:left-[12%] sm:w-32" style={{ "--rate": -90 } as CSSProperties}>
        <Logo title="" className="w-full" />
      </div>

      <div className="relative mx-auto max-w-5xl">
        <p className="font-mono text-xs uppercase tracking-[0.3em]">Our story, short</p>
        <h2 id="story-title" className="sr-only">
          Our story
        </h2>
        <p className="font-display mt-6 text-[clamp(2.1rem,5.2vw,4.75rem)] font-extrabold leading-[1.02]">
          {WORDS.map((word, i) => (
            <span
              key={i}
              className={`manifesto-word ${LOUD.has(word) ? "text-blaze" : ""}`}
              style={{ "--i": i } as CSSProperties}
            >
              {word}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
