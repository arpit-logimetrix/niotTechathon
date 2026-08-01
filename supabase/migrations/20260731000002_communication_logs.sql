-- ============================================================================
-- Communication Logs Table
--
-- Tracks rejection reasons, modification requests, and other actions.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.submission_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.phase1_submissions(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  action_type TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS submission_logs_submission_idx ON public.submission_logs(submission_id);

GRANT SELECT, INSERT ON public.submission_logs TO authenticated;
GRANT ALL ON public.submission_logs TO service_role;
ALTER TABLE public.submission_logs ENABLE ROW LEVEL SECURITY;

-- Admins can view all logs
DROP POLICY IF EXISTS "Admins view all logs" ON public.submission_logs;
CREATE POLICY "Admins view all logs" ON public.submission_logs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Evaluators can view logs for submissions they have access to
DROP POLICY IF EXISTS "Evaluators view logs for assigned submissions" ON public.submission_logs;
CREATE POLICY "Evaluators view logs for assigned submissions" ON public.submission_logs
  FOR SELECT TO authenticated 
  USING (
    public.has_role(auth.uid(), 'evaluator') AND
    EXISTS (
      SELECT 1 FROM public.phase1_submissions s 
      WHERE s.id = submission_logs.submission_id
      AND (
        -- Evaluator can see it if it's assigned to them OR has 0 assignments
        EXISTS (
          SELECT 1 FROM public.phase1_evaluations e 
          WHERE e.submission_id = s.id AND e.evaluator_id = auth.uid()
        )
        OR NOT EXISTS (
          SELECT 1 FROM public.phase1_evaluations e 
          WHERE e.submission_id = s.id
        )
      )
    )
  );

-- Applicants (orgs) can view logs for their own submissions
DROP POLICY IF EXISTS "Orgs view logs for own submissions" ON public.submission_logs;
CREATE POLICY "Orgs view logs for own submissions" ON public.submission_logs
  FOR SELECT TO authenticated 
  USING (
    EXISTS (
      SELECT 1 FROM public.phase1_submissions s
      JOIN public.organizations o ON s.organization_id = o.id
      WHERE s.id = submission_logs.submission_id AND o.user_id = auth.uid()
    )
  );
