import { z } from "zod";
import { choiceField, singleFileField } from "@/lib/validators";
import {
  DETAILED_INTRO_SPEC,
  INNOVATION_DESCRIPTION_SPEC,
  METHODOLOGY_SPEC,
  SIMULATIONS_SPEC,
  DRAWINGS_SPEC,
  LAB_DEMO_SPEC,
  TIMELINE_SPEC,
  TRL_SUPPORT_SPEC,
  PRESENTATION_SPEC,
  FINAL_DPR_SPEC,
  TRL_OPTIONS,
} from "@/lib/portal/phase2-file-specs";

/**
 * Phase II (DPR) submission — the 10 sections from the client's spec, each a
 * required single-file upload (the client's spec lists no optional sections
 * here, unlike Phase I). Access to this form at all is gated at the server
 * (organisation must be flagged is_stage1_awardee for this problem statement)
 * — that's a workflow gate, not something this schema validates.
 */
export const phase2Schema = z.object({
  detailed_intro_file_path: singleFileField(
    DETAILED_INTRO_SPEC,
    "the Detailed Introduction document",
  ),
  detailed_intro_file_name: z.string().min(1).max(140),

  innovation_description_file_path: singleFileField(
    INNOVATION_DESCRIPTION_SPEC,
    "the Innovation Description document",
  ),
  innovation_description_file_name: z.string().min(1).max(140),

  methodology_file_path: singleFileField(METHODOLOGY_SPEC, "the Methodology / Flow Chart"),
  methodology_file_name: z.string().min(1).max(140),

  simulations_file_path: singleFileField(SIMULATIONS_SPEC, "the Simulations / Analysis document"),
  simulations_file_name: z.string().min(1).max(140),

  drawings_file_path: singleFileField(DRAWINGS_SPEC, "the 2D/3D Drawings"),
  drawings_file_name: z.string().min(1).max(140),

  lab_demo_file_path: singleFileField(LAB_DEMO_SPEC, "the Lab Scale Demonstration video"),
  lab_demo_file_name: z.string().min(1).max(140),

  timeline_file_path: singleFileField(TIMELINE_SPEC, "the Estimated Timeline document"),
  timeline_file_name: z.string().min(1).max(140),

  trl_level: choiceField(TRL_OPTIONS, "Select a Technology Readiness Level"),
  trl_support_file_path: singleFileField(TRL_SUPPORT_SPEC, "the TRL supporting document"),
  trl_support_file_name: z.string().min(1).max(140),

  presentation_file_path: singleFileField(PRESENTATION_SPEC, "the DPR presentation"),
  presentation_file_name: z.string().min(1).max(140),

  final_dpr_file_path: singleFileField(FINAL_DPR_SPEC, "the Final DPR document (PDF)"),
  final_dpr_file_name: z.string().min(1).max(140),
});

export type Phase2Values = z.output<typeof phase2Schema>;
export type Phase2FormValues = z.input<typeof phase2Schema>;

export const phase2Defaults: Phase2FormValues = {
  detailed_intro_file_path: "",
  detailed_intro_file_name: "",
  innovation_description_file_path: "",
  innovation_description_file_name: "",
  methodology_file_path: "",
  methodology_file_name: "",
  simulations_file_path: "",
  simulations_file_name: "",
  drawings_file_path: "",
  drawings_file_name: "",
  lab_demo_file_path: "",
  lab_demo_file_name: "",
  timeline_file_path: "",
  timeline_file_name: "",
  trl_level: "",
  trl_support_file_path: "",
  trl_support_file_name: "",
  presentation_file_path: "",
  presentation_file_name: "",
  final_dpr_file_path: "",
  final_dpr_file_name: "",
};
