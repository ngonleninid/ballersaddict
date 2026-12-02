"use client";

import { useEffect, useId, useRef, useState } from "react";
import { APPAREL } from "@/lib/apparel";
import { formatPrice, type Size } from "@/lib/catalog";
import { INSTAGRAM_DM_URL, orderMessage, whatsappUrl } from "@/lib/contact";
import { ApparelArt } from "./apparel-art";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, CloseIcon } from "./icons";
import { SizeChartTable, SizePicker } from "./product-sizes";

export function ApparelDialog({ productId, onSelect, onClose }: {
  productId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const index = Math.max(0, APPAREL.findIndex((item) => item.id === productId));
  const product = APPAREL[index];
  const [size, setSize] = useState<Size | null>(null);
  const [view, setView] = useState<{ id: string | null; side: "front" | "back" }>({ id: null, side: "front" });
  const side = view.id === productId ? view.side : "front";
  const [visit, setVisit] = useState(0);

  useEffect(() => {
    const el = dialog.current!;
    if (productId && !el.open) {
      el.showModal();
      el.scrollTop = 0;
      close.current?.focus({ preventScroll: true });
    } else if (!productId && el.open) el.close();
  }, [productId]);

  const step = (by: number) => onSelect(APPAREL[(index + by + APPAREL.length) % APPAREL.length].id);
  const pill = "rounded-full border-2 border-ink px-5 py-2 text-sm font-semibold transition-colors hover:bg-sun aria-pressed:bg-ink aria-pressed:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blaze";

  return (
    <dialog ref={dialog} aria-labelledby={`${id}-name`} onClose={() => { setView({ id: null, side: "front" }); setVisit((n) => n + 1); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }} className="product-dialog m-auto max-h-[94svh] w-[min(1120px,94vw)] overflow-y-auto rounded-[28px] border-2 border-ink bg-paper p-0 text-ink shadow-[8px_8px_0_var(--ink)] backdrop:bg-ink/60 backdrop:backdrop-blur-sm">
      <div className="grid md:grid-cols-[1.15fr_1fr]">
        <div className="relative flex aspect-square items-center overflow-hidden bg-[#ebe8df] md:sticky md:top-0 md:aspect-auto md:max-h-[calc(94svh-4px)] md:min-h-[min(560px,calc(94svh-4px))]">
          <span className="absolute left-1/2 top-1/2 aspect-square w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ backgroundColor: `color-mix(in oklab, ${product.accent} 28%, var(--paper))` }} aria-hidden />
          {(["front", "back"] as const).map((shot) => <ApparelArt key={`${product.id}-${shot}`} product={product} side={shot} decorative={shot !== side} className={`absolute inset-0 m-auto w-[94%] transition-[opacity,transform] duration-500 motion-reduce:transition-none ${shot === side ? "scale-100 opacity-100" : "scale-95 opacity-0"}`} />)}
          <div role="group" aria-label="Garment view" className="absolute inset-x-0 bottom-4 flex justify-center gap-2" data-arrows>
            {(["front", "back"] as const).map((shot) => <button key={shot} type="button" aria-pressed={side === shot} onClick={() => setView({ id: product.id, side: shot })} className={`${pill} bg-paper capitalize`}>{shot}</button>)}
          </div>
        </div>
        <div className="flex flex-col gap-5 p-6 sm:p-10">
          <div className="flex items-center justify-between gap-4">
            <p className="font-mono text-xs uppercase tracking-[0.25em]">Drop 01 / {product.category}</p>
            <button ref={close} type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink text-lg transition-transform hover:rotate-90"><CloseIcon /></button>
          </div>
          <div>
            <h2 id={`${id}-name`} className="font-display text-[clamp(2.5rem,4vw,3.5rem)] font-extrabold leading-[0.95]">{product.name}</h2>
            {product.price !== undefined && (
              <p className="sticker font-display mt-4 -rotate-1 bg-sun text-2xl font-extrabold">{formatPrice(product.price)}</p>
            )}
            <p className="mt-4 text-lg text-ink/75">{product.description}</p>
          </div>
          <SizePicker sizes={product.sizes} value={size} onChange={setSize} />
          <SizeChartTable key={`${visit}-${product.chart.garment}`} chart={product.chart} selected={size} />
          <div className="mt-auto flex flex-col gap-3 sm:flex-row">
            <a href={whatsappUrl(orderMessage(product.name, size))} target="_blank" rel="noopener noreferrer" aria-describedby={`${id}-order`} className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink px-6 py-4 font-medium text-paper shadow-[4px_4px_0_var(--blaze)] transition-transform hover:-rotate-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blaze">Order on WhatsApp <ArrowUpRightIcon /></a>
            <a href={INSTAGRAM_DM_URL} target="_blank" rel="noopener noreferrer" aria-describedby={`${id}-order`} className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-ink px-6 py-4 font-medium transition-colors hover:bg-sun focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blaze">Order on Instagram <ArrowUpRightIcon /></a>
          </div>
          <p id={`${id}-order`} className="text-sm text-ink/60">WhatsApp types in {product.name}{size ? ` in size ${size}` : " (pick a size to add it)"}; on Instagram, send us the same. We confirm availability before you pay.</p>
          <div className="flex justify-between gap-3 border-t border-ink/20 pt-4">
            <button type="button" onClick={() => step(-1)} className={`${pill} inline-flex items-center gap-2`} aria-label="Previous apparel product"><ArrowLeftIcon /> Previous</button>
            <button type="button" onClick={() => step(1)} className={`${pill} inline-flex items-center gap-2`} aria-label="Next apparel product">Next <ArrowRightIcon /></button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
