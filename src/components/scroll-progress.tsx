import { useEffect, useRef } from "react";

/**
 * Slim reading-progress bar pinned to the very top of the viewport.
 *
 * Mounted on EVERY page (SiteLayout), so it must never touch React state on
 * the scroll path: a scroll listener records the target, and one rAF loop
 * eases toward it and writes `transform: scaleX(...)` (compositor-only)
 * straight to the DOM. A previous version called `setState` per scroll event
 * and animated `width` (layout) — a re-render + layout pass on every scroll
 * frame, site-wide, which visibly dragged scrolling down in production.
 */
export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;

    let target = 0;
    let current = 0;
    let raf = 0;

    const measure = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      target = max > 0 ? doc.scrollTop / max : 0;
    };

    const loop = () => {
      raf = requestAnimationFrame(loop);
      current += (target - current) * 0.25;
      if (Math.abs(target - current) < 0.0005) current = target;
      el.style.transform = `scaleX(${current})`;
    };

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="fixed inset-x-0 top-0 z-[60] h-0.5 bg-transparent" aria-hidden="true">
      <div
        ref={barRef}
        className="h-full origin-left bg-gradient-to-r from-secondary via-accent to-secondary"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
