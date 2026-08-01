import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { getMotionPreference } from "@/lib/motion-preference";

/**
 * Scroll-reveal wrapper. Renders its children hidden, then fades + slides them
 * in the first time they scroll into view (via IntersectionObserver).
 *
 * SSR/no-JS safe: if IntersectionObserver is unavailable or the user prefers
 * reduced motion, the content is shown immediately with no animation. Don't
 * wrap above-the-fold critical copy (e.g. the hero headline) in this — reserve
 * it for secondary sections so nothing important depends on JS to be visible.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div" as ElementType,
}: {
  children: ReactNode;
  className?: string;
  /** Stagger delay in milliseconds. */
  delay?: number;
  as?: ElementType;
}) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Explicit site preference, not the OS media query — see motion-preference.ts.
    if (getMotionPreference() === "reduced" || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={cn("reveal", visible && "is-visible", className)}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
