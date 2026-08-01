/**
 * SOP-derived constants shared across the applicant portal, the admin panel and
 * the public content pages. Single source of truth — these values come from the
 * challenge SOP and the client's written clarifications, not from us.
 *
 * (Previously `registration-schema.ts`, which also carried the anonymous
 * one-shot registration form's Zod schema and its own copies of the field
 * primitives. That intake path was replaced by the authenticated applicant
 * portal, and the primitives now live in `validators.ts` — all that legitimately
 * remained were these constants, so the file was reduced to them and renamed to
 * say what it actually is.)
 */

/**
 * SOP §1 eligibility groups. The client confirmed these four in writing, twice —
 * note that "Industries & Industrial Partners / MSMEs" is ONE group, not two,
 * and that students are not eligible in any category. Do not add categories the
 * SOP doesn't recognise.
 */
export const CATEGORY_OPTIONS = [
  { v: "industry_msme", l: "Industries and Industrial Partners, MSMEs" },
  { v: "startup", l: "Start-ups" },
  { v: "incubation_centre", l: "Incubation Centres" },
  {
    v: "faculty_professor",
    l: "Faculty Members/Professors from Academic or Research Institutions",
  },
] as const;

export const PROBLEM_STATEMENT_OPTIONS = [
  { v: "ps1", l: "PS 1 — Collection with Vertical Riser Transport" },
  { v: "ps2", l: "PS 2 — Collection without Vertical Riser" },
] as const;

export const CATEGORY_VALUES = CATEGORY_OPTIONS.map((o) => o.v);
export const PROBLEM_STATEMENT_VALUES = PROBLEM_STATEMENT_OPTIONS.map((o) => o.v);

/** The four SOP declarations — each must be affirmatively accepted. */
export const DECLARATIONS = [
  { key: "eligible", label: "I confirm that I am an eligible participant (not a student)." },
  { key: "read_sop", label: "I have read and understood the challenge SOP." },
  {
    key: "award_terms",
    label: "I understand the Stage-I award is released only after DPR submission.",
  },
  { key: "ipr_terms", label: "I agree to the IPR and confidentiality terms." },
] as const;

/**
 * Innovation / novelty write-up bounds, in WORDS.
 *
 * Both bounds are the client's own rule, not ours: SOP §5 requires the write-up
 * "in minimum 500 words", and the client's clarification set the ceiling —
 * "Minimum word count: 500 words. Maximum word count: 2,000 words. System
 * should validate the word count automatically." Do not change either without
 * the client.
 */
export const ABSTRACT_MIN_WORDS = 500;
export const ABSTRACT_MAX_WORDS = 2000;
