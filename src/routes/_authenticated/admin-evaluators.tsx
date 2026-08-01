import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SiteLayout } from "@/components/site-layout";
import { Reveal } from "@/components/reveal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ShieldAlert, UserPlus, Loader2, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin-evaluators")({
  head: () => ({
    meta: [{ title: "Evaluators — Admin" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminEvaluatorsPage,
});

const createEvaluatorSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(100),
    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .email("Enter a valid email address")
      .refine(
        (val) => val.toLowerCase().endsWith("@niot.res.in"),
        "Only NIOT email accounts (@niot.res.in) are permitted"
      ),
  });
type CreateEvaluatorValues = z.infer<typeof createEvaluatorSchema>;

type Evaluator = { id: string; email: string; created_at: string };

function AdminEvaluatorsPage() {
  const { user, isAdmin } = Route.useRouteContext();
  const [evaluators, setEvaluators] = useState<Evaluator[]>([]);
  const [loading, setLoading] = useState(isAdmin);
  const [creating, setCreating] = useState(false);

  const form = useForm<CreateEvaluatorValues>({
    resolver: zodResolver(createEvaluatorSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "" },
  });

  async function load() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;
    const res = await fetch("/api/admin/evaluators", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const data = (await res.json().catch(() => ({}))) as { evaluators?: Evaluator[] };
    setEvaluators(data.evaluators ?? []);
    setLoading(false);
  }

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);



  async function onSubmit(values: CreateEvaluatorValues) {
    setCreating(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Session expired — sign in again.");
        return;
      }
      const res = await fetch("/api/admin/evaluators", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: Record<string, string>;
      };
      if (!res.ok) {
        if (data.fieldErrors) {
          for (const [name, message] of Object.entries(data.fieldErrors)) {
            form.setError(name as FieldPath<CreateEvaluatorValues>, { type: "server", message });
          }
        }
        toast.error(data.error ?? "Could not create the evaluator account.");
        return;
      }
      toast.success("Evaluator invitation sent.");
      form.reset();
      await load();
    } finally {
      setCreating(false);
    }
  }

  async function removeEvaluator(id: string) {
    if (!window.confirm("Are you sure you want to remove this evaluator account?")) return;

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Session expired — sign in again.");
        return;
      }
      const res = await fetch("/api/admin/evaluators", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(data.error ?? "Could not remove the evaluator.");
        return;
      }
      toast.success("Evaluator account removed.");
      await load();
    } catch {
      toast.error("An error occurred while removing the evaluator.");
    }
  }

  if (!isAdmin) {
    return (
      <SiteLayout>
        <div className="home-deep text-on-dark">
          <section className="relative mx-auto max-w-xl px-4 py-24 text-center lg:px-8">
            <ShieldAlert className="mx-auto h-14 w-14 text-destructive" />
            <h1 className="mt-6 text-2xl font-bold">Admin access required</h1>
            <p className="mt-3 text-sm text-on-dark/70">Signed in as {user.email}.</p>
          </section>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <section className="relative isolate overflow-hidden bg-[image:var(--gradient-hero)] text-on-dark">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-10 sm:flex-row sm:items-end lg:px-8">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
              Admin
            </div>
            <h1 className="mt-2 text-3xl font-bold">Evaluators</h1>
            <nav className="mt-2 flex gap-4 text-sm text-on-dark/70">
              <Link to="/admin-applications" className="hover:text-on-dark hover:underline">
                Applications
              </Link>
              <Link to="/admin-evaluators" className="font-semibold text-accent">
                Evaluators
              </Link>
            </nav>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[1fr_1.4fr] lg:px-8">
        <Reveal className="rounded-sm border border-border bg-card p-6 shadow-[var(--shadow-subtle)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <UserPlus className="h-4 w-4" /> Create an evaluator account
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            An invitation email will be sent automatically to allow them to set their password.
          </p>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="mt-4 space-y-3" noValidate>
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-widest text-muted-foreground">
                      Name
                    </FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-widest text-muted-foreground">
                      Email
                    </FormLabel>
                    <FormControl>
                      <Input type="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button disabled={creating} type="submit" className="w-full">
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Creating…
                  </>
                ) : (
                  "Create evaluator"
                )}
              </Button>
            </form>
          </Form>
        </Reveal>

        <Reveal className="overflow-hidden rounded-sm border border-border bg-card shadow-[var(--shadow-subtle)]">
          <div className="border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Existing evaluators
          </div>
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading…</div>
          ) : evaluators.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No evaluators yet.</div>
          ) : (
            <ul className="divide-y divide-border">
              {evaluators.map((ev) => (
                <li key={ev.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="font-medium text-foreground">{ev.email}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted-foreground">
                      {new Date(ev.created_at).toLocaleDateString("en-IN")}
                    </span>
                    <button
                      onClick={() => removeEvaluator(ev.id)}
                      className="text-muted-foreground transition-colors hover:text-destructive"
                      title="Remove evaluator"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </section>
    </SiteLayout>
  );
}
