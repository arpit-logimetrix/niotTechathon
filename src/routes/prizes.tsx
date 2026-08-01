import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";
import { CountUp } from "@/components/count-up";
import { Info, Layers, Trophy } from "lucide-react";

export const Route = createFileRoute("/prizes")({
  head: () => ({
    meta: [
      { title: "Awards — Technothon 2026" },
      {
        name: "description",
        content:
          "A two-stage award structure worth up to ₹1.2 crore — Stage I up to 4 teams at ₹5 lakh each, Stage II up to 2 teams at ₹50 lakh each.",
      },
      { property: "og:title", content: "Awards — Technothon 2026" },
      { property: "og:description", content: "The two-stage award structure." },
    ],
  }),
  component: PrizesPage,
});

const AWARDS = [
  {
    icon: Layers,
    stage: "Stage I Award",
    teams: "Up to 4 winners",
    amount: "₹5,00,000",
    per: "each (provisional)",
    body: "Awarded to the top Stage-I teams on the strength of their Proof of Concept.",
  },
  {
    icon: Trophy,
    stage: "Stage II Award",
    teams: "Up to 2 winners",
    amount: "₹50,00,000",
    per: "each",
    body: "Awarded to the top Stage-II teams following Detailed Project Report evaluation.",
    highlight: true,
  },
];

function PrizesPage() {
  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow="Awards"
        title="Up to ₹1.2 crore in awards"
        lead="A two-stage award structure that rewards the strongest deep-sea technology teams — from Proof of Concept through to a funded Detailed Project Report."
      />
      <DeepSection>
        <section className="relative mx-auto max-w-5xl px-4 py-16 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            {AWARDS.map((a, i) => (
              <Reveal
                key={a.stage}
                delay={i * 120}
                className={
                  "glass-card p-8 " +
                  (a.highlight
                    ? "border-accent/50 bg-[image:linear-gradient(180deg,oklch(0.72_0.14_195/0.1),transparent)]"
                    : "")
                }
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-sm bg-accent/10 text-accent">
                  <a.icon className="h-6 w-6" />
                </div>
                <div className="mt-6 text-xs font-semibold uppercase tracking-widest text-accent">
                  {a.stage}
                </div>
                <div className="mt-1 text-sm text-muted-foreground">{a.teams}</div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-bold text-foreground sm:text-5xl">
                    <CountUp value={a.amount} />
                  </span>
                  <span className="text-sm text-muted-foreground">{a.per}</span>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{a.body}</p>
              </Reveal>
            ))}
          </div>

          <Reveal delay={200} className="mt-8">
            <div className="flex items-start gap-3 rounded-md border border-accent/40 bg-accent/10 p-5 text-sm text-foreground">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <span className="font-semibold">Important.</span> The ₹5 lakh Stage-I award is
                released only after successful submission of the Stage-II Detailed Project Report
                (DPR) — irrespective of Stage-II selection.
              </div>
            </div>
          </Reveal>

          <Reveal delay={260}>
            <p className="mt-8 text-center text-sm text-muted-foreground">
              Award funds are disbursed milestone-wise against the agreed project plan.
            </p>
          </Reveal>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
