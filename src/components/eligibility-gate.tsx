import { useEffect, useState } from "react";
import { X, ShieldCheck, Ban } from "lucide-react";
import { ELIGIBLE_PARTICIPANTS } from "@/lib/stages";

const DISMISS_KEY = "technothon:eligibility-ack";

/**
 * "Check your eligibility" pop-up shown when the site opens (client request:
 * the site becomes usable only after the visitor closes it with the X). Shown
 * once per browsing session — sessionStorage, so it reappears on a fresh visit
 * but not on every in-app navigation.
 *
 * Client-only: it reads sessionStorage and must not run during SSR (there'd be
 * no storage and a hydration mismatch), so it renders null until mounted.
 * Backdrop clicks do NOT dismiss — only the X (or Escape for accessibility) —
 * matching "closes the pop-up by clicking the X".
 */
export function EligibilityGate() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      if (sessionStorage.getItem(DISMISS_KEY) !== "1") setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    // Lock body scroll while the gate is up, and allow Escape to close.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function close() {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* private mode — just close for this view */
    }
    setOpen(false);
  }

  if (!mounted || !open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="eligibility-gate-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[oklch(0.08_0.03_248/0.7)] p-4 backdrop-blur-sm"
    >
      <div className="animate-pop-in relative w-full max-w-lg overflow-hidden rounded-md border border-on-dark/15 bg-[oklch(0.14_0.045_248)] text-on-dark shadow-2xl">
        <button
          type="button"
          onClick={close}
          aria-label="Close eligibility notice"
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-sm text-on-dark/70 transition-colors hover:bg-on-dark/10 hover:text-on-dark"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="px-6 pb-6 pt-7 sm:px-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-accent">
            <ShieldCheck className="h-4 w-4" /> Check your eligibility
          </div>
          <h2 id="eligibility-gate-title" className="mt-3 font-display text-2xl font-bold">
            Who can participate in Technothon 2026
          </h2>
          <p className="mt-2 text-sm text-on-dark/70">
            Participation is open only to the following categories.
          </p>

          <ul className="mt-4 space-y-2">
            {ELIGIBLE_PARTICIPANTS.map((e) => (
              <li key={e} className="flex items-start gap-2.5 text-sm text-on-dark/90">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                {e}
              </li>
            ))}
          </ul>

          <p className="mt-4 flex items-start gap-2.5 rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-medium text-on-dark">
            <Ban className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            Students, either as individuals or as independent teams, are not eligible to
            participate.
          </p>

          <button
            type="button"
            onClick={close}
            className="btn-glow mt-6 inline-flex w-full items-center justify-center rounded-sm bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent/90"
          >
            I understand — enter the site
          </button>
        </div>
      </div>
    </div>
  );
}
