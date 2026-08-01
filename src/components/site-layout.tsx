import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { ScrollProgress } from "./scroll-progress";
import { GovBar } from "./gov-bar";
import { Reveal } from "./reveal";
import { EligibilityGate } from "./eligibility-gate";
import { cn } from "@/lib/utils";

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EligibilityGate />
      <ScrollProgress />
      <GovBar />
      <SiteHeader />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  lead,
  flush = false,
  eyebrowClassName,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  /** Set when a dark section follows directly — skips the light seam fade. */
  flush?: boolean;
  /**
   * Overrides the eyebrow colour. Used by the Phase I/II forms to carry the
   * problem statement's own identity colour (see lib/ps-theme.ts); defaults to
   * the brand accent everywhere else.
   */
  eyebrowClassName?: string;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-[image:var(--gradient-hero)] text-on-dark">
      {/* Ambient aurora glow — kept low + pushed to the right edge so it never
          washes out the (white) title/lead sitting on the left. */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="aurora-blob right-[-8%] top-[-50%] h-64 w-64 bg-secondary"
          style={{ opacity: 0.3 }}
        />
        <div
          className="aurora-blob right-[6%] bottom-[-60%] h-72 w-72 bg-accent"
          style={{ animationDelay: "-7s", opacity: 0.28 }}
        />
      </div>
      <div className="mx-auto max-w-7xl px-4 py-20 lg:px-8 lg:py-28">
        <Reveal
          className={cn(
            "text-xs font-semibold uppercase tracking-[0.25em]",
            eyebrowClassName ?? "text-accent",
          )}
        >
          {eyebrow}
        </Reveal>
        <Reveal
          as="h1"
          delay={80}
          className="font-display mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl"
        >
          {title}
        </Reveal>
        {lead && (
          <Reveal as="p" delay={160} className="mt-5 max-w-2xl text-lg text-on-dark/80">
            {lead}
          </Reveal>
        )}
      </div>
      {/* Soft seam — the dark header dissolves into the page background
          instead of ending on a hard border. */}
      {!flush && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-[image:linear-gradient(180deg,transparent,var(--background))] opacity-40" />
      )}
    </section>
  );
}
