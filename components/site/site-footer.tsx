import Link from "next/link";
import type { CSSProperties } from "react";
import { Logo } from "@/components/art/logo";
import { INSTAGRAM_URL, orderMessage, whatsappUrl } from "@/lib/contact";
import { ArrowUpIcon } from "./icons";

const HOP = ["var(--sun)", "var(--flame)", "var(--hot)", "var(--bubblegum)", "var(--lime)", "var(--sky)"];

const LINKS = [
  { href: INSTAGRAM_URL, label: "Instagram", external: true },
  { href: whatsappUrl(orderMessage()), label: "Order on WhatsApp", external: true },
  { href: "#top", label: "Back to tip-off", icon: ArrowUpIcon, external: false },
];

const LEGAL = [
  { href: "/terms", label: "Terms of use" },
  { href: "/privacy", label: "Privacy policy" },
];

function Wordmark() {
  return (
    <p
      aria-label="Ballers Addict"
      className="wordmark font-display select-none whitespace-nowrap text-[min(calc((100vw_-_2.5rem)/5.5),16rem)] sm:text-[min(calc((100vw_-_5rem)/5.5),16rem)] font-extrabold uppercase leading-[0.8]"
    >
      {[..."Ballers Addict"].map((letter, i) => (
        <span
          key={i}
          aria-hidden
          className="wordmark-letter inline-block"
          style={{ "--i": i, "--hop": HOP[i % HOP.length] } as CSSProperties}
        >
          {letter === " " ? "\u00a0" : letter}
        </span>
      ))}
    </p>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink text-paper">
      <div className="mx-auto max-w-[1500px] px-5 pt-20 sm:px-10">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div>
            <Logo className="h-16 w-auto text-sun" />
            <p className="mt-6 max-w-sm text-paper/70">
              Graffiti-print basketball shorts. Drop 01 is out now in five colourways.
            </p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-3">
              {LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="inline-flex items-center gap-2 rounded-full border-2 border-paper/30 px-5 py-3 text-sm font-medium transition-colors hover:border-sun hover:bg-sun hover:text-ink"
                  >
                    {link.label}
                    {link.icon && <link.icon />}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-16 sm:mt-24">
          <Wordmark />
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-paper/15 py-6 text-sm text-paper/50 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Ballers Addict</span>
          <nav aria-label="Legal">
            <ul className="flex gap-5">
              {LEGAL.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="underline-offset-4 transition-colors hover:text-sun hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <span>Made for the court, worn everywhere.</span>
        </div>
      </div>
    </footer>
  );
}
