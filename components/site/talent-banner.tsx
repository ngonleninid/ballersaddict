import Image from "next/image";
import Link from "next/link";
import { Basketball } from "@/components/art/basketball";
import { Burst } from "@/components/art/burst";
import { Logo } from "@/components/art/logo";
import type { CSSProperties } from "react";
import type { Collection, CollectionPhoto } from "@/lib/collections";
import { CollectionCarousel } from "./collection-carousel";
import { ArrowUpRightIcon } from "./icons";

/** The opening poster keeps the original hero's separate vector layers. */
function CampaignArtwork() {
  return (
    <div className="campaign-art" aria-hidden="true">
      <Logo title="" className="campaign-monogram" />
      <div className="campaign-burst">
        <div className="campaign-burst-spin" data-loop>
          <Burst variant="sun" className="campaign-burst-breathe" data-loop />
        </div>
      </div>
      <Burst variant="flare" className="campaign-pink-burst campaign-pink-right" data-loop />
      <Burst variant="flare" className="campaign-pink-burst campaign-pink-left" data-loop />
      <div className="campaign-ball">
        <div className="campaign-ball-bounce" data-loop>
          <div className="campaign-ball-spin" data-loop>
            <Basketball variant="orange" />
          </div>
        </div>
      </div>
      <div className="campaign-lime-ball">
        <div className="campaign-lime-orbit" data-loop>
          <Basketball variant="lime" />
        </div>
      </div>
      {["one", "two", "three"].map((dash) => (
        <svg key={dash} viewBox="0 0 100 70" className={`campaign-speed campaign-speed-${dash}`} data-loop>
          <path d="M9 62 62 9M25 65 83 24M5 39 38 7" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        </svg>
      ))}
    </div>
  );
}

/** Two edge accents carry the poster's graphic language into the photos. */
function PhotoArtwork() {
  return (
    <div className="campaign-photo-art" aria-hidden="true">
      <div className="campaign-photo-ball" data-loop>
        <Basketball variant="lime" />
      </div>
      <Burst variant="flare" className="campaign-photo-flare" data-loop />
    </div>
  );
}

/** The sticker slapped on the corner of each photo's title. */
function PhotoStamp() {
  return (
    <div className="campaign-photo-stamp" aria-hidden="true" data-loop>
      <span>FOR THE LOVE</span><span>OF THE GAME.</span>
      <svg viewBox="0 0 90 12" fill="none"><path d="M3 7Q41 1 86 5M18 11 70 8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
    </div>
  );
}

/** A photo slide's layout as data attributes and custom properties; the stylesheet picks `wide` or `tall` by screen shape. */
function layout(photo: CollectionPhoto) {
  const vars: Record<string, string | number> = {};
  const data: Record<string, string> = {};
  for (const shape of ["wide", "tall"] as const) {
    const { side = "left", top = 32, tilt = 0, focal = photo.focal ?? "50% 50%", zoom = 1, ball = side === "left" ? "right" : "left" } = photo.banner?.[shape] ?? {};
    data[`data-${shape}`] = side;
    data[`data-${shape}-ball`] = ball;
    Object.assign(vars, { [`--${shape}-top`]: `${top}%`, [`--${shape}-tilt`]: `${tilt}deg`, [`--${shape}-focal`]: focal, [`--${shape}-zoom`]: zoom });
  }
  return { ...data, style: vars as CSSProperties };
}

/** An illustrated opening poster followed by full-bleed, opaque photo scenes. */
export function TalentBanner({ collection }: { collection: Collection }) {
  if (!collection.photos.length) return null;
  return (
    <div id="collection" className="talent-banner scroll-mt-24">
      <CollectionCarousel
        name="Wear the addiction."
        thumbnails={collection.photos.map((photo) => (
          <Image key={photo.src.src} src={photo.src} alt="" fill sizes="72px" draggable={false} className="object-cover" style={{ objectPosition: photo.focal }} />
        ))}
      >
        {collection.photos.map((photo, index) => {
          const cutout = index === 0 ? photo.cutout : undefined;
          const cta = <Link href="/catalog" className="campaign-cta">Find your pair <ArrowUpRightIcon className="size-[0.85em]" /></Link>;
          return (
            <div key={photo.src.src} className={`campaign-scene ${cutout ? "campaign-scene-poster" : "campaign-scene-photo"}`} {...(cutout ? {} : layout(photo))}>
              {cutout ? (
                <>
                  <CampaignArtwork />
                  <div className="campaign-photo campaign-photo-cutout">
                    <div className="campaign-photo-float" data-loop>
                      <Image src={cutout} alt={photo.alt} fill sizes="(min-width: 640px) 65vw, 125vw" draggable={false} className="object-contain" style={{ objectPosition: "50% 0%" }} />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="campaign-photo-full">
                    <Image src={photo.src} alt={photo.alt} fill sizes="100vw" placeholder="blur" draggable={false} className="object-cover" />
                  </div>
                  <div className="campaign-photo-overlay" aria-hidden="true" />
                  <PhotoArtwork />
                </>
              )}
              <div className="campaign-copy">
                {/* Photo slides stack this between flexible space and the controls' row; see globals.css. */}
                <div className="campaign-copy-body">
                  <div className="campaign-lettering-float" data-loop>
                    <h3 className="campaign-title">
                      <span>{photo.title[0]}</span> <span>{photo.title[1]}</span>
                    </h3>
                  </div>
                  {!cutout && <><PhotoStamp />{cta}</>}
                </div>
              </div>
              {cutout && cta}
            </div>
          );
        })}
      </CollectionCarousel>
    </div>
  );
}
