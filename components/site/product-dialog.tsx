"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Basketball } from "@/components/art/basketball";
import { Burst } from "@/components/art/burst";
import { CATALOG, formatPrice, type Size } from "@/lib/catalog";
import { COLORWAYS, type ColorwayId } from "@/lib/colorways";
import { INSTAGRAM_DM_URL, orderMessage, whatsappUrl } from "@/lib/contact";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, CloseIcon } from "./icons";
import { SizeChartTable, SizePicker } from "./product-sizes";
import { ProductPhotoCard, ProductViewStrip } from "./product-views";
import { ShortsArt } from "./shorts-art";

type Props = {
  colorway: ColorwayId | null;
  onSelect: (id: ColorwayId) => void;
  onClose: () => void;
  /** The catalog uses vector mockups only, including its detail view. */
  illustrationOnly?: boolean;
};

/** A closer look at one colourway: its print and photos, price, sizes and size chart, a switcher and a way to buy. */
export function ProductDialog({ colorway, onSelect, onClose, illustrationOnly = false }: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const index = COLORWAYS.findIndex((c) => c.id === colorway);
  const current = COLORWAYS[Math.max(0, index)];
  const product = CATALOG[current.id];
  const [size, setSize] = useState<Size | null>(null);
  // A size the next pair isn't cut in doesn't carry over to it.
  if (size && !product.sizes.includes(size)) setSize(null);
  // Bumped on close, so the size chart opens folded the next time.
  const [visit, setVisit] = useState(0);
  // The print shows first. Another pair, or opening the dialog again, starts on its print.
  const [view, setView] = useState<{ id: ColorwayId | null; index: number }>({ id: null, index: 0 });
  const shown = view.id === colorway ? view.index : 0;
  const photo = !illustrationOnly && shown > 0 ? product.photos[shown - 1] : undefined;

  useEffect(() => {
    const el = dialog.current!;
    if (colorway && !el.open) {
      el.showModal();
      // Start at the top on Close, wherever the last visit was left scrolled.
      // The photo strip now comes first, so Close is focused by hand.
      el.scrollTop = 0;
      close.current?.focus({ preventScroll: true });
    }
    if (!colorway && el.open) el.close();
  }, [colorway]);

  const step = (by: number) => {
    const next = COLORWAYS[(Math.max(0, index) + by + COLORWAYS.length) % COLORWAYS.length];
    onSelect(next.id);
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-product-name`}
      onClose={() => {
        setVisit((n) => n + 1);
        setView({ id: null, index: 0 });
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      onKeyDown={(e) => {
        // The size radios, the photo strip and the scrolling size chart use the arrow keys themselves.
        if (e.target instanceof Element && e.target.closest("input, [data-arrows]")) return;
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      className="product-dialog m-auto max-h-[94svh] w-[min(1120px,94vw)] overflow-y-auto rounded-[28px] border-2 border-ink bg-paper p-0 text-ink shadow-[8px_8px_0_var(--ink)] backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      <div className="grid md:grid-cols-[1.15fr_1fr]">
        {/* When the dialog is shorter than the details, the art stays put while they scroll. */}
        <div
          className="relative aspect-square overflow-hidden transition-colors duration-700 md:sticky md:top-0 md:aspect-auto md:max-h-[calc(94svh-4px)] md:min-h-[min(560px,calc(94svh-4px))]"
          style={{ backgroundColor: `color-mix(in oklab, ${current.palette.bloom} 35%, var(--paper))` }}
        >
          {photo ? (
            <ProductPhotoCard key={photo.src.src} photo={photo} />
          ) : (
            <>
              <Burst variant="sun" className="dialog-burst absolute left-1/2 top-1/2 w-[95%] -translate-x-1/2 -translate-y-1/2 opacity-80" />
              <div key={`ball-${current.id}`} className="dialog-ball absolute left-1/2 top-1/2 w-[78%] -translate-x-1/2 -translate-y-1/2">
                <Basketball variant={current.id} className="w-full" />
              </div>
              <div key={`shorts-${current.id}`} className="dialog-shorts absolute left-1/2 top-1/2 w-[82%] -translate-x-1/2 -translate-y-1/2">
                <ShortsArt
                  colorway={current.id}
                  role="img"
                  aria-label={`${current.name}, flat-lay`}
                  className="h-auto w-full drop-shadow-[6px_8px_0_rgb(11_11_12_/_0.25)]"
                />
              </div>
            </>
          )}
          {!illustrationOnly && (
            <ProductViewStrip
              colorway={current}
              photos={product.photos}
              value={shown}
              onChange={(shot) => setView({ id: current.id, index: shot })}
            />
          )}
        </div>

        <div className="flex flex-col gap-5 p-6 sm:p-10">
          <div className="flex items-start justify-between gap-4">
            <p className="font-mono text-xs uppercase tracking-[0.3em]">
              Drop 01 · {String(index + 1).padStart(2, "0")}/{String(COLORWAYS.length).padStart(2, "0")}
            </p>
            <button
              ref={close}
              type="button"
              onClick={() => dialog.current?.close()}
              className="grid size-10 place-items-center rounded-full border-2 border-ink text-lg transition-transform duration-300 ease-spring hover:rotate-90"
              aria-label="Close"
            >
              <CloseIcon />
            </button>
          </div>

          <div>
            <h2 id={`${id}-product-name`} className="font-display text-[clamp(2.75rem,5vw,3.5rem)] font-extrabold leading-[0.9]">
              {current.name}
            </h2>
            {product.price !== undefined && (
              <p className="sticker font-display mt-4 -rotate-1 bg-sun text-2xl font-extrabold">{formatPrice(product.price)}</p>
            )}
            <p className="mt-3 max-w-sm text-lg text-ink/75">{current.blurb}</p>
          </div>

          <ul className="flex flex-wrap gap-2" aria-label="Print colours">
            {Object.entries(current.palette).map(([role, hex]) => (
              <li key={role} className="flex items-center gap-2 rounded-full border-2 border-ink py-1 pl-1 pr-3 text-sm">
                <span className="size-6 rounded-full border-2 border-ink transition-colors duration-500" style={{ backgroundColor: hex }} />
                <span className="capitalize">{role}</span>
              </li>
            ))}
          </ul>

          <fieldset>
            <legend className="mb-3 font-mono text-xs uppercase tracking-[0.3em]">Colourway</legend>
            <div className="flex gap-2">
              {COLORWAYS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelect(c.id)}
                  aria-pressed={c.id === current.id}
                  aria-label={c.name}
                  title={c.name}
                  className="size-12 rounded-full transition-transform duration-300 ease-spring hover:-translate-y-1 aria-pressed:scale-110 aria-pressed:ring-4 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-paper"
                >
                  <Basketball variant={c.id} className="size-full" />
                </button>
              ))}
            </div>
          </fieldset>

          <SizePicker sizes={product.sizes} value={size} onChange={setSize} />
          <SizeChartTable key={visit} chart={product.chart} selected={size} />

          {/* Each link stays on one line; where both don't fit, the second drops below. */}
          <div className="mt-auto flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a
              href={whatsappUrl(orderMessage(current.name, size))}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby={`${id}-product-buy-hint`}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-4 font-medium text-paper shadow-[4px_4px_0_var(--blaze)] transition-transform duration-300 ease-spring hover:-rotate-1 hover:scale-[1.03] whitespace-nowrap focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-blaze"
            >
              Order on WhatsApp <ArrowUpRightIcon />
            </a>
            <a
              href={INSTAGRAM_DM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby={`${id}-product-buy-hint`}
              className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-ink px-6 py-4 font-medium transition-colors hover:bg-sun whitespace-nowrap focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-blaze"
            >
              Order on Instagram <ArrowUpRightIcon />
            </a>
          </div>
          {/* WhatsApp gets the order typed in; Instagram can't pre-fill a DM, so say what to send there. */}
          <p id={`${id}-product-buy-hint`} className="-mt-2 text-sm font-medium">
            {size ? (
              <>
                WhatsApp types your order in: {current.name} · <span className="whitespace-nowrap">size {size}</span>. On
                Instagram, send us the same.
              </>
            ) : (
              "Pick a size first. WhatsApp types your order in; on Instagram, send us the name and size."
            )}
          </p>
          <p className="-mt-3 text-sm text-ink/60">
            Use <span className="sr-only">the left and right arrow keys</span><ArrowLeftIcon /> <ArrowRightIcon /> to flip through.
          </p>
        </div>
      </div>
    </dialog>
  );
}
