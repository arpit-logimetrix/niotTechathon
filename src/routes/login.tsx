import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SiteLayout } from "@/components/site-layout";
import { Reveal } from "@/components/reveal";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

/**
 * Unified sign-in page — works for participants, evaluators, and admins.
 * After a successful login the user's role is detected automatically and
 * they are redirected to the correct dashboard:
 *
 *   • Participant (has an `organizations` row)  → /dashboard
 *   • Admin      (user_roles row with "admin")  → /admin-applications
 *   • Evaluator  (user_roles row with "evaluator") → /evaluator
 *
 * Precedence: admin > evaluator > participant.  If the account matches
 * none of the above it lands on /admin-applications where the "no role"
 * screen explains what's missing.
 */
export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — Technothon 2026" },
      {
        name: "description",
        content:
          "Welcome back to Technothon 2026. Sign in using your registered email address to continue as an Applicant, Evaluator, or Administrator.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .max(255, "Email is too long")
    .email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});
type LoginValues = z.infer<typeof loginSchema>;

const fieldClass =
  "border-on-dark/20 bg-on-dark/5 text-on-dark placeholder:text-on-dark/40 transition-all duration-200 focus-visible:border-secondary focus-visible:ring-2 focus-visible:ring-secondary/40 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/20";

/**
 * Determines where a signed-in user should be sent based on their role.
 * Admin > Evaluator > Participant (org row). If nothing matches, falls
 * through to /admin-applications which shows the "no role" explanation.
 */
async function resolveDestination(
  userId: string,
): Promise<"/admin-applications" | "/evaluator" | "/dashboard"> {
  // Check admin/evaluator roles
  const { data: roleRows } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .in("role", ["admin", "evaluator"]);
  const roles = (roleRows ?? []).map((r) => r.role);
  if (roles.includes("admin")) return "/admin-applications";
  if (roles.includes("evaluator")) return "/evaluator";

  // Check participant (organization account)
  const { data: org } = await supabase
    .from("organizations")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  if (org) return "/dashboard";

  // Fallback — admin panel will show "no role" message
  return "/admin-applications";
}

function LoginPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  // Already signed in? Redirect immediately.
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        navigate({ to: await resolveDestination(data.user.id), replace: true });
      }
    });
  }, [navigate]);

  async function onSubmit(values: LoginValues) {
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword(values);
    setLoading(false);
    if (error || !data.user) {
      toast.error(error?.message ?? "Sign-in failed.");
      return;
    }
    const dest = await resolveDestination(data.user.id);
    navigate({ to: dest });
  }

  return (
    <SiteLayout>
      <div className="home-deep text-on-dark">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="aurora-blob right-[6%] top-[10%] h-72 w-72 bg-secondary"
            style={{ opacity: 0.22 }}
          />
          <div
            className="aurora-blob left-[2%] bottom-[6%] h-64 w-64 bg-accent"
            style={{ animationDelay: "-9s", opacity: 0.16 }}
          />
        </div>

        <section className="relative mx-auto max-w-md px-4 py-24 lg:px-8">
          <Reveal className="glass-card p-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-accent text-accent-foreground">
              <LogIn className="h-5 w-5" />
            </div>
            <h1 className="mt-6 text-2xl font-bold tracking-tight">Sign in</h1>
            <p className="mt-2 text-sm text-on-dark/70">
              Sign in to your Technothon 2026 account — applicants, evaluators,
              and administrators all use this page.
            </p>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold uppercase tracking-widest text-on-dark/60">
                        Email
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          autoComplete="email"
                          {...field}
                          className={fieldClass}
                        />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold uppercase tracking-widest text-on-dark/60">
                        Password
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          autoComplete="current-password"
                          {...field}
                          className={fieldClass}
                        />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                <Button
                  disabled={loading}
                  type="submit"
                  className="h-auto w-full bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground hover:bg-accent/90"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Please wait…
                    </>
                  ) : (
                    "Sign in"
                  )}
                </Button>
              </form>
            </Form>
          </Reveal>
          <Reveal delay={120}>
            <p className="mt-4 text-center text-xs text-on-dark/50">
              New participant?{" "}
              <Link to="/register" className="font-semibold text-accent hover:underline">
                Create an account
              </Link>
            </p>
          </Reveal>
        </section>
      </div>
    </SiteLayout>
  );
}
