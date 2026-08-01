import { z } from "zod";

/**
 * The SOP's 5 weighted evaluation criteria for Stage I PoC (§5). Weights sum
 * to exactly 100 — see the migration's comment on phase1_evaluations for why
 * Schematic=15 / Scalability=10 is the unique resolution of the SOP's ranges
 * (10-15% and 5-10% respectively).
 */
export const EVALUATION_CRITERIA = [
  { key: "concept_score", label: "Concept briefing", maxWeight: 20 },
  { key: "innovation_score", label: "Innovation / Novelty", maxWeight: 25 },
  { key: "schematic_score", label: "Schematic representation", maxWeight: 15 },
  { key: "feasibility_score", label: "Engineering feasibility", maxWeight: 30 },
  { key: "scalability_score", label: "Scalability", maxWeight: 10 },
] as const;

export const EVALUATION_TOTAL_WEIGHT = EVALUATION_CRITERIA.reduce((n, c) => n + c.maxWeight, 0);

function scoreField(label: string, max: number) {
  return z.coerce
    .number({ required_error: `Score for ${label} is required` })
    .min(0, `${label} score can't be negative`)
    .max(max, `${label} score can't exceed ${max}`);
}

export const evaluationSchema = z.object({
  submission_id: z.string().uuid(),
  concept_score: scoreField("Concept briefing", 20),
  innovation_score: scoreField("Innovation / Novelty", 25),
  schematic_score: scoreField("Schematic representation", 15),
  feasibility_score: scoreField("Engineering feasibility", 30),
  scalability_score: scoreField("Scalability", 10),
  comments: z
    .string()
    .trim()
    .max(4000, "Comments must be under 4,000 characters")
    .optional()
    .default(""),
});

export type EvaluationValues = z.output<typeof evaluationSchema>;
export type EvaluationFormValues = z.input<typeof evaluationSchema>;
