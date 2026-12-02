"use client";

import { useOffline } from "next/offline";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BubbleNap, NAP_BOX, NAP_BUBBLE } from "@/components/art/bubble-nap";
import { Burst } from "@/components/art/burst";

/** How long the "back online" beat plays before the overlay or chip clears, in ms. Match the CSS. */
const BACK = 1600;

const percent = (v: number, of: number) => `${(v / of) * 100}%`;

/** The bubble's pivot and middle, for the CSS. */
const ART_VARS = {
  "--neck-x": `${NAP_BUBBLE.neck.x}px`,
  "--neck-y": `${NAP_BUBBLE.neck.y}px`,
  "--pop-x": percent(NAP_BUBBLE.centre.x, NAP_BOX.width),
  "--pop-y": percent(NAP_BUBBLE.centre.y, NAP_BOX.height),
  aspectRatio: `${NAP_BOX.width} / ${NAP_BOX.height}`,
} as CSSProperties;

/** Twinkles in the night sky behind him: left, top, size and delay. */
const TWINKLES = [
  [8, 12, 22, 0],
  [86, 9, 16, 0.6],
  [70, 30, 12, 1.2],
  [14, 46, 14, 0.9],
  [92, 58, 20, 0.3],
] as const;

const STAR = "M0-11C1-4 4-1 11 0C4 1 1 4 0 11C-1 4-4 1-11 0C-4-1-1-4 0-11Z";

/**
 * Shown while the connection is down: the baller asleep in his beanbag,
 * blowing a gum bubble that grows and shrinks with each breath until it pops,
 * then starts again. Visitors can wave it off and keep browsing what has
 * loaded; a chip stays in the corner. When the connection returns the bubble
 * pops for good and it all clears.
 */
export function OfflineOverlay() {
  const offline = useOffline();
  const dialog = useRef<HTMLDialogElement>(null);
  const [seen, setSeen] = useState(offline);
  const [back, setBack] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Coming back online plays a last pop before anything clears.
  if (offline !== seen) {
    setSeen(offline);
    setBack(!offline);
  }

  useEffect(() => {
    if (!back) return;
    const timer = window.setTimeout(() => {
      setBack(false);
      setDismissed(false);
    }, BACK);
    return () => clearTimeout(timer);
  }, [back]);

  const showing = offline || back;
  const open = showing && !dismissed;

  useEffect(() => {
    const el = dialog.current!;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  const state = back ? "back" : "offline";
  return (
    <>
      <dialog
        ref={dialog}
        data-state={state}
        aria-labelledby="offline-title"
        aria-describedby="offline-copy"
        onCancel={(e) => {
          e.preventDefault();
          setDismissed(true);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDismissed(true);
        }}
        className="offline-dialog m-auto w-[min(960px,94vw)] overflow-hidden rounded-[28px] border-2 border-ink bg-paper p-0 text-ink shadow-[8px_8px_0_var(--ink)] backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
      >
        <div className="grid md:grid-cols-[1.15fr_1fr]">
          <div className="offline-sky relative overflow-hidden border-b-2 border-ink md:border-b-0 md:border-r-2">
            {TWINKLES.map(([left, top, size, delay]) => (
              <svg
                key={`${left}-${top}`}
                viewBox="-12 -12 24 24"
                className="offline-twinkle absolute"
                style={{ left: `${left}%`, top: `${top}%`, width: size, animationDelay: `${delay}s` }}
                aria-hidden
              >
                <path d={STAR} fill="var(--paper)" />
              </svg>
            ))}
            <div className="mx-auto w-[min(100%,460px)] px-4 pt-6 pb-2">
              <div className="offline-art relative" style={ART_VARS}>
                <BubbleNap className="offline-nap block h-auto w-full overflow-visible" />
                <span className="offline-pop" aria-hidden>
                  <Burst variant="sun" className="absolute inset-0 size-full" />
                  <span className="font-display relative">pop!</span>
                </span>
                {[0, 1, 2].map((i) => (
                  <span key={i} className="offline-z font-display" style={{ animationDelay: `${i}s` }} aria-hidden>
                    z
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center gap-5 p-6 sm:p-8">
            <h2
              id="offline-title"
              aria-live="polite"
              className="font-display flex flex-col items-start gap-[0.1em] text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-[0.9]"
            >
              {back ? (
                <span className="sticker -rotate-2 bg-lime">Back online!</span>
              ) : (
                <>
                  <span className="sticker -rotate-2 bg-paper">Lost the</span>
                  <span className="sticker ml-[0.2em] rotate-1 bg-bubblegum text-white">connection.</span>
                </>
              )}
            </h2>
            <p id="offline-copy" className="max-w-sm text-balance text-base font-medium sm:text-lg">
              {back
                ? "Picking up right where you left off."
                : "He’s napping till your internet’s back. Stay put, we’ll pick up right where you left off."}
            </p>
            {!back && (
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-2 font-mono text-[0.7rem] uppercase tracking-[0.25em]">
                  <span className="offline-dot size-2.5 rounded-full bg-blaze" aria-hidden />
                  Reconnecting
                </span>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setDismissed(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 font-medium text-paper transition-transform duration-300 ease-spring hover:-rotate-2 hover:scale-105"
                >
                  Keep browsing
                </button>
              </div>
            )}
          </div>
        </div>
      </dialog>

      {showing && dismissed && (
        <button
          type="button"
          role="status"
          data-state={state}
          onClick={() => !back && setDismissed(false)}
          className="offline-chip fixed bottom-4 left-4 z-[55] inline-flex items-center gap-2.5 rounded-full border-2 border-ink bg-paper py-2 pr-4 pl-2.5 text-sm font-medium shadow-[3px_3px_0_var(--ink)] sm:bottom-6 sm:left-6"
        >
          <span className="offline-chip-bubble size-5 rounded-full border-2 border-ink" aria-hidden />
          {back ? "Back online" : "Offline · reconnecting"}
        </button>
      )}
    </>
  );
}
