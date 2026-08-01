/**
 * Per-problem-statement colour scheme.
 *
 * The client asked for PS I and PS II to be distinguishable by distinct colour
 * schemes. PS I keeps the brand seafoam; PS II is a warm amber (see the --ps1 /
 * --ps2 tokens in styles.css for why that specific pairing).
 *
 * Why a lookup table of whole class strings rather than something like
 * `text-${id}`: Tailwind scans source files for COMPLETE class names at build
 * time, so an interpolated name is never generated and the style silently goes
 * missing in production. Every class here must stay spelled out in full.
 *
 * Colour is a secondary cue only — every surface that uses these also shows the
 * "I"/"II" numeral or the full PS label, so the two are still distinguishable
 * without colour vision (GIGW accessibility).
 */

export type PsId = "ps1" | "ps2";

export type PsTheme = {
  /** Solid brand colour — headings, numerals, active labels. */
  text: string;
  /** Dimmed text, for the unselected state of a selector. */
  textMuted: string;
  /** Hover target for a dimmed label. */
  textHover: string;
  /**
   * Selected card — tinted surface + border. Real CSS class, not utilities:
   * `.glass-card` would override them (see the .ps-sel-* note in styles.css).
   */
  selected: string;
  /** Hover hint for an unselected card. Real CSS class, same reason. */
  borderHover: string;
  /** Small pill/badge: tinted background, readable text. */
  badge: string;
  /** Solid fill — the strongest emphasis, e.g. a step marker. */
  solid: string;
  /**
   * Coloured left edge marking a card as PS I / PS II. A real class from
   * styles.css, NOT `border-l-2 border-l-psN` utilities — `.glass-card` sets
   * the `border` shorthand in a later layer and would override them. See the
   * .ps-rule-* block in styles.css.
   */
  rule: string;
};

const PS1: PsTheme = {
  text: "text-ps1",
  textMuted: "text-ps1/35",
  textHover: "group-hover:text-ps1/60",
  selected: "ps-sel-1",
  borderHover: "ps-hov-1",
  badge: "border-ps1/30 bg-ps1/10 text-ps1",
  solid: "bg-ps1 text-ps1-foreground",
  rule: "ps-rule-1",
};

const PS2: PsTheme = {
  text: "text-ps2",
  textMuted: "text-ps2/35",
  textHover: "group-hover:text-ps2/60",
  selected: "ps-sel-2",
  borderHover: "ps-hov-2",
  badge: "border-ps2/30 bg-ps2/10 text-ps2",
  solid: "bg-ps2 text-ps2-foreground",
  rule: "ps-rule-2",
};

const THEMES: Record<PsId, PsTheme> = { ps1: PS1, ps2: PS2 };

/** Falls back to PS I for any unexpected value rather than rendering unstyled. */
export function psTheme(id: string): PsTheme {
  return THEMES[id as PsId] ?? PS1;
}

/** Short human label, e.g. for badges and table cells. */
export function psShortLabel(id: string): string {
  return id === "ps2" ? "PS II" : "PS I";
}
