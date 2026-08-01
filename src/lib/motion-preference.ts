const STORAGE_KEY = "technothon:motion";

export type MotionPreference = "full" | "reduced";

/**
 * The site's motion default is FULL — the scroll-driven dive is the product,
 * not an opt-in extra. We deliberately do NOT derive this from the OS
 * `prefers-reduced-motion` media query: plenty of users have that switched
 * on for reasons that have nothing to do with motion sensitivity (or don't
 * know it exists at all), which would silently downgrade the experience for
 * them. Reduced motion is instead an explicit, persisted, one-click choice
 * via `<MotionToggle />` (in the footer) — same end state, but opt-in.
 */
export function getMotionPreference(): MotionPreference {
  if (typeof window === "undefined") return "full";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "reduced" || stored === "full") return stored;
  } catch {
    // localStorage unavailable (private browsing, etc.) — fall through.
  }
  return "full";
}

export function applyMotionPreference(pref: MotionPreference) {
  document.documentElement.classList.toggle("reduce-motion", pref === "reduced");
}

export function setMotionPreference(pref: MotionPreference) {
  try {
    window.localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // ignore — the in-memory class toggle below still applies for this load.
  }
  applyMotionPreference(pref);
}

/**
 * Pre-hydration inline script (see `__root.tsx`): applies the stored
 * preference to `<html>` before first paint so there's never a flash of the
 * wrong motion state. Absent a stored value the class is simply omitted,
 * which is already the full-motion default — nothing to do in that case.
 */
export const MOTION_INIT_SCRIPT = `(function(){try{if(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)})==="reduced"){document.documentElement.classList.add("reduce-motion");}}catch(e){}})();`;
