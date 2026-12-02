"use client";

import dynamic from "next/dynamic";
import type { SVGProps } from "react";
import type { ColorwayId } from "@/lib/colorways";

// Each print is 100–170 KiB of path data, so each one ships as its own chunk
// and stays out of the server HTML.
const ART = {
  lime: dynamic(() => import("@/components/art/shorts/lime"), { ssr: false }),
  grape: dynamic(() => import("@/components/art/shorts/grape"), { ssr: false }),
  orange: dynamic(() => import("@/components/art/shorts/orange"), { ssr: false }),
  tide: dynamic(() => import("@/components/art/shorts/tide"), { ssr: false }),
  blackout: dynamic(() => import("@/components/art/shorts/blackout"), { ssr: false }),
};

/** The flat-lay shorts for one colourway, loaded on demand. */
export function ShortsArt({ colorway, ...props }: SVGProps<SVGSVGElement> & { colorway: ColorwayId }) {
  const Art = ART[colorway];
  return <Art {...props} />;
}
