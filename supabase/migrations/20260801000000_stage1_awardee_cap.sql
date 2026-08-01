-- ============================================================================
-- Stage-I awardee cap: maximum 4 per problem statement.
--
-- Enforced at the DB layer as a belt-and-suspenders guard — the primary check
-- is in the application server (adminStageFlag in admin-api.ts). A trigger is
-- used rather than a partial unique index because the constraint is count-based
-- (≤ 4 rows with is_stage1_awardee=true per problem_statement), not uniqueness-
-- based.
--
-- Safe to re-run: CREATE OR REPLACE + DROP IF EXISTS make this idempotent.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.check_stage1_awardee_cap()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  current_count INT;
BEGIN
  -- Only enforce when setting is_stage1_awardee = true.
  IF NEW.is_stage1_awardee IS NOT TRUE THEN
    RETURN NEW;
  END IF;
  -- Skip if the flag was already true (UPDATE that doesn't change the flag).
  IF TG_OP = 'UPDATE' AND OLD.is_stage1_awardee IS TRUE THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO current_count
  FROM public.phase1_submissions
  WHERE problem_statement = NEW.problem_statement
    AND is_stage1_awardee = TRUE
    AND id <> NEW.id;   -- exclude the row being updated

  IF current_count >= 4 THEN
    RAISE EXCEPTION
      'Stage-I awardee cap exceeded: already 4 awardees for %',
      NEW.problem_statement
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS stage1_awardee_cap_trigger ON public.phase1_submissions;
CREATE TRIGGER stage1_awardee_cap_trigger
  BEFORE INSERT OR UPDATE OF is_stage1_awardee ON public.phase1_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.check_stage1_awardee_cap();
