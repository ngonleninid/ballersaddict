import type { SVGProps } from "react";
import { FINGERS, HEAD_EYES, HEAD_SPIKES, LEGS, RIG_CUTOUT, THUMB, TONGUE, type RigSprite } from "./baller-rig/layers";

/** Clip that hides the rigged vector pieces; the hero puts it on the baller layer. */
export const RIG_CUTOUT_ID = "baller-rig-cutout";
const EAR_MASK_ID = "baller-rig-ear";

/** The right ear, as drawn in `DunkScene`; the right eye's layers reach over it. */
const RIGHT_EAR =
  "M1083.5 915.9c-0.8-5.2-1.5-10-2.2-14.8c-0.3-1.7 0.5-2.8 2-3.5c0.6-0.3 1.3-0.6 2-0.7c2.2-0.3 4.6-0.7 6.1 1.2c1.4 1.8 0.7 4-0.1 5.9c-2 4.3-4.6 8.3-7.8 11.9";
/** `HEAD_EYES` runs left, then right. */
const RIGHT_EYE = 1;
/** The right eye's skin, which spans its open and closed lids too. */
const RIGHT_EYE_SKIN = HEAD_EYES[RIGHT_EYE].skin;

function Sprite({ sprite, ...props }: { sprite: RigSprite } & SVGProps<SVGImageElement>) {
  const { src, x, y, width, height } = sprite;
  return <image href={src.src} x={x} y={y} width={width} height={height} preserveAspectRatio="none" {...props} />;
}

/**
 * The baller's moving parts as raster layers, drawn over the vector scene in
 * artboard units: hair spikes, eyes and their closed lids, thumb, fingers and
 * legs, plus the still left ear. At rest it matches the vector art exactly;
 * the hero poses each piece every frame.
 */
export function BallerRig() {
  return (
    <>
      <defs>
        <clipPath id={RIG_CUTOUT_ID}>
          <path d={RIG_CUTOUT} clipRule="evenodd" />
        </clipPath>
        {/* Keeps the right eye's blink off the ear and its outline, so the
            vector ear shows through it and holds still. */}
        <mask id={EAR_MASK_ID}>
          <rect x={RIGHT_EYE_SKIN.x} y={RIGHT_EYE_SKIN.y} width={RIGHT_EYE_SKIN.width} height={RIGHT_EYE_SKIN.height} fill="white" />
          {/* Closed, so the band runs round the ear's tip too. */}
          <path d={`${RIGHT_EAR}Z`} fill="black" stroke="black" strokeWidth={5} strokeLinejoin="round" />
        </mask>
      </defs>
      <g data-layer="rig">
        <g>
          {/* Hidden until a blink: the vector eyes show at rest. */}
          {HEAD_EYES.map((eye, i) => (
            <g key={i} data-eye={i} visibility="hidden" mask={i === RIGHT_EYE ? `url(#${EAR_MASK_ID})` : undefined}>
              <Sprite sprite={eye.skin} />
              <Sprite sprite={eye.open} data-lid="open" />
              <Sprite sprite={eye.closed} data-lid="closed" visibility="hidden" />
            </g>
          ))}
          {/* The left ear, still. layers.ts is generated and calls it the
              tongue; its vector copy is clipped out, so the sprite stays. Over
              the eyes, so a blink's underpaint can't repaint its tip. */}
          <Sprite sprite={TONGUE.skin} />
          <Sprite sprite={TONGUE.sprite} />
          {HEAD_SPIKES.map((spike, i) => (
            <Sprite key={i} sprite={spike.sprite} data-piece={`spike-${i}`} />
          ))}
          <Sprite sprite={THUMB.sprite} data-piece="thumb" />
          <Sprite sprite={FINGERS.sprite} data-piece="fingers" />
          {LEGS.map((leg, i) => (
            <Sprite key={i} sprite={leg.sprite} data-piece={`leg-${i}`} />
          ))}
        </g>
      </g>
    </>
  );
}
