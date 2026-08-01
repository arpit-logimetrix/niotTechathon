import { useEffect, useState } from "react";
import { PauseCircle, Waves } from "lucide-react";
import {
  getMotionPreference,
  setMotionPreference,
  type MotionPreference,
} from "@/lib/motion-preference";
import { cn } from "@/lib/utils";

/**
 * Explicit, persisted opt-in for the calm/static site experience — the one
 * control that actually changes motion (see src/lib/motion-preference.ts for
 * why this isn't tied to the OS `prefers-reduced-motion` setting). Reloads on
 * change: the WebGL hero's imperative Three.js setup isn't built to hot-swap
 * modes mid-session, and toggling this is a rare, deliberate action.
 */
export function MotionToggle({ className }: { className?: string }) {
  const [pref, setPref] = useState<MotionPreference | null>(null);

  useEffect(() => {
    setPref(getMotionPreference());
  }, []);

  // Render nothing until mounted — avoids briefly showing the wrong label
  // before we know the stored preference.
  if (pref === null) return null;

  const reduced = pref === "reduced";

  return (
    <button
      type="button"
      onClick={() => {
        setMotionPreference(reduced ? "full" : "reduced");
        window.location.reload();
      }}
      aria-pressed={reduced}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs text-on-dark/60 transition-colors hover:text-on-dark",
        className,
      )}
    >
      {reduced ? <Waves className="h-3.5 w-3.5" /> : <PauseCircle className="h-3.5 w-3.5" />}
      {reduced ? "Enable full motion" : "Reduce motion"}
    </button>
  );
}
