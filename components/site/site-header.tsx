"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/art/logo";
import { INSTAGRAM_URL } from "@/lib/contact";
import { ArrowUpRightIcon } from "./icons";

// Rooted at "/" so they also lead home from the catalog page.
const LINKS = [
  { href: "/#collection", label: "Lookbook" },
  { href: "/catalog", label: "The catalog" },
  { href: "/#details", label: "Up close" },
  { href: "/#story", label: "Story" },
];

/** Floating header that tucks away while scrolling down. */
export function SiteHeader() {
  const [hidden, setHidden] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setHidden(y > last && y > 120);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-hidden={hidden}
      className="fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-4 px-4 pt-4 transition-transform duration-500 ease-out-expo data-[hidden=true]:-translate-y-[140%] focus-within:translate-y-0 sm:px-8 sm:pt-5"
    >
      <Link
        href="/#top"
        className="grid h-12 w-20 place-items-center rounded-full border-2 border-ink bg-paper shadow-[3px_3px_0_var(--ink)] transition-transform duration-300 ease-spring hover:-rotate-6"
      >
        <Logo className="h-7 w-auto" />
      </Link>

      <nav aria-label="Sections" className="hidden md:block">
        <ul className="flex items-center gap-1 rounded-full border-2 border-ink bg-paper/85 p-1 shadow-[3px_3px_0_var(--ink)] backdrop-blur">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={link.href === pathname ? "page" : undefined}
                className="block rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-sun aria-[current=page]:bg-ink aria-[current=page]:text-paper"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-ink bg-ink px-5 text-sm font-medium text-paper shadow-[3px_3px_0_var(--blaze)] transition-transform duration-300 ease-spring hover:rotate-2"
      >
        @ballersaddict
        <ArrowUpRightIcon />
      </a>
    </header>
  );
}
