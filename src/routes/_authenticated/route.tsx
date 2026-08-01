import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/login" });

    // Explicit role check against user_roles (readable for one's own rows via
    // RLS). RLS on `registrations` is the actual enforcement — a non-admin
    // SELECT there returns ZERO ROWS, not an error, so the role must be
    // checked here; inferring it from a query error never fires.
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id)
      .eq("role", "admin")
      .limit(1);

    return { user: data.user, isAdmin: (roles?.length ?? 0) > 0 };
  },
  component: () => <Outlet />,
});
