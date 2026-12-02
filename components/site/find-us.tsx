import type { CSSProperties } from "react";
import { Logo } from "@/components/art/logo";
import { STREET_MAP_PIN as PIN, STREET_MAP_SIZE as SIZE, StreetMapRoads } from "@/components/art/street-map";
import { INSTAGRAM_URL, MAPS_URL, orderMessage, whatsappUrl } from "@/lib/contact";
import { ArrowUpRightIcon } from "./icons";

const LABEL = { width: 700, height: 150 };

/**
 * A Ballers Addict pin over the footprint of the client's: blaze, ink-outlined,
 * with a hard shadow and the monogram, pointing where theirs did.
 */
function Pin() {
  const { x, y, headY, radius: r } = PIN;
  const d = `M${x} ${y}C${x - r * 0.2} ${headY + r * 0.95} ${x - r} ${headY + r * 0.6} ${x - r} ${headY}A${r} ${r} 0 1 1 ${x + r} ${headY}C${x + r} ${headY + r * 0.6} ${x + r * 0.2} ${headY + r * 0.95} ${x} ${y}Z`;
  return (
    <g>
      <path d={d} transform="translate(20 22)" fill="var(--ink)" />
      <path d={d} fill="var(--blaze)" stroke="var(--ink)" strokeWidth="18" strokeLinejoin="round" />
      <circle cx={x} cy={headY} r={r * 0.64} fill="var(--paper)" stroke="var(--ink)" strokeWidth="12" />
      <Logo title="" x={x - r * 0.52} y={headY - r * 0.3} width={r * 1.04} height={r * 0.59} style={{ color: "var(--ink)" }} />
    </g>
  );
}

/** The name, as a sticker leaning off the pin's head. */
function Label() {
  const { x, headY, radius: r } = PIN;
  return (
    <g transform={`translate(${x + r + 30} ${headY - LABEL.height / 2 - 40}) rotate(-4)`}>
      <rect x="14" y="16" width={LABEL.width} height={LABEL.height} rx="22" fill="var(--ink)" />
      <rect width={LABEL.width} height={LABEL.height} rx="22" fill="var(--paper)" stroke="var(--ink)" strokeWidth="12" />
      <text
        x={LABEL.width / 2}
        y={LABEL.height / 2 + 36}
        textAnchor="middle"
        textLength={LABEL.width - 80}
        lengthAdjust="spacingAndGlyphs"
        fontSize="104"
        fill="var(--ink)"
        style={{ fontFamily: "var(--font-anton), Impact, sans-serif" }}
      >
        BALLERS ADDICT
      </text>
    </g>
  );
}

/** Where to find the brand: the client's street map in house style, opening Google Maps. */
export function FindUs() {
  return (
    <section id="find-us" aria-labelledby="find-us-title" className="scroll-mt-24 px-5 pb-24 sm:px-10 sm:pb-32">
      <div className="mx-auto grid max-w-[1500px] items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,560px)] md:gap-16">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em]">Find us</p>
          <h2 id="find-us-title" className="font-display mt-4 text-[clamp(2.75rem,7vw,6.5rem)] font-extrabold leading-[0.88]">
            Come
            <br />
            <span className="sticker mt-2 -rotate-2 bg-sun">through.</span>
          </h2>
          <p className="mt-6 max-w-md text-lg text-ink/75">
            Ballers Addict is in Bogor. Tap the map for directions, or order straight from WhatsApp or Instagram.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={whatsappUrl(orderMessage())}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-medium text-paper shadow-[4px_4px_0_var(--blaze)] transition-transform duration-300 ease-spring hover:-rotate-1 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blaze"
            >
              Order on WhatsApp <ArrowUpRightIcon />
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-paper px-6 py-3.5 font-medium transition-colors hover:bg-sun focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blaze"
            >
              @ballersaddict <ArrowUpRightIcon />
            </a>
          </div>
        </div>

        <a
          href={MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative block aspect-square overflow-hidden rounded-[26px] border-2 border-ink shadow-[6px_6px_0_var(--ink)] transition-shadow hover:shadow-[8px_10px_0_var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="size-full transition-transform duration-700 ease-spring group-hover:scale-[1.04]">
            <rect width={SIZE} height={SIZE} style={{ fill: "color-mix(in oklab, var(--sun) 35%, var(--paper))" } as CSSProperties} />
            <StreetMapRoads fill="var(--paper)" stroke="var(--ink)" strokeWidth="12" strokeLinejoin="round" paintOrder="stroke" />
            <Pin />
            <Label />
          </svg>
          <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper shadow-[3px_3px_0_var(--blaze)]">
            Open in Google Maps <ArrowUpRightIcon />
          </span>
        </a>
      </div>
    </section>
  );
}
