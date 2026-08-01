-- ============================================================================
-- Applicant portal — organizations, Phase I (PoC) submissions, and versioned
-- resubmission history.
--
-- This is the DB foundation for the client-approved pivot from "one anonymous
-- form" (public.registrations — left untouched, legacy) to an authenticated
-- applicant portal: an organization creates ONE account (email + password via
-- Supabase Auth) and can submit Phase I proposals for either or both problem
-- statements through that same login, then track status and later access
-- Phase II once flagged as a Stage-I awardee.
--
-- Conventions carried over from the registrations-hardening migration:
--   - CHECK constraints enforce every business rule at the DB layer, not just
--     in application code (an endpoint can be bypassed; a constraint can't).
--   - Tables are locked down to service_role for writes; the app validates
--     with the shared Zod schema server-side and inserts with the service
--     key. Authenticated users get SELECT only (their own rows via RLS), so
--     the dashboard can read status directly with the RLS-scoped client.
--   - No legacy rows exist yet in any table here, so constraints are added
--     directly — no NOT VALID / backfill dance needed (unlike registrations).
--
-- Safe to re-run: every statement is idempotent.
-- ============================================================================

-- Extend the role enum now (adding a value doesn't touch existing rows or
-- policies) so the evaluator phase doesn't need a later ALTER TYPE.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'evaluator';

-- Shared trigger: keep `updated_at` current on every UPDATE.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------- organizations
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  org_name TEXT NOT NULL,
  org_type TEXT NOT NULL,
  rep_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL,
  gst_no TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  website TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT organizations_org_name_len CHECK (char_length(btrim(org_name)) BETWEEN 2 AND 200),
  -- EXACTLY the four SOP §1 groups — same values as registrations.category.
  CONSTRAINT organizations_org_type_chk
    CHECK (org_type IN ('industry_msme','startup','incubation_centre','faculty_professor')),
  CONSTRAINT organizations_rep_name_chk
    CHECK (rep_name ~ '^[A-Za-z][A-Za-z.''-]*( [A-Za-z.''-]+)*$'
           AND char_length(rep_name) BETWEEN 2 AND 100),
  CONSTRAINT organizations_designation_len
    CHECK (char_length(btrim(designation)) BETWEEN 2 AND 100),
  CONSTRAINT organizations_mobile_chk CHECK (mobile ~ '^\+91[6-9][0-9]{9}$'),
  CONSTRAINT organizations_email_chk
    CHECK (email = lower(email) AND char_length(email) <= 254
           AND email ~ '^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$'),
  -- GST is optional; when present it must be a well-formed 15-char GSTIN.
  CONSTRAINT organizations_gst_chk
    CHECK (gst_no = '' OR gst_no ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
  CONSTRAINT organizations_address_len CHECK (char_length(btrim(address)) BETWEEN 5 AND 500),
  CONSTRAINT organizations_city_len CHECK (char_length(btrim(city)) BETWEEN 2 AND 100),
  CONSTRAINT organizations_state_len CHECK (char_length(btrim(state)) BETWEEN 2 AND 100),
  CONSTRAINT organizations_website_chk
    CHECK (website = '' OR website ~ '^https?://[^\s]+\.[^\s]+$')
);
CREATE UNIQUE INDEX IF NOT EXISTS organizations_unique_email ON public.organizations (email);

DROP TRIGGER IF EXISTS organizations_set_updated_at ON public.organizations;
CREATE TRIGGER organizations_set_updated_at BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT ON public.organizations TO authenticated;
GRANT ALL ON public.organizations TO service_role;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org owner can view own profile" ON public.organizations;
CREATE POLICY "Org owner can view own profile" ON public.organizations
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can view all organizations" ON public.organizations;
CREATE POLICY "Admins can view all organizations" ON public.organizations
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------- phase1_submissions
CREATE TABLE IF NOT EXISTS public.phase1_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  problem_statement TEXT NOT NULL,
  reference_no TEXT NOT NULL UNIQUE,
  version INT NOT NULL DEFAULT 1,

  proposal_title TEXT NOT NULL,
  lead_applicant_name TEXT NOT NULL,
  co_applicants JSONB NOT NULL DEFAULT '[]'::jsonb,

  concept_summary TEXT NOT NULL,
  innovation_writeup TEXT NOT NULL,

  concept_briefing_file_path TEXT NOT NULL,
  concept_briefing_file_name TEXT NOT NULL,
  schematic_files JSONB NOT NULL DEFAULT '[]'::jsonb,
  feasibility_file_path TEXT NOT NULL,
  feasibility_file_name TEXT NOT NULL,
  scalability_file_path TEXT NOT NULL,
  scalability_file_name TEXT NOT NULL,

  declarations JSONB NOT NULL DEFAULT '{}'::jsonb,
  consent_given BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'submitted',
  is_stage1_awardee BOOLEAN NOT NULL DEFAULT false,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT phase1_unique_org_ps UNIQUE (organization_id, problem_statement),
  CONSTRAINT phase1_problem_statement_chk CHECK (problem_statement IN ('ps1','ps2')),
  CONSTRAINT phase1_status_chk
    CHECK (status IN ('submitted','under_review','shortlisted','rejected','withdrawn')),

  CONSTRAINT phase1_proposal_title_len CHECK (char_length(btrim(proposal_title)) BETWEEN 5 AND 200),
  CONSTRAINT phase1_lead_applicant_chk
    CHECK (lead_applicant_name ~ '^[A-Za-z][A-Za-z.''-]*( [A-Za-z.''-]+)*$'
           AND char_length(lead_applicant_name) BETWEEN 2 AND 100),
  -- Up to 10 co-applicants, "if any" per the client — zero is allowed.
  CONSTRAINT phase1_co_applicants_chk
    CHECK (jsonb_typeof(co_applicants) = 'array' AND jsonb_array_length(co_applicants) <= 10),

  -- Concept Summary: max 1,000 words — distinct field from the Innovation /
  -- Novelty write-up below (the client's spec has both).
  CONSTRAINT phase1_concept_summary_len
    CHECK (array_length(regexp_split_to_array(btrim(concept_summary), '\s+'), 1) BETWEEN 1 AND 1000),
  -- Innovation/Novelty: 500-2000 words, entered as text — no file for this
  -- section, per the client's explicit clarification.
  CONSTRAINT phase1_innovation_writeup_len
    CHECK (array_length(regexp_split_to_array(btrim(innovation_writeup), '\s+'), 1)
           BETWEEN 500 AND 2000),

  -- Each single-file section: "<uuid>/<name>.<ext>" in its own bucket.
  CONSTRAINT phase1_concept_briefing_chk
    CHECK (concept_briefing_file_path
           ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|doc|docx|ppt|pptx)$'),
  CONSTRAINT phase1_feasibility_chk
    CHECK (feasibility_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|doc|docx)$'),
  CONSTRAINT phase1_scalability_chk
    CHECK (scalability_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|doc|docx)$'),
  -- Schematic allows MULTIPLE files (drawings + an animation is a normal
  -- case) — at least one; per-file format/size enforced by the app + the
  -- bucket's own mime/size config (see the bucket inserts below).
  CONSTRAINT phase1_schematic_chk
    CHECK (jsonb_typeof(schematic_files) = 'array'
           AND jsonb_array_length(schematic_files) BETWEEN 1 AND 10),

  CONSTRAINT phase1_declarations_chk
    CHECK ((declarations->>'eligible')::boolean IS TRUE
       AND (declarations->>'read_sop')::boolean IS TRUE
       AND (declarations->>'award_terms')::boolean IS TRUE
       AND (declarations->>'ipr_terms')::boolean IS TRUE),
  CONSTRAINT phase1_consent_chk CHECK (consent_given IS TRUE)
);
CREATE INDEX IF NOT EXISTS phase1_submissions_org_idx ON public.phase1_submissions (organization_id);

DROP TRIGGER IF EXISTS phase1_submissions_set_updated_at ON public.phase1_submissions;
CREATE TRIGGER phase1_submissions_set_updated_at BEFORE UPDATE ON public.phase1_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT ON public.phase1_submissions TO authenticated;
GRANT ALL ON public.phase1_submissions TO service_role;
ALTER TABLE public.phase1_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org owner can view own phase1 submissions" ON public.phase1_submissions;
CREATE POLICY "Org owner can view own phase1 submissions" ON public.phase1_submissions
  FOR SELECT TO authenticated
  USING (organization_id IN (SELECT id FROM public.organizations WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "Admins can view all phase1 submissions" ON public.phase1_submissions;
CREATE POLICY "Admins can view all phase1 submissions" ON public.phase1_submissions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- --------------------------------------------------- phase1_submission_versions
-- Full-row JSONB snapshot of a phase1_submissions row, taken immediately
-- before each resubmission overwrites it — "version tracking for
-- resubmissions," per the client. One generic archive table rather than
-- duplicating every column a second time.
CREATE TABLE IF NOT EXISTS public.phase1_submission_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.phase1_submissions(id) ON DELETE CASCADE,
  version INT NOT NULL,
  snapshot JSONB NOT NULL,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS phase1_submission_versions_submission_idx
  ON public.phase1_submission_versions (submission_id);

GRANT SELECT ON public.phase1_submission_versions TO authenticated;
GRANT ALL ON public.phase1_submission_versions TO service_role;
ALTER TABLE public.phase1_submission_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org owner can view own submission history" ON public.phase1_submission_versions;
CREATE POLICY "Org owner can view own submission history" ON public.phase1_submission_versions
  FOR SELECT TO authenticated
  USING (submission_id IN (
    SELECT id FROM public.phase1_submissions WHERE organization_id IN (
      SELECT id FROM public.organizations WHERE user_id = auth.uid()
    )
  ));
DROP POLICY IF EXISTS "Admins can view all submission history" ON public.phase1_submission_versions;
CREATE POLICY "Admins can view all submission history" ON public.phase1_submission_versions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ------------------------------------------------- human-readable reference no
-- "TCH2026-PS1-0001" style — generated atomically via a sequence so
-- concurrent submissions can never collide (a naive select-max-then-increment
-- in application code can race under concurrent requests).
CREATE SEQUENCE IF NOT EXISTS public.phase1_reference_seq;

CREATE OR REPLACE FUNCTION public.next_phase1_reference(_ps TEXT)
RETURNS TEXT LANGUAGE SQL AS $$
  SELECT 'TCH2026-' || upper(_ps) || '-' || lpad(nextval('public.phase1_reference_seq')::text, 4, '0');
$$;
REVOKE EXECUTE ON FUNCTION public.next_phase1_reference(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_phase1_reference(TEXT) TO service_role;

-- ------------------------------------------------------------- storage buckets
-- Private buckets, one per Phase I upload section, each with its own
-- mime/size ceiling configured on the bucket itself (same defence-in-depth
-- pattern as the existing `proposals` bucket): these limits hold even if a
-- caller lies about content-type or size when requesting a signed upload URL.
--
-- `phase1-schematic` mixes images (20 MB cap) and video (100 MB cap) per the
-- client's spec; Supabase buckets only take ONE size ceiling, so it's set to
-- the 100 MB video limit here and the tighter 20 MB image limit is enforced
-- in application code (client + server) — documented, not silently dropped.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('phase1-concept-briefing', 'phase1-concept-briefing', false, 10485760,
   ARRAY['application/pdf', 'application/msword',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
         'application/vnd.ms-powerpoint',
         'application/vnd.openxmlformats-officedocument.presentationml.presentation']),
  ('phase1-schematic', 'phase1-schematic', false, 104857600,
   ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'video/mp4']),
  ('phase1-feasibility', 'phase1-feasibility', false, 15728640,
   ARRAY['application/pdf', 'application/msword',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('phase1-scalability', 'phase1-scalability', false, 10485760,
   ARRAY['application/pdf', 'application/msword',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
