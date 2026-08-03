import type { ReactNode } from "react";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";

export type PolicySection = { heading: string; body: ReactNode };

/**
 * Shared layout for the site's legal/policy pages (Privacy, Terms,
 * Accessibility, Copyright).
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
