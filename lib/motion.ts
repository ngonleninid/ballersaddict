import { useSyncExternalStore } from "react";

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Map `v` from [a, b] to [0, 1], clamped. */
export const progress = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeOutBack = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

/** Frame-rate independent exponential smoothing towards `target`. */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

type Tick = (now: number, dt: number) => void;

const ticks = new Set<Tick>();
let frame = 0;
let last = 0;

/** Smoothed page scroll velocity in px/s, shared by every subscriber. */
export const scroll = { y: 0, velocity: 0 };

function loop(now: number) {
  const dt = Math.min((now - last) / 1000, 1 / 20);
  last = now;
  const y = window.scrollY;
  scroll.velocity = damp(scroll.velocity, dt > 0 ? (y - scroll.y) / dt : 0, 10, dt);
  scroll.y = y;
  for (const tick of ticks) tick(now, dt);
  frame = ticks.size ? requestAnimationFrame(loop) : 0;
}

/** Run `tick` every animation frame until the returned function is called. */
export function onFrame(tick: Tick): () => void {
  ticks.add(tick);
  if (!frame) {
    last = performance.now();
    scroll.y = window.scrollY;
    frame = requestAnimationFrame(loop);
  }
  return () => {
    ticks.delete(tick);
  };
}

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** True when the visitor asked the OS for less motion. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}
