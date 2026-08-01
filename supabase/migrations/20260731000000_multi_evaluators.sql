-- ============================================================================
-- Evaluator Visibility (Multiple Evaluators)
-- 
-- Modifies the phase1_submissions policy to allow evaluators to view
-- unassigned submissions OR submissions where they are explicitly assigned.
-- ============================================================================

DROP POLICY IF EXISTS "Evaluators view assigned phase1 submissions" ON public.phase1_submissions;

CREATE POLICY "Evaluators view assigned or unassigned phase1 submissions" ON public.phase1_submissions
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'evaluator') AND (
      NOT EXISTS (
        SELECT 1 FROM public.phase1_evaluations e
        WHERE e.submission_id = phase1_submissions.id
      )
      OR
      EXISTS (
        SELECT 1 FROM public.phase1_evaluations e
        WHERE e.submission_id = phase1_submissions.id AND e.evaluator_id = auth.uid()
      )
    )
  );
