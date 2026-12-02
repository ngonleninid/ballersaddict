import Image from "next/image";
import type { KeyboardEvent } from "react";
import { Basketball } from "@/components/art/basketball";
import { Burst } from "@/components/art/burst";
import type { ProductPhoto } from "@/lib/catalog";
import type { Colorway } from "@/lib/colorways";

/**
 * The photo's width, so each photo downloads at about the size it shows. The
 * 3:4 card fills the art panel's height above the strip unless the panel's
 * width runs out first. On desktop the panel is as tall as the dialog (94svh at
 * most, 820 px for the details) and about half its width; on phones it is a
 * square as wide as the dialog.
 */
const PHOTO_SIZES = "(min-width: 768px) min(520px, calc(50.3vw - 70px), calc(70.5vh - 115px)), calc(75vw - 104px)";
const THUMB_SIZES = "(min-width: 640px) 48px, 40px";

/** One of the pair's photos, as a card standing on the art panel. */
export function ProductPhotoCard({ photo }: { photo: ProductPhoto }) {
  return (
    <figure className="dialog-photo absolute inset-x-4 bottom-[76px] top-4 flex items-center justify-center [container-type:size] sm:inset-x-8 sm:bottom-[112px] sm:top-8">
      {/* As big as fits the space above the strip, without leaving 3:4. */}
      <div className="relative aspect-[3/4] w-[min(100cqw,75cqh)] overflow-hidden rounded-[22px] border-2 border-ink bg-ink/10 shadow-[5px_6px_0_var(--ink)]">
        <Image src={photo.src} alt={photo.alt} fill sizes={PHOTO_SIZES} placeholder="blur" className="object-cover" />
        <figcaption className="absolute bottom-3 left-3 rounded-full border-2 border-ink bg-paper px-3 py-0.5 text-sm font-semibold shadow-[3px_3px_0_var(--ink)]">
          {photo.shot}
        </figcaption>
      </div>
    </figure>
  );
}

type StripProps = {
  colorway: Colorway;
  photos: ProductPhoto[];
  /** 0 is the illustrated print, 1 and up the photos. */
  value: number;
  onChange: (view: number) => void;
};

/** Tiles that switch the art panel between the print and the photos. */
export function ProductViewStrip({ colorway, photos, value, onChange }: StripProps) {
  if (photos.length === 0) return null;
  const count = photos.length + 1;

  // Left and right step through the views here, so the dialog doesn't switch pairs.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    // Step from the focused tile, which Tab may have moved off the shown view.
    const tiles = [...e.currentTarget.querySelectorAll("button")];
    const from = tiles.indexOf(e.target as HTMLButtonElement);
    const next = Math.min(Math.max((from < 0 ? value : from) + by, 0), count - 1);
    tiles[next].focus();
    onChange(next);
  };

  const tile =
    "relative size-11 shrink-0 overflow-hidden rounded-[14px] border-2 border-ink shadow-[3px_3px_0_var(--ink)] transition-transform duration-300 ease-spring hover:-translate-y-1 aria-pressed:-translate-y-1 aria-pressed:ring-[3px] aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-paper focus-visible:outline-[3px] focus-visible:outline-offset-[7px] focus-visible:outline-blaze sm:size-[52px]";

  return (
    <div
      role="group"
      aria-label="Print and photos"
      data-arrows
      onKeyDown={onKeyDown}
      className="absolute inset-x-4 bottom-4 flex justify-center gap-3 sm:inset-x-8 sm:bottom-8"
    >
      <button
        type="button"
        onClick={() => onChange(0)}
        aria-pressed={value === 0}
        aria-label="Illustrated print"
        title="Illustrated print"
        className={tile}
        style={{ backgroundColor: `color-mix(in oklab, ${colorway.palette.bloom} 35%, var(--paper))` }}
      >
        <Burst variant="sun" className="absolute left-1/2 top-1/2 w-[110%] -translate-x-1/2 -translate-y-1/2 opacity-80" />
        <Basketball variant={colorway.id} className="absolute left-1/2 top-1/2 w-[70%] -translate-x-1/2 -translate-y-1/2" />
      </button>
      {photos.map((photo, i) => (
        <button
          key={photo.src.src}
          type="button"
          onClick={() => onChange(i + 1)}
          aria-pressed={value === i + 1}
          aria-label={`${photo.shot} photo`}
          title={`${photo.shot} photo`}
          className={`${tile} bg-ink/10`}
        >
          <Image src={photo.src} alt="" fill sizes={THUMB_SIZES} placeholder="blur" className="object-cover" />
        </button>
      ))}
    </div>
  );
}
