import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

/**
 * Evaluator portal auth gate — same pattern as _authenticated/route.tsx.
 * Explicit user_roles query (RLS returns zero rows for a non-evaluator, never
 * an error, so the role must be checked here rather than inferred).
 */
export const Route = createFileRoute("/_evaluator")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/login" });

    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id)
      .eq("role", "evaluator")
      .limit(1);

    return { user: data.user, isEvaluator: (roles?.length ?? 0) > 0 };
  },
  component: () => <Outlet />,
});
