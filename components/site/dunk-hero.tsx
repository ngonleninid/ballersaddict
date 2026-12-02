"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { DUNK_ANCHORS, DUNK_ARTBOARD, type DunkLayer } from "@/components/art/dunk-scene";
import { onLoadingLifted } from "@/lib/loading";
import { clamp, damp, easeInOutCubic, lerp, onFrame, progress } from "@/lib/motion";
import { HANG_RATE, rigBaller } from "./baller-rig";
import { ArrowDownIcon } from "./icons";

type Shot = { at: number; x: number; y: number; zoom: number; tilt: number };

const { ball } = DUNK_ANCHORS;
/** The ball fills this share of the viewport's short side in the first shot. */
const BALL_FILL = 0.78;
const OPENING_SIDE = (ball.r * 2) / BALL_FILL;

/**
 * The camera path, as in the reference video: tight on the ball, down the arm
 * past the face to the shoes, then a pull back to the whole dunk.
 */
function shots(width: number, height: number): Shot[] {
  const close = Math.min(width, height) / OPENING_SIDE;
  const portrait = width < height * 0.9;
  const wide = portrait
    ? Math.min(width / 1300, height / 1500)
    : Math.min(width / (DUNK_ARTBOARD.width * 1.04), height / (DUNK_ARTBOARD.height * 1.1));
  const reveal = { x: 1280, y: portrait ? 770 : 730, zoom: wide, tilt: 0 };
  return [
    { at: 0, x: ball.x, y: ball.y, zoom: close, tilt: 0 },
    { at: 0.3, x: 1120, y: 820, zoom: close * 0.9, tilt: -7 },
    { at: 0.56, x: 1000, y: 1240, zoom: close * 0.95, tilt: -11 },
    { at: 0.84, ...reveal },
    { at: 1, ...reveal },
  ];
}

function camera(list: Shot[], p: number): Shot {
  const next = list.findIndex((s) => s.at > p);
  // Past the last shot (p = 1 once the hero has scrolled by) hold the reveal.
  const i = next === -1 ? list.length - 1 : Math.max(0, next - 1);
  const a = list[i];
  const b = list[Math.min(i + 1, list.length - 1)];
  const t = a === b ? 0 : easeInOutCubic(progress(p, a.at, b.at));
  return {
    at: p,
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    // Zoom in log space so it feels even.
    zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), t)),
    tilt: lerp(a.tilt, b.tilt, t),
  };
}

/** The scene's layers plus the rigged pieces that `BallerRig` adds on top. */
type SceneLayer = DunkLayer | "rig";

type LayerMotion = {
  /** Share of the camera move the layer lags behind: depth. */
  depth: number;
  /** Pointer parallax in screen pixels. */
  pointer: number;
  pivot: { x: number; y: number };
};

const LAYERS: Record<SceneLayer, LayerMotion> = {
  monogram: { depth: 0.2, pointer: 10, pivot: DUNK_ANCHORS.monogram },
  sunburst: { depth: 0.1, pointer: 16, pivot: DUNK_ANCHORS.sunburst },
  flare: { depth: 0.06, pointer: 20, pivot: DUNK_ANCHORS.flare },
  sparkle: { depth: 0.32, pointer: 30, pivot: DUNK_ANCHORS.sparkle },
  ball: { depth: 0, pointer: 26, pivot: DUNK_ANCHORS.ball },
  baller: { depth: 0, pointer: 26, pivot: DUNK_ANCHORS.baller },
  rig: { depth: 0, pointer: 26, pivot: DUNK_ANCHORS.baller },
};

/** Seconds until the entrance has landed and the baller rig takes over. */
const RIG_AFTER = 1.3;

/** Scroll windows for the copy over the scene. */
const BEATS = [
  { from: -1, to: 0.14 },
  { from: 0.2, to: 0.42 },
  { from: 0.47, to: 0.7 },
  { from: 0.82, to: 2 },
];
const FADE = 0.05;

function beatOpacity(index: number, p: number, reduced: boolean) {
  if (reduced) return index === 0 || index === BEATS.length - 1 ? 1 : 0;
  const { from, to } = BEATS[index];
  return Math.min(progress(p, from, from + FADE), 1 - progress(p, to - FADE, to));
}

const openingViewBox = `${ball.x - OPENING_SIDE / 2} ${ball.y - OPENING_SIDE / 2} ${OPENING_SIDE} ${OPENING_SIDE}`;

/**
 * Pins the dunk scene and flies a camera through it as the visitor scrolls.
 * The scene itself arrives as `children`, so it stays a Server Component.
 * `skip` is a link past the dunk: the button under the heading reads
 * `skip.label`, and it and "Shop the drop" go to `skip.href`. The page decides
 * where that is.
 */
export function DunkHero({ skip, children }: { skip: { href: string; label: string }; children: ReactNode }) {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const rig = useRef<SVGGElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const cue = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = track.current!;
    const box = stage.current!;
    const view = svg.current!;
    const tiltGroup = rig.current!;
    const beats = [...box.querySelectorAll<HTMLElement>("[data-beat]")];
    const layers = new Map<SceneLayer, SVGGElement>();
    for (const el of view.querySelectorAll<SVGGElement>("[data-layer]")) {
      layers.set(el.dataset.layer as SceneLayer, el);
    }
    const poseBaller = rigBaller(view, RIG_AFTER);

    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reducedQuery.matches;
    let width = 0;
    let height = 0;
    let top = 0;
    let span = 1;
    let path = shots(1, 1);
    const measure = () => {
      width = box.clientWidth;
      height = box.clientHeight;
      top = section.getBoundingClientRect().top + window.scrollY;
      span = Math.max(1, section.offsetHeight - height);
      path = shots(width, height);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(section);
    resize.observe(box);
    const onReduced = () => {
      reduced = reducedQuery.matches;
      requestAnimationFrame(measure);
    };
    reducedQuery.addEventListener("change", onReduced);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    let p = clamp((window.scrollY - top) / span);
    let lastClock = "";
    // The clock and the entrance start as the loading screen lifts.
    let born = Infinity;
    const stopWaiting = onLoadingLifted(() => {
      born = performance.now();
      box.dataset.entered = "";
    });
    const pulse = (amount: number, wave: number) => 1 + wave * amount;

    const render = (now: number, dt: number) => {
      const target = reduced ? 1 : clamp((window.scrollY - top) / span);
      p = reduced ? 1 : damp(p, target, 8, dt);
      const t = Math.max(0, (now - born) / 1000);
      const lively = !reduced;

      const cam = camera(path, p);
      const end = path[path.length - 1];
      const w = width / cam.zoom;
      const h = height / cam.zoom;
      view.setAttribute("viewBox", `${cam.x - w / 2} ${cam.y - h / 2} ${w} ${h}`);
      tiltGroup.setAttribute("transform", `rotate(${-cam.tilt} ${cam.x} ${cam.y})`);

      pointer.x = damp(pointer.x, lively ? pointer.tx : 0, 4, dt);
      pointer.y = damp(pointer.y, lively ? pointer.ty : 0, 4, dt);
      const hang = lively ? Math.sin(t * HANG_RATE) * 7 : 0;
      const grip = poseBaller(t, dt, lively);

      // Idle life on top of the parallax; the entrance itself is CSS.
      for (const [name, el] of layers) {
        const m = LAYERS[name];
        const dx = (cam.x - end.x) * m.depth + (pointer.x * m.pointer) / cam.zoom;
        let dy = (cam.y - end.y) * m.depth + (pointer.y * m.pointer) / cam.zoom;
        let rotate = 0;
        let scale = 1;
        if (lively && name === "sunburst") {
          rotate = t * 5;
          scale = pulse(0.02, Math.sin(t * 1.3));
        } else if (lively && name === "flare") {
          rotate = -t * 7;
          scale = pulse(0.03, Math.sin(t * 1.7 + 1));
        } else if (lively && name === "sparkle") {
          rotate = Math.sin(t * 0.9) * 10;
          scale = pulse(0.12, Math.sin(t * 2.4));
        } else if (name === "ball" || name === "baller" || name === "rig") {
          dy += hang;
        }
        const { x, y } = m.pivot;
        el.setAttribute(
          "transform",
          `translate(${dx} ${dy}) rotate(${rotate} ${x} ${y}) translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})${name === "ball" ? grip : ""}`,
        );
      }
      if (cue.current) cue.current.style.opacity = String(1 - progress(p, 0, 0.05));

      beats.forEach((el, i) => {
        const o = beatOpacity(i, p, reduced);
        el.style.opacity = String(o);
        el.style.transform = `translateY(${(1 - o) * 24}px)`;
        el.style.visibility = o > 0.01 ? "visible" : "hidden";
      });

      const seconds = String(Math.ceil(24 * (1 - progress(p, 0, 0.84)))).padStart(2, "0");
      if (clock.current && seconds !== lastClock) {
        clock.current.textContent = seconds;
        clock.current.parentElement!.dataset.buzzer = String(seconds === "00");
        lastClock = seconds;
      }
    };

    // Only animate while the hero is on screen.
    let stop: (() => void) | null = null;
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !stop) stop = onFrame(render);
      else if (!entry.isIntersecting && stop) {
        stop();
        stop = null;
      }
    });
    visibility.observe(section);

    return () => {
      stop?.();
      stopWaiting();
      visibility.disconnect();
      resize.disconnect();
      reducedQuery.removeEventListener("change", onReduced);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <section
      ref={track}
      id="top"
      aria-label="Ballers Addict"
      className="relative h-[420vh] motion-reduce:h-svh"
    >
      <div ref={stage} className="dunk-stage sticky top-0 h-svh overflow-hidden">
        <svg
          ref={svg}
          viewBox={openingViewBox}
          preserveAspectRatio="xMidYMid meet"
          className="absolute inset-0 size-full"
          role="img"
          aria-label="A green-haired baller dunks a BA basketball in front of a giant BA monogram and comic starbursts."
        >
          <g ref={rig}>{children}</g>
        </svg>

        <div className="pointer-events-none absolute inset-0 mx-auto max-w-[1600px] px-5 sm:px-10">
          {/* On short screens the heading scales with the height too, so the button stays on screen. */}
          <div data-beat className="absolute inset-x-5 top-24 sm:inset-x-10 sm:top-28 short:top-24">
            <p className="inline-block rounded-full bg-ink px-3 py-1.5 font-mono text-[0.65rem] uppercase tracking-[0.3em] text-paper">
              Drop 01 · Hooked on hoops
            </p>
            <h1 className="font-display mt-4 flex flex-col items-start gap-[0.08em] text-[clamp(3.25rem,10vw,9rem)] font-extrabold leading-[0.85] short:text-[clamp(3.25rem,min(10vw,17svh),9rem)]">
              <span className="sticker -rotate-3 bg-paper">Ballers</span>
              <span className="sticker ml-[0.3em] rotate-2 bg-blaze text-paper">Addict</span>
            </h1>
            <a
              href={skip.href}
              className="pointer-events-auto mt-6 inline-flex items-center gap-3 rounded-full border-2 border-ink bg-paper px-5 py-3 font-medium shadow-[3px_3px_0_var(--ink)] transition-[rotate,scale,background-color] duration-300 ease-spring hover:-rotate-2 hover:scale-105 hover:bg-sun focus-visible:-rotate-2 focus-visible:scale-105 focus-visible:bg-sun focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-dashed focus-visible:outline-ink sm:mt-8 sm:px-6 sm:py-3.5 short:mt-4"
            >
              {skip.label}
              <ArrowDownIcon />
            </a>
          </div>

          <div
            data-beat
            className="invisible absolute right-5 top-[16%] max-w-xs text-right opacity-0 sm:right-10 sm:top-1/3 sm:max-w-md"
          >
            <p className="font-display flex flex-col items-end gap-[0.1em] text-[clamp(2.25rem,5.5vw,5rem)] font-extrabold leading-[0.9]">
              <span className="sticker rotate-2 bg-paper">Born on the</span>
              <span className="sticker -rotate-2 bg-sun">blacktop.</span>
            </p>
          </div>

          <div
            data-beat
            className="invisible absolute bottom-[14%] left-5 max-w-xs opacity-0 sm:bottom-auto sm:left-10 sm:top-1/3 sm:max-w-md"
          >
            <p className="font-display flex flex-col items-start gap-[0.1em] text-[clamp(2.25rem,5.5vw,5rem)] font-extrabold leading-[0.9]">
              <span className="sticker -rotate-2 bg-paper">Wear the</span>
              <span className="sticker rotate-1 bg-bubblegum text-white">addiction.</span>
            </p>
          </div>

          <div
            data-beat
            className="invisible absolute inset-x-5 bottom-6 flex flex-col gap-4 opacity-0 sm:inset-x-10 sm:bottom-10 sm:flex-row sm:items-end sm:justify-between"
          >
            <p className="max-w-sm text-balance text-base font-medium sm:text-lg">
              Loud, graffiti-print basketball shorts for people who can&rsquo;t stop playing.
            </p>
            <a
              href={skip.href}
              className="pointer-events-auto inline-flex w-fit items-center gap-3 rounded-full bg-ink px-6 py-3.5 font-medium text-paper transition-transform duration-300 ease-spring hover:-rotate-2 hover:scale-105 focus-visible:-rotate-2 focus-visible:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-dashed focus-visible:outline-ink"
            >
              Shop the drop
              <ArrowDownIcon />
            </a>
          </div>
        </div>

        <div
          className="pointer-events-none absolute right-5 top-24 hidden flex-col items-center rounded-lg bg-ink px-3 py-2 font-mono text-paper sm:right-10 sm:top-28 md:flex short:top-24 data-[buzzer=true]:bg-hot"
          aria-hidden
        >
          <span className="text-[0.6rem] uppercase tracking-[0.25em] opacity-70">Shot clock</span>
          <span ref={clock} className="text-3xl font-semibold tabular-nums text-amber">
            24
          </span>
        </div>

        {/* On narrow landscape phones the button reaches the middle, so the cue makes way. */}
        <div
          ref={cue}
          className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 font-mono text-[0.65rem] uppercase tracking-[0.3em] motion-reduce:hidden max-md:short:landscape:hidden"
          aria-hidden
        >
          <span className="size-3 animate-bounce rounded-full bg-flame ring-2 ring-ink" />
          Scroll to dunk
        </div>
      </div>
    </section>
  );
}
