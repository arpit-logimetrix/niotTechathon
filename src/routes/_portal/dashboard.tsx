import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { FileText, ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { PROBLEM_STATEMENT_OPTIONS } from "@/lib/portal/phase1-schema";
import { psTheme } from "@/lib/ps-theme";
import { BankDetailsCard } from "@/components/portal/bank-details-card";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_portal/dashboard")({
  head: () => ({
    meta: [{ title: "Dashboard — Technothon 2026" }, { name: "robots", content: "noindex" }],
  }),
  component: DashboardPage,
});

type Organization = { org_name: string; rep_name: string; email: string };
type Submission = {
  problem_statement: string;
  reference_no: string;
  version: number;
  status: string;
  is_shortlisted: boolean;
  is_stage1_awardee: boolean;
  modification_comments: string | null;
  created_at: string;
  updated_at: string;
};
type Phase2Submission = {
  problem_statement: string;
  reference_no: string;
  version: number;
  status: string;
  is_stage2_awardee: boolean;
};

const STATUS_LABEL: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  rejected: "Not selected",
  withdrawn: "Withdrawn",
};

/**
 * The furthest SOP stage this proposal has reached. The three flags are
 * cumulative (top 10 -> top 4 -> top 2), so the applicant only needs to see
 * the highest one they've cleared; `status` covers everything before that.
 */
function stageLabel(sub: Submission, dpr?: Phase2Submission) {
  if (dpr?.is_stage2_awardee) return "Stage-II awardee";
  if (sub.is_stage1_awardee) return "Stage-I awardee";
  if (sub.is_shortlisted) return "Shortlisted for PoC presentation";
  return STATUS_LABEL[sub.status] ?? sub.status;
}

function DashboardPage() {
  const [org, setOrg] = useState<Organization | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [phase2, setPhase2] = useState<Phase2Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      // RLS scopes every query to rows the caller may see, but for
      // phase1_submissions that ALSO includes any submission the caller is
      // an assigned evaluator for (a real, intentional grant — see
      // _portal/route.tsx). This page is applicant-only, so filter by this
      // organization's own id explicitly rather than relying on RLS alone to
      // draw that particular line — defense in depth, not the only guard.
      const { data: orgData, error: orgError } = await supabase
        .from("organizations")
        .select("id, org_name, rep_name, email")
        .single();
      if (cancelled) return;
      if (orgError || !orgData) {
        toast.error("Could not load your dashboard. Please refresh the page.");
        setLoading(false);
        return;
      }
      const orgId = (orgData as { id: string }).id;

      const [{ data: subData, error: subError }, { data: p2Data }] = await Promise.all([
        supabase
          .from("phase1_submissions")
          .select(
            "problem_statement, reference_no, version, status, is_shortlisted, is_stage1_awardee, modification_comments, created_at, updated_at",
          )
          .eq("organization_id", orgId),
        supabase
          .from("phase2_submissions")
          .select("problem_statement, reference_no, version, status, is_stage2_awardee")
          .eq("organization_id", orgId),
      ]);
      if (cancelled) return;
      if (subError) {
        toast.error("Could not load your dashboard. Please refresh the page.");
      }
      setOrg((orgData as Organization | null) ?? null);
      setSubmissions((subData as Submission[] | null) ?? []);
      setPhase2((p2Data as Phase2Submission[] | null) ?? []);
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow="Applicant dashboard"
        title={org ? org.org_name : "Your dashboard"}
        lead={org ? `Signed in as ${org.rep_name} (${org.email})` : "Loading your account…"}
      />
      <DeepSection>
        <section className="relative mx-auto max-w-5xl px-4 py-14 lg:px-8">
          <Reveal className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold sm:text-2xl">Your proposals</h2>
          </Reveal>

          {loading ? (
            <p className="mt-8 text-sm text-on-dark/60">Loading…</p>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {PROBLEM_STATEMENT_OPTIONS.map((ps, i) => {
                const sub = submissions.find((s) => s.problem_statement === ps.v);
                const p2 = phase2.find((p) => p.problem_statement === ps.v);
                const advanced = Boolean(sub && (sub.is_shortlisted || sub.is_stage1_awardee));
                const t = psTheme(ps.v);
                return (
                  <Reveal key={ps.v} delay={i * 90} className={cn("glass-card p-6", t.rule)}>
                    <div
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-sm",
                        t.badge,
                      )}
                    >
                      <FileText className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold">{ps.l}</h3>

                    {sub ? (
                      <>
                        <div
                          className={cn(
                            "mt-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-widest",
                            advanced
                              ? "border-accent/40 bg-accent/10 text-accent"
                              : sub.status === "modification_requested"
                                ? "border-amber-500/40 bg-amber-500/10 text-amber-500"
                                : sub.status === "rejected"
                                  ? "border-destructive/40 bg-destructive/10 text-destructive"
                                  : "border-on-dark/20 bg-on-dark/5 text-on-dark/70",
                          )}
                        >
                          {advanced ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : sub.status === "modification_requested" || sub.status === "rejected" ? (
                            <FileText className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {sub.status === "modification_requested"
                            ? "Modifications Requested"
                            : sub.status === "rejected"
                              ? "Application Rejected"
                              : stageLabel(sub, p2)}
                        </div>
                        <p className="mt-2 text-xs text-on-dark/55">
                          Ref {sub.reference_no} · Version {sub.version}
                        </p>
                        {(sub.status === "modification_requested" || sub.status === "rejected") && sub.modification_comments && (
                          <div className={cn("mt-3 rounded-sm border p-3", sub.status === "rejected" ? "border-destructive/30 bg-destructive/5" : "border-amber-500/30 bg-amber-500/5")}>
                            <p className={cn("text-xs font-semibold", sub.status === "rejected" ? "text-destructive" : "text-amber-500")}>
                              {sub.status === "rejected" ? "Rejection Reason & Improvements" : "Evaluator Feedback"}
                            </p>
                            <p className="mt-1 text-xs text-on-dark/70 whitespace-pre-wrap">
                              {sub.modification_comments}
                            </p>
                          </div>
                        )}
                        {sub.is_stage1_awardee && (
                          <div className="mt-3 rounded-sm border border-accent/30 bg-accent/5 p-3">
                            <p className="text-xs font-semibold text-accent">
                              {p2?.is_stage2_awardee
                                ? "Selected for the Stage-II award"
                                : "Selected as a Stage-I awardee"}
                            </p>
                            <p className="mt-1 text-xs text-on-dark/60">
                              {p2
                                ? `DPR ${p2.reference_no} · Version ${p2.version} · ${p2.status}`
                                : "Submit your Detailed Project Report (DPR) to release the Stage-I award."}
                            </p>
                            <Link
                              to="/apply2/$ps"
                              params={{ ps: ps.v }}
                              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                            >
                              {p2 ? "Update your DPR" : "Submit your DPR"}{" "}
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        )}
                        <Link
                          to="/apply/$ps"
                          params={{ ps: ps.v }}
                          className={cn(
                            "mt-4 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline",
                            t.text,
                          )}
                        >
                          {sub.status === "submitted" ? "View your submission" : "Update your submission"} <ArrowRight className="h-4 w-4" />
                        </Link>
                      </>
                    ) : (
                      <>
                        <p className="mt-2 text-sm text-on-dark/60">Not yet started.</p>
                        <Link
                          to="/apply/$ps"
                          params={{ ps: ps.v }}
                          className={cn(
                            "mt-4 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline",
                            t.text,
                          )}
                        >
                          Start your Phase I submission <ArrowRight className="h-4 w-4" />
                        </Link>
                      </>
                    )}
                  </Reveal>
                );
              })}
            </div>
          )}

          {/* Bank details — shown once the org is a Stage-I awardee for any PS. */}
          {!loading && submissions.some((s) => s.is_stage1_awardee) && (
            <Reveal>
              <BankDetailsCard />
            </Reveal>
          )}
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
