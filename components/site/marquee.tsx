"use client";

import { useEffect, useRef } from "react";
import { clamp, damp, onFrame, scroll } from "@/lib/motion";

const WORDS = ["Ballers Addict", "Hooked on hoops", "Drop 01", "Five colourways", "Zero chill"];

function Star() {
  return (
    <svg viewBox="0 0 24 24" className="mx-[0.4em] inline-block size-[0.6em] align-middle" aria-hidden>
      <path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" fill="currentColor" />
    </svg>
  );
}

type BandProps = { className: string; direction: 1 | -1 };

function Band({ className, direction }: BandProps) {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = track.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    let offset = 0;
    let skew = 0;
    let stop: (() => void) | null = null;
    const tick = (_: number, dt: number) => {
      const copy = el.scrollWidth / 2;
      // Scrolling pushes the tape along; scrolling back runs it in reverse.
      const speed = 60 + scroll.velocity * 0.35;
      offset = (offset + speed * direction * dt) % copy;
      if (offset > 0) offset -= copy;
      skew = damp(skew, clamp(scroll.velocity * -0.004, -8, 8), 8, dt);
      el.style.transform = `translate3d(${offset}px,0,0) skewX(${skew * direction}deg)`;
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
  }, [direction]);

  const words = [...WORDS, ...WORDS];
  return (
    <div className={`border-y-2 border-ink py-3 ${className}`}>
      <div ref={track} className="flex w-max will-change-transform">
        {[0, 1].map((copy) => (
          <p
            key={copy}
            aria-hidden={copy === 1}
            className="font-display shrink-0 whitespace-nowrap pr-[0.4em] text-[clamp(1.75rem,4.5vw,3.75rem)] font-extrabold uppercase leading-none"
          >
            {words.map((word, i) => (
              <span key={i}>
                {word}
                <Star />
              </span>
            ))}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Two crossing tape bands that run with the scroll. */
export function Marquee() {
  return (
    <section aria-label="Ballers Addict" className="relative z-10 overflow-x-clip py-10">
      <Band className="-rotate-3 bg-ink text-sun" direction={-1} />
      <Band className="-mt-8 rotate-2 bg-sun text-ink sm:-mt-10" direction={1} />
    </section>
  );
}
