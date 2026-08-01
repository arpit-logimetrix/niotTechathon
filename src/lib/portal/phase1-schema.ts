import { z } from "zod";
import {
  nameField,
  emailField,
  phoneField,
  textField,
  choiceField,
  mustAccept,
  wordBoundedText,
  singleFileField,
  filePathRegex,
} from "@/lib/validators";
import {
  PROBLEM_STATEMENT_OPTIONS,
  PROBLEM_STATEMENT_VALUES,
  DECLARATIONS,
  ABSTRACT_MIN_WORDS,
  ABSTRACT_MAX_WORDS,
} from "@/lib/sop-constants";
import {
  CONCEPT_BRIEFING_SPEC,
  SCHEMATIC_SPEC,
  FEASIBILITY_SPEC,
  SCALABILITY_SPEC,
  MAX_CO_APPLICANTS,
  MAX_SCHEMATIC_FILES,
} from "@/lib/portal/file-specs";

export { PROBLEM_STATEMENT_OPTIONS, PROBLEM_STATEMENT_VALUES, DECLARATIONS };

/** Concept Summary: the client's spec gives only a ceiling (1,000 words). */
export const CONCEPT_SUMMARY_MAX_WORDS = 1000;

const coApplicantSchema = z.object({
  name: nameField("Co-applicant name"),
  designation: textField("Co-applicant designation", { min: 2, max: 100 }),
  organization: textField("Co-applicant organization", { min: 2, max: 200 }),
  email: emailField("Co-applicant email"),
  mobile: phoneField("Co-applicant mobile number"),
});

const schematicFileSchema = z.object({
  path: z.string().refine((v) => filePathRegex(SCHEMATIC_SPEC).test(v), {
    message: "Invalid schematic file",
  }),
  name: textField("Schematic file name", { min: 1, max: 140 }),
});

export const phase1Schema = z
  .object({
    problem_statement: choiceField(PROBLEM_STATEMENT_VALUES, "Select a problem statement"),
    proposal_title: textField("Team/Proposal title", { min: 5, max: 200 }),
    lead_applicant_name: nameField("Lead applicant name"),
    co_applicants: z
      .array(coApplicantSchema)
      .max(MAX_CO_APPLICANTS, `At most ${MAX_CO_APPLICANTS} co-applicants are allowed`),

    concept_summary: wordBoundedText("Concept summary", { min: 1, max: CONCEPT_SUMMARY_MAX_WORDS }),
    // Same 500-2000 word bounds as the legacy /register form's write-up (SOP §5) —
    // reused from sop-constants.ts rather than re-declared.
    innovation_writeup: wordBoundedText("Innovation / novelty write-up", {
      min: ABSTRACT_MIN_WORDS,
      max: ABSTRACT_MAX_WORDS,
    }),

    concept_briefing_file_path: singleFileField(
      CONCEPT_BRIEFING_SPEC,
      "your Concept Briefing document",
    ),
    concept_briefing_file_name: textField("Concept briefing file name", { min: 1, max: 140 }),

    /**
     * Multiple files allowed (drawings + an animation is a normal case) —
     * documented assumption, since the client's spec didn't say single vs.
     * multiple for this section.
     */
    schematic_files: z
      .array(schematicFileSchema)
      .min(1, "Attach at least one schematic file")
      .max(MAX_SCHEMATIC_FILES, `At most ${MAX_SCHEMATIC_FILES} schematic files are allowed`),

    feasibility_file_path: singleFileField(
      FEASIBILITY_SPEC,
      "your Engineering Feasibility document",
    ),
    feasibility_file_name: textField("Feasibility file name", { min: 1, max: 140 }),

    scalability_file_path: singleFileField(SCALABILITY_SPEC, "your Scalability document"),
    scalability_file_name: textField("Scalability file name", { min: 1, max: 140 }),

    eligible: mustAccept("Please confirm your eligibility"),
    read_sop: mustAccept("Please confirm you have read the SOP"),
    award_terms: mustAccept("Please acknowledge the award-release terms"),
    ipr_terms: mustAccept("Please agree to the IPR and confidentiality terms"),
    consent_given: mustAccept("Please confirm your consent to proceed"),
    /** Honeypot: hidden from real users, so anything here means a bot. */
    website: z.string().max(0, "Invalid submission").optional().default(""),
  })
  // Co-applicant emails must be distinct from each other.
  .superRefine((val, ctx) => {
    const seen = new Set<string>();
    val.co_applicants.forEach((c, i) => {
      if (seen.has(c.email)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["co_applicants", i, "email"],
          message: "This email is already used by another co-applicant",
        });
      } else {
        seen.add(c.email);
      }
    });
  });

export type Phase1Values = z.output<typeof phase1Schema>;
export type Phase1FormValues = z.input<typeof phase1Schema>;

export const phase1Defaults: Phase1FormValues = {
  problem_statement: "",
  proposal_title: "",
  lead_applicant_name: "",
  co_applicants: [],
  concept_summary: "",
  innovation_writeup: "",
  concept_briefing_file_path: "",
  concept_briefing_file_name: "",
  schematic_files: [],
  feasibility_file_path: "",
  feasibility_file_name: "",
  scalability_file_path: "",
  scalability_file_name: "",
  eligible: false,
  read_sop: false,
  award_terms: false,
  ipr_terms: false,
  consent_given: false,
  website: "",
};
