import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CalendarDays } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";
import { StageFlow } from "@/components/stage-flow";
import { IMPORTANT_DATES, MILESTONE_DATE_FORMAT } from "@/lib/milestones";

export const Route = createFileRoute("/timeline")({
  head: () => ({
    meta: [
      { title: "Timeline — Technothon 2026" },
      {
        name: "description",
        content:
          "Important dates and the stage-by-stage process for the Technothon 2026 — from registration through Stage-I and Stage-II awards to milestone-wise fund release.",
      },
      { property: "og:title", content: "Timeline — Technothon 2026" },
      { property: "og:description", content: "The Technothon 2026 process flow and key dates." },
    ],
  }),
  component: TimelinePage,
});

function TimelinePage() {
  const now = new Date();
  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow="Timeline"
        title="The process, stage by stage"
        lead="Key dates and ten checkpoints from registration to milestone-wise fund release."
      />

      <DeepSection>
        <section className="relative mx-auto max-w-5xl px-4 py-16 lg:px-8 lg:py-20">
          <Reveal className="mb-12">
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-5 backdrop-blur-sm sm:p-6">
              <div className="flex items-start gap-3.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-destructive">
                    Notice of Termination
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-on-dark/95 sm:text-base font-medium">
                    The Technothon is being terminated in the absence of adequate participation and non-receipt of innovative, feasible and scalable solutions to the proposed technical challenges.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>

          {/* ── Important Dates ── */}
          <Reveal delay={60} className="mb-14">
            <div className="flex items-center gap-2.5 mb-5">
              <CalendarDays className="h-4 w-4 text-accent" />
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
                Important Dates
              </span>
              <span aria-hidden className="h-px flex-1 bg-on-dark/10" />
            </div>

            <div className="rounded-md border border-on-dark/10 bg-on-dark/[0.03] overflow-hidden">
              <ol className="divide-y divide-on-dark/8">
                {IMPORTANT_DATES.map((d, i) => {
                  const isPast = d.date.getTime() < now.getTime();
                  const isNext =
                    !isPast &&
                    IMPORTANT_DATES.slice(0, i).every((prev) => prev.date.getTime() < now.getTime());
                  return (
                    <li
                      key={d.label}
                      className={
                        isNext
                          ? "flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between bg-accent/5 border-l-2 border-l-accent"
                          : "flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      }
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={
                            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold " +
                            (isPast
                              ? "bg-on-dark/10 text-on-dark/30"
                              : isNext
                                ? "bg-accent text-accent-foreground"
                                : "bg-on-dark/10 text-on-dark/50")
                          }
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span
                          className={
                            "text-sm leading-snug " +
                            (isPast
                              ? "text-on-dark/35 line-through decoration-on-dark/20"
                              : isNext
                                ? "font-semibold text-on-dark"
                                : "text-on-dark/80")
                          }
                        >
                          {d.label}
                        </span>
                      </div>
                      <span
                        className={
                          "ml-8 shrink-0 rounded-sm px-2.5 py-1 text-xs font-semibold tabular-nums sm:ml-0 " +
                          (isPast
                            ? "bg-on-dark/5 text-on-dark/30"
                            : isNext
                              ? "bg-accent/15 text-accent"
                              : "bg-on-dark/8 text-on-dark/60")
                        }
                      >
                        {MILESTONE_DATE_FORMAT.format(d.date)}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </Reveal>

          {/* ── Stage flow ── */}
          <Reveal delay={120} className="mb-6">
            <div className="flex items-center gap-2.5 mb-5">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
                Process flow
              </span>
              <span aria-hidden className="h-px flex-1 bg-on-dark/10" />
            </div>
          </Reveal>

          <StageFlow />
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
