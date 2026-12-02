import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "./icons";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** The two legal pages, each linking to the other. */
const DOCUMENTS = [
  { href: "/terms", label: "Terms of use" },
  { href: "/privacy", label: "Privacy policy" },
] as const;

/** Plain-language summary first, then numbered sections with a contents list. */
export function LegalPage({ href, title, updated, summary, sections }: {
  href: (typeof DOCUMENTS)[number]["href"];
  title: string;
  /** ISO date and its display form, e.g. ["2026-10-31", "31 October 2026"]. */
  updated: [string, string];
  summary: ReactNode[];
  sections: LegalSection[];
}) {
  const other = DOCUMENTS.find((doc) => doc.href !== href)!;
  return (
    <>
      <SiteHeader />
      {/* Clears the fixed header, which the home page leaves to the hero. */}
      <main className="flex-1 pt-20 sm:pt-24">
        <article aria-labelledby="legal-title" className="mx-auto max-w-[1500px] px-5 py-14 sm:px-10 sm:py-20">
          <header id="top" className="scroll-mt-28 border-b-2 border-ink pb-10">
            <p className="font-mono text-xs uppercase tracking-[0.3em]">The fine print</p>
            <h1 id="legal-title" className="font-display mt-4 text-[clamp(2.75rem,7vw,6rem)] font-extrabold leading-[0.9]">{title}</h1>
            <p className="mt-6 font-mono text-xs uppercase tracking-[0.16em] text-ink/60">
              Last updated <time dateTime={updated[0]}>{updated[1]}</time>
            </p>
          </header>

          {/* Summary first on phones; on wide screens the contents sit in a sticky column beside it. */}
          <div className="grid gap-y-10 pt-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-16 lg:gap-y-0">
            <aside aria-labelledby="legal-summary" className="max-w-[68ch] rounded-[22px] border-2 border-ink bg-sun p-6 shadow-[4px_4px_0_var(--ink)] sm:p-8 lg:col-start-2 lg:row-start-1">
              <h2 id="legal-summary" className="font-display text-3xl font-extrabold">The short version</h2>
              <ul className="mt-4 grid gap-3">
                {summary.map((point, i) => (
                  <li key={i} className="flex gap-3 text-lg leading-snug">
                    <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-ink" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </aside>

            <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink/60">On this page</p>
              <ol className="mt-4 grid gap-1 border-l-2 border-ink/15">
                {sections.map((section, i) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`} className="-ml-0.5 flex gap-3 border-l-2 border-transparent py-1.5 pl-4 text-sm transition-colors hover:border-ink hover:text-ink text-ink/70">
                      <span className="font-mono text-xs leading-5 text-ink/40" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
              <Link href={other.href} className="mt-6 inline-flex items-center rounded-full border-2 border-ink px-5 py-3 text-sm font-semibold transition-colors hover:bg-sun focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
                Read the {other.label.toLowerCase()} <ArrowRightIcon className="ml-2" />
              </Link>
            </nav>

            <div className="max-w-[68ch] lg:col-start-2 lg:row-start-2">
              {sections.map((section, i) => (
                <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="mt-12 scroll-mt-28 border-t border-ink/20 pt-8 first:mt-0 lg:first:mt-12">
                  <h2 id={`${section.id}-title`} className="font-display flex items-baseline gap-4 text-3xl font-extrabold sm:text-4xl">
                    <span className="font-mono text-sm font-normal tracking-normal text-ink/40" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
                    {section.title}
                  </h2>
                  <div className="mt-5 grid gap-4 text-lg leading-relaxed text-ink/80 [&_a]:font-semibold [&_a]:text-ink [&_a]:underline [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a:hover]:bg-sun [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-6 [&_ul]:marker:text-blaze">
                    {section.body}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
