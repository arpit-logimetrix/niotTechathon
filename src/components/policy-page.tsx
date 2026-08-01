import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";

export type PolicySection = { heading: string; body: ReactNode };

/**
 * Shared layout for the site's legal/policy pages (Privacy, Terms,
 * Accessibility, Copyright). Every policy page carries a prominent
 * "DRAFT — pending legal review" banner: this content is drafted to standard
 * GIGW / DPDP-Act templates but MUST be reviewed and approved by NIOT/MoES
 * legal counsel before it is treated as binding.
 */
export function PolicyPage({
  eyebrow,
  title,
  updated,
  intro,
  sections,
}: {
  eyebrow: string;
  title: string;
  updated: string;
  intro: ReactNode;
  sections: PolicySection[];
}) {
  return (
    <SiteLayout>
      <PageHeader flush eyebrow={eyebrow} title={title} />
      <DeepSection>
        <section className="relative mx-auto max-w-3xl px-4 py-14 lg:px-8">
          <Reveal className="mb-8 flex items-start gap-3 rounded-md border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-on-dark">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <span className="font-semibold">Draft — pending legal review.</span> This document is
              a working draft prepared to standard Government-of-India (GIGW) and DPDP Act, 2023
              templates. It is not legally binding until reviewed and approved by NIOT / Ministry of
              Earth Sciences legal counsel.
            </div>
          </Reveal>

          <Reveal
            as="p"
            delay={60}
            className="text-xs uppercase tracking-widest text-muted-foreground"
          >
            Last updated: {updated}
          </Reveal>
          <Reveal as="div" delay={100} className="mt-4 text-muted-foreground">
            {intro}
          </Reveal>

          <div className="mt-10 space-y-8">
            {sections.map((s, i) => (
              <Reveal key={s.heading} delay={i * 60}>
                <h2 className="text-xl font-semibold text-foreground">{s.heading}</h2>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
                  {s.body}
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
