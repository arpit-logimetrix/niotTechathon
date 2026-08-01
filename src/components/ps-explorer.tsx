import { useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PROBLEM_STATEMENTS } from "@/lib/problem-statements";
import { psTheme } from "@/lib/ps-theme";
import { cn, handleGlow } from "@/lib/utils";

/**
 * Interactive explorer for the two problem statements — a tab/selector where
 * clicking a statement reveals its background and full scope, mirroring the
 * "click a category to explore" pattern the client asked for. Selection is a
 * click interaction (React state is fine here — it's not a per-frame animation
 * hot path); the reveal itself is a CSS keyframe (`.animate-ps-in`) keyed on the
 * active id so it re-plays on each switch. Keyboard accessible (arrow keys +
 * roving tabindex), SSR-safe.
 *
 * `compact` renders the homepage teaser: selectors + a trimmed panel that links
 * out to /theme for the full brief.
 */
export function PsExplorer({ compact = false }: { compact?: boolean }) {
  const [activeId, setActiveId] = useState(PROBLEM_STATEMENTS[0].id);
  const active = PROBLEM_STATEMENTS.find((p) => p.id === activeId) ?? PROBLEM_STATEMENTS[0];
  const baseId = useId();

  function onKeyNav(e: React.KeyboardEvent, index: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" ? 1 : -1;
    const next = (index + dir + PROBLEM_STATEMENTS.length) % PROBLEM_STATEMENTS.length;
    setActiveId(PROBLEM_STATEMENTS[next].id);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  }

  return (
    <div>
      {/* Selectors */}
      <div role="tablist" aria-label="Problem statements" className="grid gap-4 sm:grid-cols-2">
        {PROBLEM_STATEMENTS.map((ps, i) => {
          const selected = ps.id === activeId;
          const t = psTheme(ps.id);
          return (
            <button
              key={ps.id}
              id={`${baseId}-tab-${i}`}
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveId(ps.id)}
              onKeyDown={(e) => onKeyNav(e, i)}
              onMouseMove={handleGlow}
              className={cn(
                "btn-glow group glass-card relative flex items-start gap-4 p-5 text-left transition sm:p-6",
                selected ? t.selected : t.borderHover,
              )}
            >
              <span
                className={cn(
                  "font-display text-4xl font-bold leading-none transition-colors sm:text-5xl",
                  selected ? t.text : cn(t.textMuted, t.textHover),
                )}
              >
                {ps.number}
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    "block text-[11px] font-semibold uppercase tracking-widest",
                    t.text,
                  )}
                >
                  Problem Statement {ps.number}
                </span>
                <span className="mt-1 block text-sm font-semibold text-on-dark/90">{ps.short}</span>
                <span
                  className={cn(
                    "mt-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest transition-opacity",
                    selected
                      ? cn(t.text, "opacity-100")
                      : "text-on-dark/45 opacity-0 group-hover:opacity-100",
                  )}
                >
                  {selected ? "Now viewing" : "Explore"}{" "}
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Detail panel — re-keyed on active id so the entrance animation replays */}
      <div id={`${baseId}-panel`} role="tabpanel" aria-live="polite" className="mt-8">
        <div
          key={active.id}
          className={cn("animate-ps-in relative overflow-hidden rounded-2xl border border-on-dark/20 bg-on-dark/10 p-6 shadow-2xl backdrop-blur-xl sm:p-10", psTheme(active.id).rule)}
        >
          {/* Subtle glowing accent background */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />

          <div className="relative">
            <div
              className={cn(
                "text-[11px] font-bold uppercase tracking-[0.2em]",
                psTheme(active.id).text,
              )}
            >
              Problem Statement {active.number}
            </div>
            <h3 className="mt-2 text-xl font-bold sm:text-2xl tracking-tight">{active.title}</h3>

            <div className="mt-8 flex flex-col gap-10 md:flex-row md:items-start">
              {/* Left Column: Illustration */}
              {!compact && (
                <div className="shrink-0 md:w-5/12 lg:w-1/3">
                  <div className="mx-auto max-w-sm overflow-hidden rounded-xl border border-on-dark/20 bg-black/40 p-3 shadow-inner">
                    <img
                      src={active.image}
                      alt={active.imageAlt}
                      className="h-auto w-full object-contain mix-blend-screen"
                      loading="lazy"
                    />
                  </div>
                </div>
              )}

              {/* Right Column: Text Content */}
              <div className="flex-1">
                <p
                  className={cn(
                    "text-base leading-relaxed text-on-dark/80",
                    compact && "line-clamp-4",
                  )}
                >
                  {active.background}
                </p>

                <div className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-on-dark/60">
                  Scope for innovation
                </div>
                <ul className="mt-4 flex flex-wrap gap-2.5">
                  {(compact ? active.scope.slice(0, 8) : active.scope).map((s, i) => (
                    <li
                      key={s}
                      className="animate-ps-chip rounded-full border border-on-dark/20 bg-on-dark/10 px-3 py-1.5 text-xs font-medium text-on-dark/90 shadow-sm transition-colors hover:bg-on-dark/20 hover:text-white"
                      style={{ animationDelay: `${Math.min(i * 35, 400)}ms` }}
                    >
                      {s}
                    </li>
                  ))}
                  {compact && active.scope.length > 8 && (
                    <li
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-bold shadow-sm",
                        psTheme(active.id).badge,
                      )}
                    >
                      +{active.scope.length - 8} more
                    </li>
                  )}
                </ul>

                <p className="mt-6 text-sm italic text-on-dark/60">{active.note}</p>
              </div>
            </div>
          </div>

          {compact && (
            <Link
              to="/theme"
              className={cn(
                "mt-4 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline",
                psTheme(active.id).text,
              )}
            >
              Read the full brief <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
