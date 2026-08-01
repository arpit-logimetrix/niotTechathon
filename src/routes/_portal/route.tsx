import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

/**
 * Applicant-portal auth gate — same pattern as _authenticated/route.tsx, but
 * for organization accounts rather than the NIOT admin. Wraps /dashboard and
 * /apply/$ps; unauthenticated visitors are sent to /login.
 *
 * Also requires an `organizations` row for the signed-in user, not just any
 * session. Without this check, an evaluator or admin account (which has a
 * session but no organizations row) landing here — e.g. via /login's
 * "already signed in" redirect, which isn't role-aware — would fall through
 * to dashboard.tsx's unfiltered phase1_submissions query. RLS legitimately
 * lets an evaluator read the ONE submission they're assigned to (that's the
 * whole point of the evaluator portal), so that query doesn't leak anything
 * new, but the dashboard renders it mislabelled as "your proposals" with a
 * permanently-stuck "Loading your account…" header — confusing, wrong
 * context, not a data boundary problem. Verified live and fixed here.
 */
export const Route = createFileRoute("/_portal")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/login" });

    const { data: org } = await supabase
      .from("organizations")
      .select("id")
      .eq("user_id", data.user.id)
      .maybeSingle();
    if (!org) throw redirect({ to: "/login" });

    return { user: data.user };
  },
  component: () => <Outlet />,
});
