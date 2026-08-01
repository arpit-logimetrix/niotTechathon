-- ============================================================================
-- Category-specific registration identifiers + documents, and Stage-I winner
-- bank details. From the client's follow-up requirements (July 2026):
--
-- 1. Every organisation must supply a PAN (number + card). By category:
--      Industry / MSME      -> at least one of CIN or UDYAM
--      Start-up             -> DPIIT recognition number
--      Incubation centre    -> Certificate of Incorporation (document)
--      Faculty / Professor  -> official institutional email (enforced in app,
--                              not here — a personal-domain blocklist is an
--                              application concern, not a DB CHECK)
--    These are HARD requirements at registration (client's decision), but the
--    CHECK constraints below validate FORMAT ONLY and allow empty. PRESENCE by
--    category is enforced server-side in portal-api's register handler — same
--    split as Phase I files (DB checks the path shape, server checks presence),
--    and it avoids breaking the pre-existing org rows that predate this column.
--
-- 2. Stage-I winners submit bank details (+ a cancelled cheque / proof) before
--    prize disbursement. Gated to awardees in the endpoint, not here.
--
-- Safe to re-run: every statement is idempotent.
-- ============================================================================

-- ------------------------------------------------- organizations: identifiers
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS cin TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS udyam_no TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS dpiit_no TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pan_no TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pan_card_path TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pan_card_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS incorporation_cert_path TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS incorporation_cert_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS institution_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS official_email TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS faculty_designation TEXT NOT NULL DEFAULT '';

-- Format checks (empty always allowed; presence enforced in the app layer).
-- CIN: 21 chars — listing status + industry + state + year + ownership + reg no.
ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_cin_chk;
ALTER TABLE public.organizations ADD CONSTRAINT organizations_cin_chk
  CHECK (cin = '' OR cin ~ '^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$');

-- UDYAM: UDYAM-XX-00-0000000
ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_udyam_chk;
ALTER TABLE public.organizations ADD CONSTRAINT organizations_udyam_chk
  CHECK (udyam_no = '' OR udyam_no ~ '^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$');

-- DPIIT Startup India recognition number — format varies (legacy "DIPP…" and
-- newer forms), so a permissive alphanumeric check. Tighten if NIOT confirms a
-- single canonical format.
ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_dpiit_chk;
ALTER TABLE public.organizations ADD CONSTRAINT organizations_dpiit_chk
  CHECK (dpiit_no = '' OR dpiit_no ~ '^[A-Za-z0-9-]{5,30}$');

-- PAN: five letters + four digits + one letter.
ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_pan_chk;
ALTER TABLE public.organizations ADD CONSTRAINT organizations_pan_chk
  CHECK (pan_no = '' OR pan_no ~ '^[A-Z]{5}[0-9]{4}[A-Z]$');

-- Document paths: "<uuid>/<safe-name>.<ext>" in the registration-docs bucket.
ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_pan_card_chk;
ALTER TABLE public.organizations ADD CONSTRAINT organizations_pan_card_chk
  CHECK (pan_card_path = ''
         OR pan_card_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|jpg|jpeg|png)$');
ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_incorporation_chk;
ALTER TABLE public.organizations ADD CONSTRAINT organizations_incorporation_chk
  CHECK (incorporation_cert_path = ''
         OR incorporation_cert_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|jpg|jpeg|png)$');

-- --------------------------------------------------------------- bank_details
-- One row per organisation (winner). Collected from Stage-I awardees before
-- prize disbursement. The awardee gate lives in the endpoint (it checks the
-- org has an is_stage1_awardee Phase I submission), not in a DB CHECK.
CREATE TABLE IF NOT EXISTS public.bank_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,
  account_holder_name TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  ifsc_code TEXT NOT NULL,
  branch_name TEXT NOT NULL,
  proof_path TEXT NOT NULL,
  proof_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT bank_holder_len CHECK (char_length(btrim(account_holder_name)) BETWEEN 2 AND 120),
  CONSTRAINT bank_name_len CHECK (char_length(btrim(bank_name)) BETWEEN 2 AND 120),
  CONSTRAINT bank_branch_len CHECK (char_length(btrim(branch_name)) BETWEEN 2 AND 120),
  CONSTRAINT bank_account_chk CHECK (account_number ~ '^[0-9]{9,18}$'),
  CONSTRAINT bank_ifsc_chk CHECK (ifsc_code ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  CONSTRAINT bank_proof_chk
    CHECK (proof_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}\.(pdf|jpg|jpeg|png)$')
);

DROP TRIGGER IF EXISTS bank_details_set_updated_at ON public.bank_details;
CREATE TRIGGER bank_details_set_updated_at BEFORE UPDATE ON public.bank_details
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT ON public.bank_details TO authenticated;
GRANT ALL ON public.bank_details TO service_role;
ALTER TABLE public.bank_details ENABLE ROW LEVEL SECURITY;

-- Bank details are sensitive: the owning org may read its own row; admins may
-- read all. Writes go through the service role in the endpoint (which also
-- enforces the awardee gate), so no INSERT/UPDATE policy is granted here.
DROP POLICY IF EXISTS "Org owner can view own bank details" ON public.bank_details;
CREATE POLICY "Org owner can view own bank details" ON public.bank_details
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.organizations o
    WHERE o.id = bank_details.organization_id AND o.user_id = auth.uid()
  ));
DROP POLICY IF EXISTS "Admins can view all bank details" ON public.bank_details;
CREATE POLICY "Admins can view all bank details" ON public.bank_details
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ------------------------------------------------------------- storage buckets
-- Private. registration-docs holds PAN cards + incorporation certificates
-- (uploaded during registration, before the account exists — via the anonymous
-- signed-upload endpoint, same precedent as the retired proposals intake).
-- bank-proof holds cancelled cheques / bank proofs from Stage-I winners.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('registration-docs', 'registration-docs', false, 10485760,
   ARRAY['application/pdf', 'image/jpeg', 'image/png']),
  ('bank-proof', 'bank-proof', false, 10485760,
   ARRAY['application/pdf', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
