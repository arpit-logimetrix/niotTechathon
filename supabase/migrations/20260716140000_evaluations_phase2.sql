-- ============================================================================
-- Evaluator scoring (Phase I) + Phase II DPR submission.
--
-- Builds on 20260716120000_portal_phase1.sql (organizations, phase1_submissions,
-- the 'evaluator' role already added to app_role). No legacy rows exist in any
-- table here, so constraints are added directly — no NOT VALID/backfill dance.
--
-- Safe to re-run: every statement is idempotent.
-- ============================================================================

-- --------------------------------------------------------- phase1_evaluations
-- One row per (submission, evaluator) — created by an admin assignment (empty
-- scores, status='assigned'), filled in by the evaluator (status='submitted').
--
-- Weights: the SOP (§5) gives Concept 20%, Innovation 25%, Feasibility 30%
-- fixed, but Schematic as a RANGE (10-15%) and Scalability as a RANGE
-- (5-10%). Weights must sum to 100 for a weighted total to mean anything, and
-- 20+25+30=75 fixed leaves 25 to split between the two ranges — the ONLY pair
-- of values from those ranges that sums to 25 is Schematic=15, Scalability=10
-- (any other combination under-covers or over-covers 100%). That is not an
-- arbitrary choice, it is the unique solution; flagged to the client as the
-- resolved assumption per their request to document assumptions made.
CREATE TABLE IF NOT EXISTS public.phase1_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.phase1_submissions(id) ON DELETE CASCADE,
  evaluator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  concept_score NUMERIC,
  innovation_score NUMERIC,
  schematic_score NUMERIC,
  feasibility_score NUMERIC,
  scalability_score NUMERIC,
  weighted_total NUMERIC GENERATED ALWAYS AS (
    COALESCE(concept_score, 0) + COALESCE(innovation_score, 0) + COALESCE(schematic_score, 0) +
    COALESCE(feasibility_score, 0) + COALESCE(scalability_score, 0)
  ) STORED,
  comments TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'assigned',

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT phase1_eval_unique UNIQUE (submission_id, evaluator_id),
  CONSTRAINT phase1_eval_status_chk CHECK (status IN ('assigned', 'submitted')),
  CONSTRAINT phase1_eval_concept_chk CHECK (concept_score IS NULL OR concept_score BETWEEN 0 AND 20),
  CONSTRAINT phase1_eval_innovation_chk
    CHECK (innovation_score IS NULL OR innovation_score BETWEEN 0 AND 25),
  CONSTRAINT phase1_eval_schematic_chk
    CHECK (schematic_score IS NULL OR schematic_score BETWEEN 0 AND 15),
  CONSTRAINT phase1_eval_feasibility_chk
    CHECK (feasibility_score IS NULL OR feasibility_score BETWEEN 0 AND 30),
  CONSTRAINT phase1_eval_scalability_chk
    CHECK (scalability_score IS NULL OR scalability_score BETWEEN 0 AND 10)
);
CREATE INDEX IF NOT EXISTS phase1_evaluations_submission_idx ON public.phase1_evaluations (submission_id);
CREATE INDEX IF NOT EXISTS phase1_evaluations_evaluator_idx ON public.phase1_evaluations (evaluator_id);

DROP TRIGGER IF EXISTS phase1_evaluations_set_updated_at ON public.phase1_evaluations;
CREATE TRIGGER phase1_evaluations_set_updated_at BEFORE UPDATE ON public.phase1_evaluations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT ON public.phase1_evaluations TO authenticated;
GRANT ALL ON public.phase1_evaluations TO service_role;
ALTER TABLE public.phase1_evaluations ENABLE ROW LEVEL SECURITY;

-- An evaluator sees ONLY their own assignment/score row for a submission —
-- never another evaluator's score for the same submission (independent,
-- unbiased evaluation, per the client's explicit requirement).
DROP POLICY IF EXISTS "Evaluators view own assignments" ON public.phase1_evaluations;
CREATE POLICY "Evaluators view own assignments" ON public.phase1_evaluations
  FOR SELECT TO authenticated USING (evaluator_id = auth.uid());
DROP POLICY IF EXISTS "Admins view all evaluations" ON public.phase1_evaluations;
CREATE POLICY "Admins view all evaluations" ON public.phase1_evaluations
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- An evaluator must be able to read the submission they've been assigned to
-- (the existing phase1_submissions policies only cover the owning org + admin).
DROP POLICY IF EXISTS "Evaluators view assigned phase1 submissions" ON public.phase1_submissions;
CREATE POLICY "Evaluators view assigned phase1 submissions" ON public.phase1_submissions
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.phase1_evaluations e
    WHERE e.submission_id = phase1_submissions.id AND e.evaluator_id = auth.uid()
  ));

-- ---------------------------------------------------------- phase2_submissions
-- The DPR. Gated at the application layer (server checks
-- phase1_submissions.is_stage1_awardee = true for the same org+PS before
-- accepting an insert) — that's a one-time workflow gate, not a per-value
-- format rule, so it belongs in application code rather than a DB CHECK.
CREATE TABLE IF NOT EXISTS public.phase2_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  phase1_submission_id UUID NOT NULL REFERENCES public.phase1_submissions(id) ON DELETE CASCADE,
  problem_statement TEXT NOT NULL,
  reference_no TEXT NOT NULL UNIQUE,
  version INT NOT NULL DEFAULT 1,

  detailed_intro_file_path TEXT NOT NULL,
  detailed_intro_file_name TEXT NOT NULL,
  innovation_description_file_path TEXT NOT NULL,
  innovation_description_file_name TEXT NOT NULL,
  methodology_file_path TEXT NOT NULL,
  methodology_file_name TEXT NOT NULL,
  simulations_file_path TEXT NOT NULL,
  simulations_file_name TEXT NOT NULL,
  drawings_file_path TEXT NOT NULL,
  drawings_file_name TEXT NOT NULL,
  lab_demo_file_path TEXT NOT NULL,
  lab_demo_file_name TEXT NOT NULL,
  timeline_file_path TEXT NOT NULL,
  timeline_file_name TEXT NOT NULL,
  trl_level TEXT NOT NULL,
  trl_support_file_path TEXT NOT NULL,
  trl_support_file_name TEXT NOT NULL,
  presentation_file_path TEXT NOT NULL,
  presentation_file_name TEXT NOT NULL,
  final_dpr_file_path TEXT NOT NULL,
  final_dpr_file_name TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT phase2_unique_org_ps UNIQUE (organization_id, problem_statement),
  CONSTRAINT phase2_problem_statement_chk CHECK (problem_statement IN ('ps1', 'ps2')),
  CONSTRAINT phase2_status_chk CHECK (status IN ('submitted', 'under_review', 'approved', 'rejected')),
  CONSTRAINT phase2_trl_chk CHECK (trl_level IN (
    'TRL 1', 'TRL 2', 'TRL 3', 'TRL 4', 'TRL 5', 'TRL 6', 'TRL 7', 'TRL 8', 'TRL 9'
  )),

  CONSTRAINT phase2_detailed_intro_chk
    CHECK (detailed_intro_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|doc|docx)$'),
  CONSTRAINT phase2_innovation_description_chk
    CHECK (innovation_description_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|doc|docx)$'),
  CONSTRAINT phase2_methodology_chk
    CHECK (methodology_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|ppt|pptx|jpg|jpeg|png)$'),
  CONSTRAINT phase2_simulations_chk
    CHECK (simulations_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|xls|xlsx|zip)$'),
  CONSTRAINT phase2_drawings_chk
    CHECK (drawings_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(dwg|step|stp|pdf|zip)$'),
  CONSTRAINT phase2_lab_demo_chk
    CHECK (lab_demo_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(mp4|mov|avi)$'),
  CONSTRAINT phase2_timeline_chk
    CHECK (timeline_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|xlsx|pptx)$'),
  CONSTRAINT phase2_trl_support_chk
    CHECK (trl_support_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.pdf$'),
  CONSTRAINT phase2_presentation_chk
    CHECK (presentation_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(ppt|pptx|pdf)$'),
  CONSTRAINT phase2_final_dpr_chk
    CHECK (final_dpr_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.pdf$')
);
CREATE INDEX IF NOT EXISTS phase2_submissions_org_idx ON public.phase2_submissions (organization_id);

DROP TRIGGER IF EXISTS phase2_submissions_set_updated_at ON public.phase2_submissions;
CREATE TRIGGER phase2_submissions_set_updated_at BEFORE UPDATE ON public.phase2_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT ON public.phase2_submissions TO authenticated;
GRANT ALL ON public.phase2_submissions TO service_role;
ALTER TABLE public.phase2_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org owner can view own phase2 submissions" ON public.phase2_submissions;
CREATE POLICY "Org owner can view own phase2 submissions" ON public.phase2_submissions
  FOR SELECT TO authenticated
  USING (organization_id IN (SELECT id FROM public.organizations WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "Admins can view all phase2 submissions" ON public.phase2_submissions;
CREATE POLICY "Admins can view all phase2 submissions" ON public.phase2_submissions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- --------------------------------------------------- phase2_submission_versions
CREATE TABLE IF NOT EXISTS public.phase2_submission_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.phase2_submissions(id) ON DELETE CASCADE,
  version INT NOT NULL,
  snapshot JSONB NOT NULL,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS phase2_submission_versions_submission_idx
  ON public.phase2_submission_versions (submission_id);

GRANT SELECT ON public.phase2_submission_versions TO authenticated;
GRANT ALL ON public.phase2_submission_versions TO service_role;
ALTER TABLE public.phase2_submission_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org owner can view own phase2 history" ON public.phase2_submission_versions;
CREATE POLICY "Org owner can view own phase2 history" ON public.phase2_submission_versions
  FOR SELECT TO authenticated
  USING (submission_id IN (
    SELECT id FROM public.phase2_submissions WHERE organization_id IN (
      SELECT id FROM public.organizations WHERE user_id = auth.uid()
    )
  ));
DROP POLICY IF EXISTS "Admins can view all phase2 history" ON public.phase2_submission_versions;
CREATE POLICY "Admins can view all phase2 history" ON public.phase2_submission_versions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ------------------------------------------------- human-readable reference no
CREATE SEQUENCE IF NOT EXISTS public.phase2_reference_seq;

CREATE OR REPLACE FUNCTION public.next_phase2_reference(_ps TEXT)
RETURNS TEXT LANGUAGE SQL AS $$
  SELECT 'TCH2026-DPR-' || upper(_ps) || '-' || lpad(nextval('public.phase2_reference_seq')::text, 4, '0');
$$;
REVOKE EXECUTE ON FUNCTION public.next_phase2_reference(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_phase2_reference(TEXT) TO service_role;

-- ------------------------------------------------------------- storage buckets
-- CAD formats (DWG/STEP/STP) and some video containers (MOV/AVI) have no
-- single universally-sent browser MIME type — different OS/browser combos
-- report them inconsistently, often as generic 'application/octet-stream'.
-- Extension is the authoritative check in application code either way, so
-- 'application/octet-stream' is included as a deliberate fallback ONLY on the
-- buckets that need it (drawings, lab-demo) — not on the office-document
-- buckets, where a real mime check is meaningful and reliable.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('phase2-detailed-intro', 'phase2-detailed-intro', false, 20971520,
   ARRAY['application/pdf', 'application/msword',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('phase2-innovation-description', 'phase2-innovation-description', false, 20971520,
   ARRAY['application/pdf', 'application/msword',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('phase2-methodology', 'phase2-methodology', false, 20971520,
   ARRAY['application/pdf', 'application/vnd.ms-powerpoint',
         'application/vnd.openxmlformats-officedocument.presentationml.presentation',
         'image/jpeg', 'image/png']),
  ('phase2-simulations', 'phase2-simulations', false, 52428800,
   ARRAY['application/pdf', 'application/vnd.ms-excel',
         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
         'application/zip', 'application/x-zip-compressed']),
  ('phase2-drawings', 'phase2-drawings', false, 104857600,
   ARRAY['application/pdf', 'application/zip', 'application/x-zip-compressed',
         'application/octet-stream']),
  ('phase2-lab-demo', 'phase2-lab-demo', false, 524288000,
   ARRAY['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/avi',
         'application/octet-stream']),
  ('phase2-timeline', 'phase2-timeline', false, 10485760,
   ARRAY['application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
         'application/vnd.openxmlformats-officedocument.presentationml.presentation']),
  ('phase2-trl-support', 'phase2-trl-support', false, 10485760, ARRAY['application/pdf']),
  ('phase2-presentation', 'phase2-presentation', false, 52428800,
   ARRAY['application/pdf', 'application/vnd.ms-powerpoint',
         'application/vnd.openxmlformats-officedocument.presentationml.presentation']),
  ('phase2-final-dpr', 'phase2-final-dpr', false, 104857600, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
