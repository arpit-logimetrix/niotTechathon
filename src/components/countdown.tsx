import { useEffect, useRef, useState } from "react";
import { nextMilestone, type Milestone } from "@/lib/milestones";
import { getMotionPreference } from "@/lib/motion-preference";

type Remaining = { days: number; hours: number; minutes: number; seconds: number };

function remainingUntil(target: Date, from: Date): Remaining {
  const totalSeconds = Math.max(0, Math.floor((target.getTime() - from.getTime()) / 1000));
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

const UNITS = ["Days", "Hours", "Min", "Sec"] as const;

/**
 * Live countdown to the next upcoming Technothon milestone (see
 * src/lib/milestones.ts). Renders "--" placeholders on the server / first
 * paint, then resolves the milestone client-side (it's time-dependent, so SSR
 * must never guess it).
 *
 * React renders exactly ONCE after the milestone resolves. The per-second
 * updates write `textContent` through refs from a drift-corrected timer
 * (scheduled to the next real second boundary), and the seconds digit pulses
 * via the Web Animations API. A previous version re-rendered all four tiles
 * every second and remounted the seconds digit via a changing `key` — inside
 * a `backdrop-blur` container that meant a full blur repaint per tick, and
 * `setInterval` drift made the pulse visibly stutter under load.
 */
export function Countdown({ className }: { className?: string }) {
  const [milestone, setMilestone] = useState<Milestone | null>(null);
  const digitRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const ms = nextMilestone();
    setMilestone(ms);
    if (!ms) return;

    const pulse = getMotionPreference() !== "reduced";
    let timeout = 0;
    let last: Remaining | null = null;

    const update = () => {
      const r = remainingUntil(ms.date, new Date());
      const values = [r.days, r.hours, r.minutes, r.seconds];
      const lastValues = last ? [last.days, last.hours, last.minutes, last.seconds] : null;

      values.forEach((v, i) => {
        if (lastValues && lastValues[i] === v) return;
        const el = digitRefs.current[i];
        if (!el) return;
        el.textContent = String(v).padStart(2, "0");
        // Pulse only the seconds digit — compositor-driven, no remount.
        if (pulse && i === 3) {
          el.animate(
            [
              { transform: "scale(1.16)", opacity: 0.55 },
              { transform: "scale(1)", opacity: 1 },
            ],
            { duration: 380, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
          );
        }
      });
      last = r;

      // Re-align to the next real second boundary so the tick never drifts.
      timeout = window.setTimeout(update, 1000 - (Date.now() % 1000) + 10);
    };

    update();
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div className={className}>
      {milestone && (
        <div className="text-xs font-semibold uppercase tracking-widest text-accent">
          Countdown to {milestone.label}
        </div>
      )}
      <div className={milestone ? "mt-3" : undefined}>
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {UNITS.map((label, i) => (
            <div
              key={label}
              className="rounded-sm border border-on-dark/15 bg-on-dark/5 px-2 py-3 text-center backdrop-blur"
            >
              <div
                ref={(el) => {
                  digitRefs.current[i] = el;
                }}
                className="text-xl font-bold tabular-nums text-on-dark sm:text-3xl"
              >
                --
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-widest text-on-dark/60">
                {label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
