import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";
import { PsExplorer } from "@/components/ps-explorer";
import {
  CHALLENGE_OBJECTIVE,
  OBJECTIVE_POINTS,
  OPERATING_CONDITIONS,
  COMMON_REQUIREMENTS,
  DELIVERABLES,
} from "@/lib/problem-statements";
import { handleGlow, cn } from "@/lib/utils";

export const Route = createFileRoute("/theme")({
  head: () => ({
    meta: [
      { title: "Problem Statements — Technothon 2026" },
      {
        name: "description",
        content:
          "The two problem statements for the Deep Sea Mining Technothon — impact-less polymetallic nodule collection with and without a vertical riser, from 4,500–6,000 m depth.",
      },
      { property: "og:title", content: "Problem Statements — Technothon 2026" },
      { property: "og:description", content: "Deep-sea nodule collection — the two challenges." },
    ],
  }),
  component: ThemePage,
});

function ThemePage() {
  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow="Problem Statements"
        title="Deep-sea nodule collection technologies"
        lead="Two distinct challenges to develop next-generation systems for collecting polymetallic nodules from the deep ocean — sustainably, and at scale."
      />
      <DeepSection>
        {/* Background Aurora Blobs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="aurora-blob right-[-10%] top-[10%] h-96 w-96 bg-accent"
            style={{ opacity: 0.15 }}
          />
          <div
            className="aurora-blob left-[-5%] top-[40%] h-[30rem] w-[30rem] bg-secondary"
            style={{ animationDelay: "-5s", opacity: 0.12 }}
          />
        </div>

        <section className="relative mx-auto max-w-5xl px-4 py-16 lg:px-8">
          <Reveal className="max-w-3xl">
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
              The objective
            </div>
            <h2 className="font-display mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {CHALLENGE_OBJECTIVE}
            </h2>
            <p className="mt-4 text-on-dark/70">Proposed solutions should demonstrate:</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {OBJECTIVE_POINTS.map((p) => (
                <li
                  key={p}
                  className="rounded-full border border-on-dark/15 bg-on-dark/5 px-3 py-1 text-xs"
                >
                  {p}
                </li>
              ))}
            </ul>
          </Reveal>

          {/* Operating environment */}
          <Reveal delay={80} className="mt-20">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">Operating Environment</h2>
            <p className="mt-3 text-base text-on-dark/70">
              Proposed technologies must be capable of enduring these extreme deep-sea conditions.
            </p>
            <div className="mt-8 grid gap-px overflow-hidden rounded-xl border border-on-dark/20 bg-on-dark/20 shadow-2xl sm:grid-cols-2 lg:grid-cols-3">
              {OPERATING_CONDITIONS.map(([k, v], i) => (
                <div 
                  key={k} 
                  className={cn(
                    "group relative bg-[oklch(0.12_0.03_250)] p-5 transition-colors hover:bg-[oklch(0.15_0.05_250)]",
                    i === OPERATING_CONDITIONS.length - 1 && "sm:col-span-2 lg:col-span-3"
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  <div className="relative">
                    <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent/90">
                      {k}
                    </div>
                    <div className="mt-2 text-sm font-medium leading-relaxed text-on-dark/90">{v}</div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          {/* The two problem statements — interactive explorer */}
          <Reveal delay={80} className="mt-16">
            <h2 className="font-display text-xl font-bold sm:text-2xl">The two challenges</h2>
            <p className="mt-2 text-sm text-on-dark/60">
              Select a problem statement to explore its background and full scope for innovation.
              You may enter one or both.
            </p>
            <div className="mt-6">
              <PsExplorer />
            </div>
          </Reveal>

          {/* Common technical requirements */}
          <Reveal delay={80} className="mt-24">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              Common Technical Requirements
            </h2>
            <p className="mt-3 text-base text-on-dark/70">The proposed technology should address these core aspects:</p>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {COMMON_REQUIREMENTS.map((g) => (
                <div key={g.group} className="glass-card relative overflow-hidden p-6 transition-transform hover:-translate-y-1 hover:shadow-lg hover:shadow-accent/5">
                  <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-accent to-secondary opacity-50" />
                  <div className="text-sm font-bold tracking-wide text-accent">{g.group}</div>
                  <ul className="mt-4 space-y-2 text-sm text-on-dark/75">
                    {g.items.map((it) => (
                      <li key={it} className="flex items-start gap-2">
                        <span className="mt-1 block h-1.5 w-1.5 shrink-0 rounded-full bg-secondary/70" />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Reveal>

          {/* Expected deliverables */}
          <Reveal delay={80} className="mt-24">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">Expected Deliverables</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div className="glass-card p-8 border-t-4 border-t-accent/60">
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
                  Stage I — Proof of Concept
                </div>
                <ul className="mt-6 space-y-3 text-sm text-on-dark/80">
                  {DELIVERABLES.stageI.map((d) => (
                    <li key={d} className="flex items-start gap-3">
                      <span className="text-accent/60">▹</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="glass-card p-8 border-t-4 border-t-secondary/60">
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-secondary">
                  Stage II — Detailed Project Report
                </div>
                <ul className="mt-6 space-y-3 text-sm text-on-dark/80">
                  {DELIVERABLES.stageII.map((d) => (
                    <li key={d} className="flex items-start gap-3">
                      <span className="text-secondary/60">▹</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>

          <Reveal delay={120} className="mt-14">
            <Link
              to="/register"
              onMouseMove={handleGlow}
              className="btn-glow group inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground shadow-lg transition-transform hover:-translate-y-0.5"
            >
              Register for a problem statement{" "}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
