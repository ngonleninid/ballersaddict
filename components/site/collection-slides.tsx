import Image from "next/image";
import type { CSSProperties } from "react";
import type { Collection } from "@/lib/collections";
import { COLORWAYS } from "@/lib/colorways";

const byId = Object.fromEntries(COLORWAYS.map((c) => [c.id, c]));

/** The card widths below, so each photo downloads at about the size it shows. */
const SIZES =
  "(min-width: 1280px) 340px, (min-width: 1024px) calc(30vw - 1.5rem), (min-width: 640px) calc(44vw - 2.25rem), calc(78vw - 2rem)";

/** A collection's photos as captioned cards, the slides for `CollectionCarousel`. */
export function CollectionSlides({ collection }: { collection: Collection }) {
  const { photos } = collection;
  return photos.map((photo, i) => {
    const colorway = photo.colorway && byId[photo.colorway];
    return (
      <div
        key={photo.src.src}
        role="group"
        aria-roledescription="slide"
        aria-label={`${i + 1} of ${photos.length}`}
        className="collection-slide shrink-0 basis-[78%] snap-start sm:basis-[44%] lg:basis-[30%] xl:basis-[23%]"
      >
        <figure
          className="collection-card relative aspect-[4/5] overflow-hidden rounded-[22px] border-2 border-ink bg-ink/10 shadow-[5px_6px_0_var(--ink)]"
          style={{ "--i": i } as CSSProperties}
        >
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes={SIZES}
            placeholder="blur"
            draggable={false}
            className="object-cover"
            style={{ objectPosition: photo.focal }}
          />
          {colorway && (
            <figcaption className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full border-2 border-ink bg-paper py-1 pl-1 pr-3 text-sm font-semibold shadow-[3px_3px_0_var(--ink)]">
              <span
                className="size-5 rounded-full border-2 border-ink"
                style={{ background: `linear-gradient(135deg, ${colorway.palette.base} 50%, ${colorway.palette.bloom} 50%)` }}
                aria-hidden
              />
              {colorway.name}
            </figcaption>
          )}
        </figure>
      </div>
    );
  });
}
