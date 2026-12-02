"use client";

import { Children, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { onLoadingLifted } from "@/lib/loading";
import { damp, onFrame, useReducedMotion } from "@/lib/motion";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

type Props = {
  name: string;
  /** One server-rendered scene per slide. */
  children: ReactNode;
  thumbnails: ReactNode[];
};

type Press = { x: number; y: number; pointer: number; dragged: boolean };
const DRAG = 8;
const pad = (n: number) => String(n).padStart(2, "0");

/** Fixed, overlapping scenes crossfade without creating a nested scroll area. */
export function CollectionCarousel({ name, children, thumbnails }: Props) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const press = useRef<Press | null>(null);
  const suppressClick = useRef(false);
  const clickReset = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [live, setLive] = useState(false);

  const show = (index: number | ((current: number) => number)) => {
    setLive(true);
    setActive((current) => Math.max(0, Math.min(count - 1, typeof index === "function" ? index(current) : index)));
  };

  useEffect(() => () => {
    if (clickReset.current !== null) clearTimeout(clickReset.current);
  }, []);

  // Ambient loops wait for the loading screen and pause outside the viewport.
  useEffect(() => {
    const el = root.current!;
    el.dataset.running = "false";
    el.style.setProperty("--pointer-x", "0");
    el.style.setProperty("--pointer-y", "0");
    if (reduced) return;
    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let stop: (() => void) | null = null;
    const move = (event: globalThis.PointerEvent) => {
      if (active !== 0 || event.pointerType !== "mouse") return;
      const box = el.getBoundingClientRect();
      target.x = ((event.clientX - box.left) / box.width - 0.5) * 2;
      target.y = ((event.clientY - box.top) / box.height - 0.5) * 2;
    };
    const leave = () => { target.x = 0; target.y = 0; };
    const seen = new IntersectionObserver(
      ([entry]) => {
        el.dataset.running = String(entry.isIntersecting);
        if (entry.isIntersecting && active === 0 && !stop) {
          stop = onFrame((_, dt) => {
            now.x = damp(now.x, target.x, 5, dt);
            now.y = damp(now.y, target.y, 5, dt);
            el.style.setProperty("--pointer-x", now.x.toFixed(3));
            el.style.setProperty("--pointer-y", now.y.toFixed(3));
          });
        } else if (!entry.isIntersecting && stop) {
          stop();
          stop = null;
        }
      },
      { threshold: 0.05 },
    );
    const stopWaiting = onLoadingLifted(() => seen.observe(el));
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      stop?.();
      stopWaiting();
      seen.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [reduced, active]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight") show((current) => current + 1);
    else if (event.key === "ArrowLeft") show((current) => current - 1);
    else if (event.key === "Home") show(0);
    else if (event.key === "End") show(count - 1);
    else return;
    event.preventDefault();
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("a, button")) return;
    suppressClick.current = false;
    press.current = { x: event.clientX, y: event.clientY, pointer: event.pointerId, dragged: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = press.current;
    if (!start || event.pointerId !== start.pointer) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.dragged) {
      // Leave vertical gestures to the page, including on touch screens.
      if (Math.abs(dy) > DRAG && Math.abs(dy) > Math.abs(dx)) {
        press.current = null;
        return;
      }
      if (Math.abs(dx) < DRAG) return;
      start.dragged = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (event.cancelable) event.preventDefault();
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = press.current;
    if (!start || event.pointerId !== start.pointer) return;
    press.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!start.dragged) return;
    const dx = event.clientX - start.x;
    const threshold = Math.min(100, Math.max(45, event.currentTarget.clientWidth * 0.08));
    if (Math.abs(dx) >= threshold) show((current) => current + (dx < 0 ? 1 : -1));
    // A drag must not activate the link under the pointer when it ends.
    suppressClick.current = true;
    if (clickReset.current !== null) clearTimeout(clickReset.current);
    clickReset.current = setTimeout(() => { suppressClick.current = false; }, 0);
  };

  return (
    <section ref={root} aria-roledescription="carousel" aria-labelledby={`${id}-title`} className="collection campaign">
      <h2 id={`${id}-title`} className="sr-only">{name}</h2>
      <div
        id={`${id}-track`}
        role="group"
        aria-label="Photos"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={(event) => { if (press.current?.pointer === event.pointerId) press.current = null; }}
        onLostPointerCapture={(event) => { if (press.current?.pointer === event.pointerId) press.current = null; }}
        onPointerLeave={(event) => { if (!press.current?.dragged && event.pointerType === "mouse") press.current = null; }}
        onClickCapture={(event) => {
          if (!suppressClick.current) return;
          event.preventDefault();
          event.stopPropagation();
        }}
        className="campaign-track"
      >
        {slides.map((slide, index) => (
          <div key={index} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${count}`} aria-hidden={active !== index} inert={active !== index} data-current={active === index || undefined} className="campaign-slide">
            {slide}
          </div>
        ))}
      </div>
      <div className="collection-controls campaign-controls">
        <button type="button" onClick={() => show((current) => current - 1)} aria-controls={`${id}-track`} aria-disabled={active === 0} aria-label="Previous photo" className="campaign-arrow campaign-prev">
          <ChevronLeftIcon strokeWidth={3} className="campaign-arrow-icon" />
        </button>
        <p className="campaign-counter font-mono tabular-nums">
          <span aria-hidden><strong>{pad(active + 1)}</strong> / {pad(count)}</span>
          <span className="sr-only" aria-live={live ? "polite" : "off"} aria-atomic="true">Photo {active + 1} of {count}</span>
        </p>
        <div className="campaign-thumbnails" role="group" aria-label="Choose a campaign photo">
          {thumbnails.map((thumbnail, index) => (
            <button key={index} type="button" aria-label={`Show photo ${index + 1} of ${count}`} aria-current={active === index ? "true" : undefined} aria-controls={`${id}-track`} onClick={() => show(index)} className="campaign-thumbnail">
              {thumbnail}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => show((current) => current + 1)} aria-controls={`${id}-track`} aria-disabled={active === count - 1} aria-label="Next photo" className="campaign-arrow campaign-next">
          <ChevronRightIcon strokeWidth={3} className="campaign-arrow-icon" />
        </button>
      </div>
      <noscript><style>{".collection-controls{display:none}"}</style></noscript>
    </section>
  );
}
