import { useId } from "react";
import { CATEGORIES } from "@/lib/catalog";
import { SizeChartMeasurements } from "./product-sizes";

/** The garment each diagram draws, by category id. A category added in the CMS needs an outline here. */
const OUTLINES: Record<string, string> = {
  shorts: "M85 58H235L258 238 175 248 160 174 145 248 62 238Z M83 72H237 M160 74V174 M92 89 86 145 M228 89 234 145",
  tees: "M111 48Q160 78 209 48L293 102 264 147 240 132V248H80V132L56 147 27 102Z M132 53Q160 88 188 53",
  hoodies: "M111 48C98 4 222 4 209 48L242 70 292 231 264 241 230 158 236 248H84L90 158 56 241 28 231 78 70Z M124 50C120 22 200 22 196 50Q160 70 124 50Z M148 62V98 M172 62V98 M114 194H206L218 230H102Z M84 232H236 M31 221 59 231 M261 231 289 221",
  crewnecks: "M111 48Q160 76 209 48L242 70 292 231 264 241 230 158 236 248H84L90 158 56 241 28 231 78 70Z M132 53Q160 84 188 53 M84 232H236 M31 221 59 231 M261 231 289 221",
};
for (const category of CATEGORIES) {
  if (!OUTLINES[category.id]) throw new Error(`Category ${category.id} has no measurement diagram in components/site/size-guide.tsx.`);
}

const GARMENTS = CATEGORIES.map(({ id, label, chart }) => ({ id, label, chart, noun: chart.garment }));
/** A category id from the CMS. */
export type GarmentCategory = string;

/** A measurement diagram, rather than a product mockup: arrows match the table. */
function MeasurementDiagram({ garment }: { garment: GarmentCategory }) {
  const arrow = useId();
  const { noun, chart } = GARMENTS.find((item) => item.id === garment)!;
  const shorts = garment === "shorts";
  // The hoodie chart adds C, the sleeve, measured along the outside of the arm.
  const sleeve = garment === "hoodies";
  const outline = OUTLINES[garment];
  return (
    <svg viewBox="0 0 340 290" role="img" aria-label={`${noun} measurement diagram: ${chart.measures.map((m) => `${m.letter} is ${m.name.toLowerCase()}`).join(", ")}`} className="mx-auto h-auto w-full max-w-[200px] sm:max-w-[300px]">
      <defs><marker id={arrow} markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto-start-reverse"><path d="m1 1 5 2.5L1 6" fill="none" stroke="var(--ink)" strokeWidth="1.3" /></marker></defs>
      <circle cx="160" cy="148" r="118" fill="var(--sun)" opacity="0.35" />
      <path d={outline} fill="var(--paper)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
      <g fill="none" stroke="var(--ink)" strokeWidth="1.5">
        <path d={shorts ? "M86 57V25M234 57V25M238 59H310M259 245H310" : "M242 48H316M242 248H316"} strokeDasharray="3 4" opacity="0.4" />
        <path d={shorts ? "M90 31H230" : "M87 145H233"} markerStart={`url(#${arrow})`} markerEnd={`url(#${arrow})`} />
        {sleeve && <path d="M64.6 69.8 16.6 221.8" markerStart={`url(#${arrow})`} markerEnd={`url(#${arrow})`} />}
        <path d={shorts ? "M306 63V240" : "M310 53V243"} markerStart={`url(#${arrow})`} markerEnd={`url(#${arrow})`} />
      </g>
      <g fill="var(--ink)" fontFamily="var(--font-mono), monospace" fontSize="16" fontWeight="700" textAnchor="middle">
        <rect x="147" y={shorts ? 17 : 131} width="26" height="26" rx="13" fill="var(--ink)" /><text x="160" y={shorts ? 35 : 149} fill="var(--sun)">B</text>
        {sleeve && <><rect x="27.6" y="132.8" width="26" height="26" rx="13" fill="var(--ink)" /><text x="40.6" y="150.8" fill="var(--sun)">C</text></>}
        <rect x={shorts ? 293 : 297} y="135" width="26" height="26" rx="13" fill="var(--ink)" /><text x={shorts ? 306 : 310} y="153" fill="var(--sun)">A</text>
      </g>
    </svg>
  );
}

/** One open guide: garment selection, measurement diagram and table together. */
export function SizeGuide({ value, onChange }: { value: GarmentCategory; onChange: (value: GarmentCategory) => void }) {
  const id = useId();
  const garment = GARMENTS.find((item) => item.id === value)!;
  return (
    <div id="catalog-sizing" className="mt-10 scroll-mt-24 rounded-[26px] border-2 border-ink bg-paper p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-5 border-b border-ink/20 pb-5">
        <div>
          <h2 className="font-display text-3xl font-extrabold">Find your fit.</h2>
          <p className="mt-1 text-sm text-ink/60">Lay a piece flat. Match the measurements.</p>
        </div>
        <div role="group" aria-label="Size guide garment" className="flex flex-wrap gap-2">
          {GARMENTS.map((item) => <button key={item.id} type="button" aria-pressed={item.id === value} aria-controls={`${id}-measurements`} onClick={() => onChange(item.id)} className="min-h-11 rounded-full border-2 border-ink px-4 py-2 text-sm font-semibold transition-colors hover:bg-sun aria-pressed:bg-sun aria-pressed:shadow-[2px_2px_0_var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blaze">{item.label}</button>)}
        </div>
      </div>
      <div id={`${id}-measurements`} className="grid gap-5 pt-5 md:grid-cols-[0.85fr_1.15fr] md:items-center">
        <div>
          <MeasurementDiagram garment={value} />
          <p className="text-center font-mono text-xs text-ink/60">
            {garment.chart.measures.map((m, i) => (
              <span key={m.letter}>
                {i > 0 && <span className="px-2" aria-hidden>/</span>}
                {m.letter} · {m.name}
              </span>
            ))}
          </p>
        </div>
        <div className="rounded-2xl bg-[#f0eee7] pt-4 sm:p-3 sm:pt-5">
          <SizeChartMeasurements chart={garment.chart} selected={null} />
        </div>
      </div>
    </div>
  );
}
