export type Milestone = {
  date: Date;
  label: string;
  body: string;
};

/**
 * Single source of truth for Technothon key dates — used by both the
 * /timeline page and the homepage countdown, so they can never drift apart.
 * All dates are IST (UTC+5:30); deadlines are 23:59 IST.
 *
 * ⚠️ THE DATES BELOW ARE TENTATIVE PLACEHOLDERS awaiting confirmation from
 * NIOT. The /timeline lead copy says so ("Dates for each stage will be
 * announced by NIOT") — keep that caveat until real dates arrive.
 *
 * The LABELS, by contrast, are authoritative: they follow the SOP's actual
 * flow. An earlier version described a student-hackathon model ("abstracts",
 * "Stage 1 results", "Stage 2 submission" meaning a fuller proposal), which
 * does not match the SOP. Stage I is the Proof of Concept leg ending in up to
 * 4 awardees at ₹5 L; Stage II is the DPR leg ending in up to 2 awardees at
 * ₹50 L. Don't reintroduce the old wording — see STAGES in stages.ts.
 */
/**
 * Key dates shown in the "Important Dates" banner on the Timeline page and
 * driving the Countdown component. All dates are IST (UTC+5:30); day-end
 * deadlines are 23:59 IST.
 *
 * These are the official confirmed dates supplied by the organizing authority.
 */
export type ImportantDate = {
  date: Date;
  label: string;
  /** Shorter form for tight layouts (countdown label). Falls back to label. */
  shortLabel?: string;
};

export const IMPORTANT_DATES: ImportantDate[] = [
  {
    date: new Date("2026-08-03T00:00:00+05:30"),
    label: "Opening of Registration",
    shortLabel: "Registration opens",
  },
  {
    date: new Date("2026-09-30T23:59:00+05:30"),
    label: "Closing of registration for Proof of Concept",
    shortLabel: "PoC registration closes",
  },
  {
    date: new Date("2026-10-15T00:00:00+05:30"),
    label: "Announcement for in-person presentation to shortlisted candidates of Proof of Concept",
    shortLabel: "Top 10 shortlisted — announced",
  },
  {
    date: new Date("2026-10-23T00:00:00+05:30"),
    label: "In-person / Hybrid presentation",
    shortLabel: "PoC presentation day",
  },
  {
    date: new Date("2026-10-30T00:00:00+05:30"),
    label: "Announcement of shortlisted candidates of POC for the prize money of ₹5 lakhs",
    shortLabel: "Stage-I awardees announced",
  },
  {
    date: new Date("2026-11-30T23:59:00+05:30"),
    label: "Closing date of DPR submission",
    shortLabel: "DPR submission closes",
  },
  {
    date: new Date("2026-12-10T00:00:00+05:30"),
    label: "Announcement of the final winner",
    shortLabel: "Final winner announced",
  },
];

/** @deprecated Use IMPORTANT_DATES directly. Kept for countdown backward-compat. */
export const MILESTONES: Milestone[] = IMPORTANT_DATES.map((d) => ({
  date: d.date,
  label: d.shortLabel ?? d.label,
  body: d.label,
}));


const IST_PARTS = new Intl.DateTimeFormat("en-US", {
  day: "2-digit",
  month: "numeric",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

const MONTH_ABBR = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * "15 Jul 2026" style formatter. Hand-rolled instead of Intl's `month: "short"`
 * because ICU data disagrees across locales/environments on 3- vs 4-letter
 * abbreviations (e.g. en-GB renders September as "Sept").
 */
export const MILESTONE_DATE_FORMAT = {
  format(date: Date): string {
    const parts = IST_PARTS.formatToParts(date);
    const day = parts.find((p) => p.type === "day")?.value ?? "";
    const month = Number(parts.find((p) => p.type === "month")?.value ?? "1");
    const year = parts.find((p) => p.type === "year")?.value ?? "";
    return `${day} ${MONTH_ABBR[month - 1]} ${year}`;
  },
};

/** First milestone strictly after `from` (defaults to now), or null if all have passed. */
export function nextMilestone(from: Date = new Date()): Milestone | null {
  return MILESTONES.find((m) => m.date.getTime() > from.getTime()) ?? null;
}
