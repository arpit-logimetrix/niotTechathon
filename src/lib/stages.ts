/**
 * The official SOP process flow for the Technothon 2026 — a single source
 * of truth consumed by both the homepage "How it works" section and the
 * /timeline page. This replaces the earlier (incorrect) student-hackathon
 * stage list. Dates have now been provided and integrated.
 */
export type Stage = {
  title: string;
  body: string;
  /**
   * Which leg of the process this stage belongs to. Used by the /timeline
   * arrow flow to break ten steps into four readable groups (the client asked
   * for "a clear arrow-based chronological flow to improve readability" — ten
   * undifferentiated steps in a row is the thing that wasn't readable). The
   * homepage grid ignores this and just lists all ten in order.
   */
  phase: PhaseId;
  date?: string;
};

export type PhaseId = "entry" | "stage1" | "stage2" | "award";

/** Ordered — the /timeline flow renders phases in this sequence. */
export const PHASES: { id: PhaseId; label: string }[] = [
  { id: "entry", label: "Entry" },
  { id: "stage1", label: "Stage I — Proof of Concept" },
  { id: "stage2", label: "Stage II — Detailed Project Report" },
  { id: "award", label: "Award & execution" },
];

export const STAGES: Stage[] = [
  {
    title: "Registration",
    body: "Eligible organisations register their team and choose the problem statement(s) they wish to enter.",
    phase: "entry",
    date: "03 Aug 2026",
  },
  {
    title: "Proposal submission",
    body: "Submit your Stage-I proposal — a Proof of Concept with concept brief, schematics and feasibility.",
    phase: "entry",
    date: "30 Sep 2026",
  },
  {
    title: "Top 10 shortlisted",
    body: "The strongest proposals for each problem statement are shortlisted for in-person presentation.",
    phase: "stage1",
    date: "15 Oct 2026",
  },
  {
    title: "PoC presentation",
    body: "Shortlisted teams present their Proof of Concept to the jury in person or hybrid mode.",
    phase: "stage1",
    date: "23 Oct 2026",
  },
  {
    title: "Stage-I awardees announced",
    body: "Up to four teams are selected as Stage-I awardees, each with a ₹5 lakh prize.",
    phase: "stage1",
    date: "30 Oct 2026",
  },
  {
    title: "DPR submission",
    body: "Stage-I awardees prepare and submit a Detailed Project Report (DPR).",
    phase: "stage2",
    date: "30 Nov 2026",
  },
  {
    title: "DPR evaluation",
    body: "The Detailed Project Reports are evaluated by the technical committee.",
    phase: "stage2",
  },
  {
    title: "Final winner announced",
    body: "The Stage-II award winners are announced. Up to two teams receive ₹50 lakh each.",
    phase: "stage2",
    date: "10 Dec 2026",
  },
  {
    title: "Agreement signing",
    body: "Winning teams formalise the project agreement with NIOT.",
    phase: "award",
  },
  {
    title: "Milestone-wise fund release",
    body: "Project funds are disbursed against agreed development milestones.",
    phase: "award",
  },
];

/**
 * Who may enter — the four groups of SOP §1, verbatim. Students are explicitly
 * NOT eligible. This list must stay identical to CATEGORY_OPTIONS in
 * @/lib/sop-constants; don't expand it into finer-grained entries, the
 * SOP recognises these four and no others.
 */
export const ELIGIBLE_PARTICIPANTS = [
  "Industries and Industrial Partners, MSMEs",
  "Start-ups",
  "Incubation Centres",
  "Faculty Members/Professors from Academic or Research Institutions",
] as const;
