import { useEffect, useRef } from "react";
import { getMotionPreference } from "@/lib/motion-preference";

/**
 * Animated number counter. Accepts a display string like "150+", "₹10 L" or
 * "Pan-India": it splits off a leading prefix and trailing suffix and animates
 * only the numeric middle from 0 to its value the first time it scrolls into
 * view. Non-numeric strings render verbatim.
 *
 * SSR-safe: the final value is rendered on the server and pre-hydration, so
 * the text is always present even before (or without) the animation.
 *
 * The animation writes `textContent` directly from a rAF loop — deliberately
 * NO React state. A previous version called `setState` per frame with the
 * (identity-unstable) regex match in the effect deps, so every frame tore the
 * effect down, spawned a fresh IntersectionObserver, and restarted the count
 * from 0 — the counter visibly stutter-looped instead of settling.
 */
export function CountUp({
  value,
  duration = 1600,
  className,
}: {
  value: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Optional prefix, a numeric run (thousands separators / decimals), and
    // an optional suffix (+, L, …). Non-numeric values never animate.
    const match = value.match(/^(\D*?)(\d[\d.,]*\d|\d)(.*)$/s);
    if (!match) return;
    if (getMotionPreference() === "reduced" || typeof IntersectionObserver === "undefined") {
      return;
    }

    const [, prefix, numStr, suffix] = match;
    const target = Number(numStr.replace(/,/g, ""));
    const decimals = numStr.includes(".") ? numStr.split(".")[1].length : 0;
    const grouped = numStr.includes(",");
    const format = (n: number) => {
      const rounded = Number(n.toFixed(decimals));
      const s =
        grouped && decimals === 0 ? rounded.toLocaleString("en-IN") : rounded.toFixed(decimals);
      return `${prefix}${s}${suffix}`;
    };

    let raf = 0;
    let start = 0;
    const animate = (t: number) => {
      if (!start) start = t;
      const p = Math.min((t - start) / duration, 1);
      // easeOutExpo for a fast, premium settle
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      el.textContent = format(target * eased);
      if (p < 1) raf = requestAnimationFrame(animate);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          el.textContent = format(0);
          raf = requestAnimationFrame(animate);
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}
