import {
  ArrowDown,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  X,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

/**
 * Lucide (https://lucide.dev, ISC) at one bold weight, sized to the text around
 * it. Each sits beside a label or inside a labelled control, so it's hidden from
 * screen readers. Size one with a `size-*` class; the stroke scales with it.
 */
function icon(Glyph: LucideIcon, name: string) {
  const Icon = ({ className = "", ...props }: Omit<LucideProps, "ref">) => (
    <Glyph aria-hidden focusable="false" size="1em" strokeWidth={2.5} className={`inline-block shrink-0 align-[-0.125em] ${className}`} {...props} />
  );
  Icon.displayName = name;
  return Icon;
}

export const ArrowDownIcon = icon(ArrowDown, "ArrowDownIcon");
export const ArrowDownRightIcon = icon(ArrowDownRight, "ArrowDownRightIcon");
export const ArrowLeftIcon = icon(ArrowLeft, "ArrowLeftIcon");
export const ArrowRightIcon = icon(ArrowRight, "ArrowRightIcon");
export const ArrowUpIcon = icon(ArrowUp, "ArrowUpIcon");
export const ArrowUpRightIcon = icon(ArrowUpRight, "ArrowUpRightIcon");
export const ChevronLeftIcon = icon(ChevronLeft, "ChevronLeftIcon");
export const ChevronRightIcon = icon(ChevronRight, "ChevronRightIcon");
export const CloseIcon = icon(X, "CloseIcon");
