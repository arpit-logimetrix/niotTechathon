import type { ReactNode } from "react";
import { Reveal } from "@/components/reveal";
import { FormLabel } from "@/components/ui/form";

/**
 * Shared numbered-step fieldset chrome for multi-section forms — same look
 * as the legacy /register form, extracted here so the new portal forms (and
 * any future multi-step form) don't re-declare it.
 */
export function Fieldset({
  step,
  legend,
  children,
}: {
  step: number;
  legend: string;
  children: ReactNode;
}) {
  return (
    <Reveal
      as="fieldset"
      delay={step * 60}
      className="space-y-4 rounded-md border border-border bg-card p-6 shadow-[var(--shadow-subtle)] transition-[border-color,box-shadow] duration-300 focus-within:border-secondary/50 focus-within:shadow-[var(--shadow-elevated)] sm:p-8"
    >
      <legend className="sr-only">{legend}</legend>
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-secondary/30 bg-secondary/10 text-xs font-bold text-secondary">
          {String(step).padStart(2, "0")}
        </span>
        <span className="text-xs font-semibold uppercase tracking-[0.25em] text-secondary">
          {legend}
        </span>
      </div>
      {children}
    </Reveal>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <FormLabel className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
      {children}
    </FormLabel>
  );
}
