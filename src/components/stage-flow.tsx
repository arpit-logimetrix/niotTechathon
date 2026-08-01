import { ArrowRight, ArrowDown } from "lucide-react";
import { STAGES, PHASES } from "@/lib/stages";
import { Reveal } from "@/components/reveal";
import { cn } from "@/lib/utils";

/**
 * The SOP process flow for /timeline, drawn as an explicit arrow chain.
 *
 * Replaces the earlier StageStepper (a vertical rail of numbered circles you
 * clicked through). The client asked to "redesign the timeline using a clear
 * arrow-based chronological flow to improve readability" — two problems with
 * the old one: direction was implied by position rather than shown, and only
 * one stage's detail was visible at a time, so you couldn't read the process
 * end to end.
 *
 * So: every stage is on screen at once, in order, with real arrows between
 * them, and the ten steps are grouped into the four legs of the process
 * (PHASES) because ten undifferentiated steps is the thing that wasn't
 * readable.
 *
 * Layout — arrows point the way the eye actually travels at each breakpoint:
 *   mobile  : one column, ArrowDown between every card
 *   desktop : each phase is a row, ArrowRight between cards in the row,
 *             ArrowDown between phases
 * Both arrow sets are always in the DOM and swapped with `hidden`/`md:flex`
 * rather than rendered conditionally, so there's no layout shift on resize and
 * nothing depends on measuring the viewport during render (SSR-safe).
 *
 * Static by design: no scroll-linked or looping animation, so there's nothing
 * for `.reduce-motion` to opt out of beyond the `<Reveal>` entrance, which
 * already honours it.
 */
export function StageFlow() {
  return (
    <ol className="space-y-4">
      {PHASES.map((phase, phaseIndex) => {
        const stages = STAGES.filter((s) => s.phase === phase.id);
        // Global 01..10 numbering must survive the grouping — a stage's number
        // is its position in the whole process, not within its phase.
        const firstNumber = STAGES.findIndex((s) => s.phase === phase.id) + 1;
        const lastPhase = phaseIndex === PHASES.length - 1;

        return (
          <li key={phase.id}>
            <Reveal delay={phaseIndex * 60}>
              <div className="rounded-md border border-on-dark/10 bg-on-dark/[0.03] p-4 sm:p-5">
                <div className="flex items-center gap-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-accent">
                    {phase.label}
                  </span>
                  <span aria-hidden className="h-px flex-1 bg-on-dark/10" />
                  <span className="text-[11px] tabular-nums text-on-dark/40">
                    {String(firstNumber).padStart(2, "0")}–
                    {String(firstNumber + stages.length - 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="mt-4 flex flex-col md:flex-row md:items-stretch">
                  {stages.map((stage, i) => (
                    <div key={stage.title} className="contents">
                      {i > 0 && <StepArrow />}
                      <div className="glass-card flex-1 p-4">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-display text-2xl font-bold leading-none text-accent/40">
                            {String(firstNumber + i).padStart(2, "0")}
                          </span>
                          <h3 className="text-sm font-semibold text-on-dark">{stage.title}</h3>
                        </div>
                        {stage.date && (
                          <div className="mt-1 text-xs font-semibold text-accent/80">
                            {stage.date}
                          </div>
                        )}
                        <p className="mt-2 text-xs leading-relaxed text-on-dark/65">{stage.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

            {!lastPhase && <PhaseArrow />}
          </li>
        );
      })}
    </ol>
  );
}

/** Between two stages inside a phase: down on mobile, right on desktop. */
function StepArrow() {
  return (
    <div aria-hidden className="flex shrink-0 items-center justify-center py-2 md:px-2 md:py-0">
      <ArrowDown className="h-4 w-4 text-accent/50 md:hidden" />
      <ArrowRight className="hidden h-4 w-4 text-accent/50 md:block" />
    </div>
  );
}

/** Between two phases — always downward, at both breakpoints. */
function PhaseArrow() {
  return (
    <div aria-hidden className="flex items-center justify-center gap-1.5 py-1">
      <span className={cn("h-4 w-px bg-accent/25")} />
      <ArrowDown className="h-4 w-4 text-accent/60" />
      <span className={cn("h-4 w-px bg-accent/25")} />
    </div>
  );
}
