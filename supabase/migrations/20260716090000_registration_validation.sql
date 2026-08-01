-- ============================================================================
-- Registration hardening — server-side (DB) validation for public.registrations
--
-- Why: the table had NO constraints beyond `consent_given = true`, and the
-- browser inserted straight into it with the anon key. A single curl could
-- store digits in names, an invalid email, an unknown category ("student…",
-- who are NOT eligible per the SOP), a 1-character abstract and all four SOP
-- declarations set to false — verified, it returned 201.
--
-- The app now posts to /api/register (which re-runs the shared Zod schema), but
-- the DB must enforce its own invariants: an endpoint can be bypassed, a future
-- caller can regress, and only a UNIQUE INDEX is race-safe for dedupe.
--
-- Safe to re-run: every statement is idempotent.
-- ============================================================================

-- ------------------------------------------------------- proposal attachment
-- SOP §5 evaluates "Schematic representation (line diagrams/ drawings/
-- animation)", which can't live in a textarea — the Stage-I proposal carries a
-- PDF. The file itself lives in the private `proposals` storage bucket (10 MB
-- cap + PDF-only mime allow-list configured on the bucket); we store the path.
ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS proposal_file_path TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS proposal_file_name TEXT NOT NULL DEFAULT '';

-- ---------------------------------------------------------------- normalise
-- Backfill so existing rows match the shape the app now stores.
UPDATE public.registrations
   SET leader_email = lower(btrim(leader_email))
 WHERE leader_email <> lower(btrim(leader_email));

-- Phones to E.164: strip formatting, drop any 91/0 trunk prefix, re-prefix +91.
UPDATE public.registrations
   SET leader_phone = '+91' || right(regexp_replace(leader_phone, '\D', '', 'g'), 10)
 WHERE leader_phone !~ '^\+91[6-9][0-9]{9}$'
   AND length(regexp_replace(leader_phone, '\D', '', 'g')) >= 10;

-- NOTE ON `NOT VALID` (below): the CHECK constraints are added NOT VALID, which
-- enforces them on every INSERT/UPDATE from now on but skips the one-time scan
-- of pre-existing rows. That is deliberate — legacy/test rows (e.g. a seed row
-- with a 99-word abstract) would otherwise abort the whole migration. Once the
-- table holds only real submissions, promote them with:
--   ALTER TABLE public.registrations VALIDATE CONSTRAINT registrations_abstract_text_len;
-- (repeat per constraint; it will error listing any row that still doesn't fit).

-- ------------------------------------------------------------- value checks
ALTER TABLE public.registrations
  DROP CONSTRAINT IF EXISTS registrations_team_name_len,
  DROP CONSTRAINT IF EXISTS registrations_institution_len,
  DROP CONSTRAINT IF EXISTS registrations_leader_name_chk,
  DROP CONSTRAINT IF EXISTS registrations_leader_email_chk,
  DROP CONSTRAINT IF EXISTS registrations_leader_phone_chk,
  DROP CONSTRAINT IF EXISTS registrations_category_chk,
  DROP CONSTRAINT IF EXISTS registrations_problem_statement_chk,
  DROP CONSTRAINT IF EXISTS registrations_abstract_title_len,
  DROP CONSTRAINT IF EXISTS registrations_abstract_text_len,
  DROP CONSTRAINT IF EXISTS registrations_proposal_file_chk,
  DROP CONSTRAINT IF EXISTS registrations_members_chk,
  DROP CONSTRAINT IF EXISTS registrations_declarations_chk,
  DROP CONSTRAINT IF EXISTS registrations_status_chk,
  DROP CONSTRAINT IF EXISTS registrations_consent_chk;

ALTER TABLE public.registrations
  -- Lengths (TEXT is otherwise unbounded — a 10 MB abstract was accepted).
  ADD CONSTRAINT registrations_team_name_len
    CHECK (char_length(btrim(team_name)) BETWEEN 2 AND 100) NOT VALID,
  ADD CONSTRAINT registrations_institution_len
    CHECK (char_length(btrim(institution)) BETWEEN 2 AND 200) NOT VALID,
  ADD CONSTRAINT registrations_abstract_title_len
    CHECK (char_length(btrim(abstract_title)) BETWEEN 5 AND 200) NOT VALID,
  -- Innovation/novelty write-up: minimum 500 words per SOP §5 (the SOP states a
  -- minimum and no maximum, so the ceiling is only an anti-abuse guard).
  -- Counted the way the app counts: whitespace-separated tokens.
  ADD CONSTRAINT registrations_abstract_text_len
    CHECK (array_length(regexp_split_to_array(btrim(abstract_text), '\s+'), 1) BETWEEN 500 AND 2000)
    NOT VALID,

  -- Names: letters, spaces, apostrophes, hyphens, periods. No digits.
  ADD CONSTRAINT registrations_leader_name_chk
    CHECK (leader_name ~ '^[A-Za-z][A-Za-z.''-]*( [A-Za-z.''-]+)*$'
           AND char_length(leader_name) BETWEEN 2 AND 100) NOT VALID,

  -- Email: stored lower-case and structurally valid.
  ADD CONSTRAINT registrations_leader_email_chk
    CHECK (leader_email = lower(leader_email)
           AND char_length(leader_email) <= 254
           AND leader_email ~ '^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$') NOT VALID,

  -- Phone: stored E.164 for India (+91 then 10 digits starting 6-9).
  ADD CONSTRAINT registrations_leader_phone_chk
    CHECK (leader_phone ~ '^\+91[6-9][0-9]{9}$') NOT VALID,

  -- Whitelists — previously any string was accepted. These are EXACTLY the four
  -- eligible groups of SOP §1; students are not among them and never may be.
  ADD CONSTRAINT registrations_category_chk
    CHECK (category IN ('industry_msme','startup','incubation_centre',
                        'faculty_professor')) NOT VALID,

  -- Proposal PDF: "<uuid>/<name>.pdf" in the private `proposals` bucket.
  ADD CONSTRAINT registrations_proposal_file_chk
    CHECK (proposal_file_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.pdf$'
           AND char_length(proposal_file_name) BETWEEN 1 AND 140) NOT VALID,
  ADD CONSTRAINT registrations_problem_statement_chk
    CHECK (problem_statement IN ('ps1','ps2')) NOT VALID,
  ADD CONSTRAINT registrations_status_chk
    CHECK (status IN ('submitted','under_review','shortlisted','rejected','withdrawn')) NOT VALID,

  -- Team size: 1–4 members besides the leader (5 total).
  ADD CONSTRAINT registrations_members_chk
    CHECK (jsonb_typeof(members) = 'array'
           AND jsonb_array_length(members) BETWEEN 1 AND 4) NOT VALID,

  -- All four SOP declarations must be genuinely accepted.
  ADD CONSTRAINT registrations_declarations_chk
    CHECK ((declarations->>'eligible')::boolean IS TRUE
       AND (declarations->>'read_sop')::boolean IS TRUE
       AND (declarations->>'award_terms')::boolean IS TRUE
       AND (declarations->>'ipr_terms')::boolean IS TRUE) NOT VALID,

  ADD CONSTRAINT registrations_consent_chk CHECK (consent_given IS TRUE) NOT VALID;

-- ------------------------------------------------------------------ dedupe
-- Scoped to (identifier, problem_statement) — NOT globally unique — because the
-- SOP explicitly allows one participant to enter BOTH problem statements via
-- separate submissions. A global unique email would break that rule.
CREATE UNIQUE INDEX IF NOT EXISTS registrations_unique_email_per_ps
  ON public.registrations (leader_email, problem_statement);
CREATE UNIQUE INDEX IF NOT EXISTS registrations_unique_phone_per_ps
  ON public.registrations (leader_phone, problem_statement);

-- --------------------------------------------------------------- lock down
-- The browser no longer writes to this table; /api/register inserts with the
-- service key. Removing the anon/authenticated INSERT grant closes the
-- "curl straight past the form" hole for good.
DROP POLICY IF EXISTS "Anyone can submit registration" ON public.registrations;
REVOKE INSERT ON public.registrations FROM anon, authenticated;
