import { useId } from "react";
import { SIZES, type Size, type SizeChart } from "@/lib/catalog";

type PickerProps = {
  sizes: readonly Size[];
  value: Size | null;
  onChange: (size: Size) => void;
};

/** Native radios dressed as pills, so arrow keys and screen readers work as usual. */
export function SizePicker({ sizes, value, onChange }: PickerProps) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-3 font-mono text-xs uppercase tracking-[0.3em]">Size</legend>
      <div className="grid max-w-sm grid-cols-5 gap-2">
        {sizes.map((size) => (
          <label key={size} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              value={size}
              checked={value === size}
              onChange={() => onChange(size)}
              className="peer sr-only"
            />
            <span className="grid h-11 place-items-center rounded-full border-2 border-ink px-1 font-semibold transition-transform duration-300 ease-spring hover:-translate-y-0.5 peer-checked:bg-ink peer-checked:text-paper peer-checked:shadow-[3px_3px_0_var(--blaze)] peer-focus-visible:ring-4 peer-focus-visible:ring-ink peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-paper">
              {size}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type ChartProps = {
  chart: SizeChart;
  /** The row to pick out. */
  selected: Size | null;
};

/** The size chart, folded away until asked for, with the picked size marked. */
export function SizeChartTable({ chart, selected }: ChartProps) {
  return (
    <details className="group rounded-2xl border-2 border-ink">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-[14px] px-4 py-3 font-medium focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-blaze [&::-webkit-details-marker]:hidden">
        {chart.garment} size chart
        <span aria-hidden className="text-xl leading-none transition-transform duration-300 ease-spring group-open:rotate-45">
          +
        </span>
      </summary>
      <SizeChartMeasurements chart={chart} selected={selected} />
    </details>
  );
}

/** Shared, always-visible measurement table for the guide and dialog disclosure. */
export function SizeChartMeasurements({ chart, selected }: ChartProps) {
  return (
    <div
      role="region"
      aria-label={`${chart.garment} size chart`}
      tabIndex={0}
      data-arrows
      className="overflow-x-auto px-4 pb-4"
    >
      <table className="w-full border-collapse text-left text-sm tabular-nums sm:text-base">
        <caption className="pb-2 text-left font-mono text-xs uppercase tracking-[0.2em] text-ink/60">
          {chart.garment}, laid flat, in cm
        </caption>
        <thead>
          <tr className="border-b-2 border-ink">
            <th scope="col" className="py-2 pl-3 pr-4 font-semibold">
              Size
            </th>
            {chart.measures.map((m) => (
              <th key={m.letter} scope="col" className="py-2 pr-3 font-semibold">
                {m.letter} · {m.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SIZES.map((size) => {
            const picked = size === selected;
            return (
              <tr key={size} data-picked={picked || undefined} className="border-b border-ink/15 data-picked:bg-sun">
                <th scope="row" className="py-2 pl-3 pr-4 font-semibold">
                  {size}
                  {picked && <span className="sr-only"> (your size)</span>}
                </th>
                {chart.rows[size].map((value, i) => (
                  <td key={chart.measures[i].letter} className="py-2 pr-3">
                    {value}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {chart.note && <p className="pt-3 text-xs text-ink/60">{chart.note}</p>}
    </div>
  );
}
