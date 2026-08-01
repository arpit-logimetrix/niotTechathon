import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { getMotionPreference } from "@/lib/motion-preference";

/**
 * Pointer-tracking 3D tilt + cursor highlight for a card. The whole point of
 * this component is interactivity WITHOUT React state on the hot path: the
 * pointermove handler writes `transform` and the highlight CSS vars (`--mx`,
 * `--my`) straight to the node through a ref — never setState — so there are no
 * per-move re-renders (same rule as the hero/CountUp/Countdown, see CLAUDE.md).
 *
 * SSR-safe and reduced-motion-aware: when the site motion preference is
 * "reduced" (or there's no pointer/JS) no listeners attach and the card is a
 * plain `.glass-card`. `will-change: transform` is set on enter and cleared on
 * leave to avoid the containing-block trap documented in styles.css.
 */
export function TiltCard({
  children,
  className,
  as: Tag = "div" as ElementType,
  /** Maximum tilt in degrees at the card edge. Keep it subtle. */
  max = 6,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  max?: number;
  [key: string]: unknown;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (getMotionPreference() === "reduced") return;
    // Coarse pointers (touch) don't hover — skip the tilt, keep the tap target.
    if (window.matchMedia?.("(pointer: coarse)").matches) return;

    let raf = 0;
    let nextRx = 0;
    let nextRy = 0;

    const apply = () => {
      raf = 0;
      el.style.transform = `perspective(900px) rotateX(${nextRx}deg) rotateY(${nextRy}deg) translateY(-4px)`;
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width; // 0..1
      const py = (e.clientY - r.top) / r.height; // 0..1
      nextRy = (px - 0.5) * 2 * max;
      nextRx = -(py - 0.5) * 2 * max;
      el.style.setProperty("--mx", `${px * 100}%`);
      el.style.setProperty("--my", `${py * 100}%`);
      if (!raf) raf = requestAnimationFrame(apply);
    };

    const onEnter = () => {
      el.style.willChange = "transform";
      el.style.setProperty("--tilt-glow", "1");
    };

    const onLeave = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      el.style.transform = "";
      el.style.willChange = "auto";
      el.style.setProperty("--tilt-glow", "0");
    };

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [max]);

  return (
    <Tag ref={ref} className={cn("tilt-card", className)} {...rest}>
      {children}
    </Tag>
  );
}
