import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The site's uniform dark "water column" wrapper. Provides the `.home-deep`
 * gradient (which also remaps neutral tokens to dark — see styles.css) plus
 * the ambient aurora glow, so every content page reads as the same body of
 * water as the homepage and /timeline. Wrap a page's content sections in this
 * and pair it with `<PageHeader flush />` so the dark header meets the dark
 * body with no light seam.
 */
export function DeepSection({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("home-deep relative text-on-dark", className)}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="aurora-blob right-[-8%] top-[4%] h-72 w-72 bg-secondary"
          style={{ opacity: 0.2 }}
        />
        <div
          className="aurora-blob left-[2%] top-[45%] h-64 w-64 bg-accent"
          style={{ animationDelay: "-9s", opacity: 0.14 }}
        />
        <div
          className="aurora-blob right-[12%] bottom-[6%] h-64 w-64 bg-secondary"
          style={{ animationDelay: "-14s", opacity: 0.16 }}
        />
      </div>
      {children}
    </div>
  );
}
