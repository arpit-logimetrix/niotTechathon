-- ============================================================================
-- Modification Requests
--
-- Adds support for evaluators to request modifications on submissions.
-- ============================================================================

ALTER TABLE public.phase1_submissions 
  ADD COLUMN IF NOT EXISTS modification_comments TEXT;

-- Replace the status constraint to allow 'modification_requested'
ALTER TABLE public.phase1_submissions DROP CONSTRAINT IF EXISTS phase1_status_chk;
ALTER TABLE public.phase1_submissions ADD CONSTRAINT phase1_status_chk
  CHECK (status IN ('submitted','under_review','rejected','withdrawn','modification_requested'));
