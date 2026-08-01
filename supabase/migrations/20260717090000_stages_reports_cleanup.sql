-- ============================================================================
-- Stage model correction + legacy registration removal.
--
-- 1. The SOP has THREE distinct selection stages, but the schema only had one
--    flag (is_stage1_awardee) and overloaded status='shortlisted' to mean
--    "Stage-I awardee". Those are different things and the client's Reports
--    requirement asks for both separately ("Stage I shortlisted teams" AND
--    "Stage II awardees"):
--      Top 10  -> shortlisted for the PoC presentation   (is_shortlisted)
--      Top 4   -> Stage-I awardee, Rs 5 L, unlocks DPR   (is_stage1_awardee)
--      Top 2   -> Stage-II awardee, Rs 50 L              (is_stage2_awardee)
--    `status` goes back to being purely the workflow state.
--
-- 2. The anonymous `registrations` intake was superseded by the authenticated
--    applicant portal (organizations + phase1_submissions). Its table and
--    screens are dead code; the table is dropped here. Its `proposals` storage
--    bucket was already removed via the Storage API (see the note at the end).
--
-- Safe to re-run: every statement is idempotent.
-- ============================================================================

-- ------------------------------------------- phase1: shortlist vs Stage-I award
ALTER TABLE public.phase1_submissions
  ADD COLUMN IF NOT EXISTS is_shortlisted BOOLEAN NOT NULL DEFAULT false;

-- Backfill before tightening the status CHECK. Any row previously flagged as a
-- Stage-I awardee (or parked in the overloaded status='shortlisted') must have
-- cleared the top-10 shortlist to get there, so it is shortlisted too.
UPDATE public.phase1_submissions
  SET is_shortlisted = true
  WHERE is_stage1_awardee = true OR status = 'shortlisted';

UPDATE public.phase1_submissions
  SET status = 'under_review'
  WHERE status = 'shortlisted';

ALTER TABLE public.phase1_submissions DROP CONSTRAINT IF EXISTS phase1_status_chk;
ALTER TABLE public.phase1_submissions ADD CONSTRAINT phase1_status_chk
  CHECK (status IN ('submitted','under_review','rejected','withdrawn'));

-- ---------------------------------------------------- phase2: Stage-II awardee
ALTER TABLE public.phase2_submissions
  ADD COLUMN IF NOT EXISTS is_stage2_awardee BOOLEAN NOT NULL DEFAULT false;

-- ------------------------------------------------- drop the legacy intake path
-- `registrations` was the pre-portal, anonymous one-shot form. Nothing writes
-- to it since the portal landed; the applicant data model is now
-- organizations + phase1_submissions + phase2_submissions.
DROP TABLE IF EXISTS public.registrations CASCADE;

-- NOTE: the legacy `proposals` storage bucket is NOT dropped here. Supabase
-- guards storage.objects/storage.buckets with a protect_delete() trigger, so
-- deleting them in SQL fails with 42501 ("Direct deletion from storage tables
-- is not allowed. Use the Storage API instead.") and takes this whole
-- migration down with it. The bucket is removed via the Storage API instead —
-- don't add those DELETEs back.
