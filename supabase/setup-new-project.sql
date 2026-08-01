-- ============================================================================
-- Technothon Challenge 2026 — one-shot schema setup for a FRESH Supabase
-- project (consolidates supabase/migrations/* in order). Paste this into the
-- SQL editor of project dswpilekipwmylymvwbq and run it once.
--
-- Afterwards, grant the first admin (the /admin page shows your user id):
--   insert into public.user_roles (user_id, role) values ('<user-id>', 'admin');
-- ============================================================================

-- Roles system
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Registrations
CREATE TABLE public.registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_name TEXT NOT NULL,
  institution TEXT NOT NULL,
  category TEXT NOT NULL,
  leader_name TEXT NOT NULL,
  leader_email TEXT NOT NULL,
  leader_phone TEXT NOT NULL,
  members JSONB NOT NULL DEFAULT '[]'::jsonb,
  problem_statement TEXT NOT NULL DEFAULT '',
  abstract_title TEXT NOT NULL,
  abstract_text TEXT NOT NULL,
  declarations JSONB NOT NULL DEFAULT '{}'::jsonb,
  consent_given BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT INSERT ON public.registrations TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.registrations TO authenticated;
GRANT ALL ON public.registrations TO service_role;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit registration" ON public.registrations
  FOR INSERT TO anon, authenticated WITH CHECK (consent_given = true);

CREATE POLICY "Admins can view all registrations" ON public.registrations
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update registrations" ON public.registrations
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete registrations" ON public.registrations
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Function execution hygiene (migrations 2 + 3)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- ============================================================================
-- IMPORTANT: this file alone leaves `registrations` with NO value constraints
-- and a public INSERT grant. Now also run:
--   supabase/migrations/20260716090000_registration_validation.sql
-- which adds the CHECK constraints, the per-problem-statement unique indexes,
-- and revokes the anon INSERT (the app writes via /api/register instead).
-- ============================================================================
