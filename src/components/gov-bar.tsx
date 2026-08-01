import { useEffect, useState } from "react";

/**
 * Government-of-India identity strip (GIGW hybrid). A thin official bar above
 * the main header carrying the national/ministry identity, a skip-to-content
 * accessibility link, and a text-size control — the compliance signals a
 * government website is expected to show, kept subtle so the premium theme
 * below is preserved.
 *
 * The National Emblem is served from `public/emblem.png` (a `public/` asset,
 * so a missing file 404s gracefully). IMPORTANT: the State Emblem of India is
 * legally restricted (State Emblem of India Act, 2005) — drop in the OFFICIAL
 * emblem asset approved by MoES; do not use an unapproved copy.
 */

const FONT_KEY = "technothon:font-scale";
const SCALES = [0.9, 1, 1.1] as const;

export function GovBar() {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    try {
      const stored = Number(window.localStorage.getItem(FONT_KEY));
      if (SCALES.includes(stored as (typeof SCALES)[number])) apply(stored);
    } catch {
      // localStorage unavailable — keep default scale.
    }
  }, []);

  function apply(s: number) {
    setScale(s);
    // Scale the root font-size; all rem/clamp type follows. vh-based layout
    // (the WebGL hero) is unaffected.
    document.documentElement.style.fontSize = `${s * 100}%`;
    try {
      window.localStorage.setItem(FONT_KEY, String(s));
    } catch {
      // ignore persistence failure
    }
  }

  return (
    <div className="border-b border-on-dark/10 bg-[oklch(0.14_0.04_248)] text-on-dark">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[70] focus:rounded-sm focus:bg-accent focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-accent-foreground"
      >
        Skip to main content
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 lg:px-8">
        <div className="flex items-center gap-2.5">
          <img
            src="/emblem.png"
            alt="State Emblem of India"
            width={20}
            height={28}
            className="h-6 w-auto object-contain opacity-90"
          />
          <span className="text-[11px] leading-tight text-on-dark/75">
            <span className="font-semibold text-on-dark">भारत सरकार</span>
            <span className="mx-1.5 text-on-dark/30">|</span>
            Government of India
            <span className="hidden sm:inline">
              <span className="mx-1.5 text-on-dark/30">·</span>
              Ministry of Earth Sciences
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-on-dark/70">
          <span className="hidden sm:inline">Text size</span>
          <div className="flex items-center overflow-hidden rounded-sm border border-on-dark/15">
            {SCALES.map((s, i) => (
              <button
                key={s}
                type="button"
                onClick={() => apply(s)}
                aria-pressed={scale === s}
                aria-label={["Decrease text size", "Default text size", "Increase text size"][i]}
                className={
                  "px-2 py-0.5 font-semibold transition-colors " +
                  (scale === s ? "bg-accent text-accent-foreground" : "hover:bg-on-dark/10")
                }
              >
                {["A-", "A", "A+"][i]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
