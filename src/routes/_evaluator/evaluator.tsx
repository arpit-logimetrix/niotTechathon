import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/site-layout";
import { Reveal } from "@/components/reveal";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { FileText, ArrowRight, CheckCircle2, ShieldAlert, ClipboardCheck, Clock, Download } from "lucide-react";
import { EVALUATION_CRITERIA, EVALUATION_TOTAL_WEIGHT } from "@/lib/portal/evaluation-schema";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_evaluator/evaluator")({
  head: () => ({
    meta: [{ title: "Evaluator Portal — Technothon" }, { name: "robots", content: "noindex" }],
  }),
  component: EvaluatorPage,
});

type Assignment = {
  id: string;
  phase1_submission_id: string;
  evaluator_id: string;
  status: string;
  assigned_at: string;
  due_at: string;
  submission: {
    reference_no: string;
    version: number;
    organization: { org_name: string };
    problem_statement: string;
    concept_briefing_file_path: string;
    concept_briefing_file_name: string;
    feasibility_file_path: string;
    feasibility_file_name: string;
    scalability_file_path: string;
    scalability_file_name: string;
    created_at: string;
  };
  evaluation: {
    id: string;
    total_score: number;
    feedback_comments: string;
    is_draft: boolean;
    created_at: string;
  } | null;
};
type Submission = {
  id: string;
  reference_no: string;
  proposal_title: string;
  problem_statement: string;
  lead_applicant_name: string;
  concept_summary: string;
  innovation_writeup: string;
  concept_briefing_file_path: string;
  concept_briefing_file_name: string;
  schematic_files: Array<{ path: string; name: string }>;
  feasibility_file_path: string;
  feasibility_file_name: string;
  scalability_file_path: string;
  scalability_file_name: string;
  status: string;
};

type SubmissionLog = {
  id: string;
  submission_id: string;
  actor_email: string | null;
  action_type: string;
  message: string;
  created_at: string;
};

function EvaluatorPage() {
  const { user, isEvaluator } = Route.useRouteContext();
  const [loading, setLoading] = useState(isEvaluator);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Record<string, Submission>>({});
  const [logs, setLogs] = useState<SubmissionLog[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);


  async function loadAssignments() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;

    const res = await fetch("/api/evaluator/submissions", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    
    const data = (await res.json().catch(() => ({}))) as { submissions?: Submission[], error?: string };
    
    if (!res.ok || !data.submissions) {
      toast.error(data.error ?? "Could not load submissions.");
      setLoading(false);
      return;
    }

    const subs = data.submissions;
    const map: Record<string, Submission> = {};
    for (const s of subs) map[s.id] = s;
    setSubmissions(map);

    const subIds = (subs ?? []).map((s) => s.id);
    if (subIds.length > 0) {
      const [{ data: evals }, { data: logs }] = await Promise.all([
        supabase
          .from("phase1_evaluations")
          .select("id, submission_id, status, weighted_total")
          .in("submission_id", subIds),
        supabase
          .from("submission_logs")
          .select("*")
          .in("submission_id", subIds)
          .order("created_at", { ascending: false }),
      ]);
      setAssignments((evals ?? []) as Assignment[]);
      setLogs((logs ?? []) as SubmissionLog[]);
    } else {
      setAssignments([]);
      setLogs([]);
    }
    
    setLoading(false);
  }

  useEffect(() => {
    if (!isEvaluator) return;
    (async () => {
      await loadAssignments();
    })();
  }, [isEvaluator]);



  async function downloadFile(submissionId: string, path: string) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      toast.error("Session expired — sign in again.");
      return;
    }
    const res = await fetch(
      `/api/portal/phase1/file-url?submission_id=${submissionId}&path=${encodeURIComponent(path)}`,
      { headers: { Authorization: `Bearer ${session.access_token}` } },
    );
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      toast.error(data.error ?? "Could not open the file.");
      return;
    }
    window.open(data.url, "_blank", "noopener,noreferrer");
  }

  if (!isEvaluator) {
    return (
      <SiteLayout>
        <div className="home-deep text-on-dark">
          <section className="relative mx-auto max-w-xl px-4 py-24 text-center lg:px-8">
            <ShieldAlert className="mx-auto h-14 w-14 text-destructive" />
            <h1 className="mt-6 text-2xl font-bold">Evaluator access required</h1>
            <p className="mt-3 text-sm text-on-dark/70">
              You're signed in as <span className="font-semibold text-on-dark">{user.email}</span>,
              but this account doesn't have the evaluator role.
            </p>
          </section>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="home-deep text-on-dark">
        <section className="relative mx-auto max-w-4xl px-4 py-16 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                Evaluator Portal
              </div>
              <h1 className="mt-2 text-2xl font-bold">Your assigned submissions</h1>
              <p className="mt-1 text-sm text-on-dark/70">Signed in as {user.email}</p>
            </div>
          </div>

          {loading ? (
            <p className="mt-10 text-sm text-on-dark/60">Loading…</p>
          ) : Object.keys(submissions).length === 0 ? (
            <p className="mt-10 text-sm text-on-dark/60">No submissions available for review.</p>
          ) : (
            <div className="mt-8 space-y-4">
              {Object.values(submissions)
                .filter((sub) => sub.status !== "rejected")
                .sort((subA, subB) => {
                  const aStatus = assignments.find((as) => as.submission_id === subA.id)?.status;
                  const bStatus = assignments.find((as) => as.submission_id === subB.id)?.status;
                  const aEvaluated = aStatus === "submitted";
                  const bEvaluated = bStatus === "submitted";
                  if (aEvaluated === bEvaluated) return 0;
                  return aEvaluated ? 1 : -1;
                })
                .map((sub) => {
                const a = assignments.find((as) => as.submission_id === sub.id);
                return (
                  <Reveal key={sub.id} className="glass-card p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-widest text-accent">
                          {sub.reference_no}
                        </div>
                        <h3 className="mt-1 text-lg font-semibold">{sub.proposal_title}</h3>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-widest",
                          !a
                            ? "border-on-dark/20 bg-on-dark/5 text-on-dark/60"
                            : a.status === "submitted"
                              ? "border-accent/40 bg-accent/10 text-accent"
                              : "border-on-dark/20 bg-on-dark/5 text-on-dark/70",
                        )}
                      >
                        {!a ? (
                          <Clock className="h-3 w-3" />
                        ) : a.status === "submitted" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {!a
                          ? "Unassigned (Visible to all evaluators)"
                          : a.status === "submitted"
                            ? `Scored — ${a.weighted_total}/100`
                            : "Awaiting your score"}
                      </span>
                    </div>
                    <button
                      onClick={() => setOpenId(openId === sub.id ? null : sub.id)}
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                    >
                      <ClipboardCheck className="h-4 w-4" />
                      {openId === sub.id ? "Hide details" : !a ? "View details" : "View & score"}
                    </button>
                    
                    {openId === sub.id && (
                      <div className="mt-5 space-y-5 border-t border-on-dark/10 pt-5">
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-widest text-on-dark/55">
                            Lead applicant
                          </div>
                          <p className="mt-1 text-sm">{sub.lead_applicant_name}</p>
                        </div>
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-widest text-on-dark/55">
                            Concept summary
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-on-dark/80">
                            {sub.concept_summary}
                          </p>
                        </div>
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-widest text-on-dark/55">
                            Innovation / novelty write-up
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-on-dark/80">
                            {sub.innovation_writeup}
                          </p>
                        </div>
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-widest text-on-dark/55">
                            Attachments
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <FileChip
                              name={sub.concept_briefing_file_name}
                              onClick={() => downloadFile(sub.id, sub.concept_briefing_file_path)}
                            />
                            {sub.schematic_files.map((f) => (
                              <FileChip
                                key={f.path}
                                name={f.name}
                                onClick={() => downloadFile(sub.id, f.path)}
                              />
                            ))}
                            <FileChip
                              name={sub.feasibility_file_name}
                              onClick={() => downloadFile(sub.id, sub.feasibility_file_path)}
                            />
                            <FileChip
                              name={sub.scalability_file_name}
                              onClick={() => downloadFile(sub.id, sub.scalability_file_path)}
                            />
                          </div>
                        </div>

                        {a && (
                          <ScoreForm
                            submissionId={sub.id}
                            assignmentId={a.id}
                            status={sub.status}
                            onScored={loadAssignments}
                          />
                        )}

                        {logs.filter(l => l.submission_id === sub.id).length > 0 && (
                          <div className="mt-8 border-t border-on-dark/10 pt-5">
                            <h4 className="text-sm font-semibold uppercase tracking-widest text-on-dark/70">Communication Logs</h4>
                            <div className="mt-4 space-y-4">
                              {logs.filter(l => l.submission_id === sub.id).map(log => (
                                <div key={log.id} className="rounded-sm border border-on-dark/15 bg-on-dark/5 p-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-accent uppercase tracking-widest">
                                      {log.action_type.replace("_", " ")}
                                    </span>
                                    <span className="text-[10px] text-on-dark/50">
                                      {new Date(log.created_at).toLocaleString()}
                                    </span>
                                  </div>
                                  <p className="mt-2 text-sm text-on-dark/80 whitespace-pre-wrap">{log.message}</p>
                                  {log.actor_email && (
                                    <p className="mt-2 text-[10px] text-on-dark/50 text-right">
                                      By: {log.actor_email}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </Reveal>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </SiteLayout>
  );
}

function FileChip({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full border border-on-dark/20 bg-on-dark/5 px-3 py-1 text-xs font-medium text-on-dark/80 transition-colors hover:bg-on-dark/10"
    >
      <Download className="h-3 w-3" /> {name}
    </button>
  );
}

function ScoreForm({
  submissionId,
  assignmentId,
  onScored,
}: {
  submissionId: string;
  assignmentId: string;
  status: string;
  onScored: () => void | Promise<void>;
}) {
  const [scores, setScores] = useState<Record<string, string>>(
    Object.fromEntries(EVALUATION_CRITERIA.map((c) => [c.key, ""])),
  );
  const [comments, setComments] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaving(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Session expired — sign in again.");
        return;
      }
      const res = await fetch("/api/evaluator/score", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ submission_id: submissionId, ...scores, comments }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: Record<string, string>;
      };
      if (!res.ok) {
        toast.error(
          data.error ?? Object.values(data.fieldErrors ?? {})[0] ?? "Could not save your score.",
        );
        return;
      }
      toast.success("Score submitted.");
      await onScored();
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function requestModifications() {
    if (!comments.trim()) {
      toast.error("Please enter comments to explain the requested modifications.");
      return;
    }
    setSaving(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Session expired — sign in again.");
        return;
      }
      const res = await fetch("/api/evaluator/request-modification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ submission_id: submissionId, comments }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!res.ok) {
        toast.error(data.error ?? "Could not request modifications.");
        return;
      }
      toast.success("Modifications requested.");
      await onScored();
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setSaving(false);
    }
  }

  const total = EVALUATION_CRITERIA.reduce((n, c) => n + (Number(scores[c.key]) || 0), 0);

  return (
    <div className="rounded-sm border border-on-dark/15 bg-on-dark/5 p-4" key={assignmentId}>
      <div className="text-xs font-semibold uppercase tracking-widest text-accent">
        Score (SOP-weighted, out of {EVALUATION_TOTAL_WEIGHT})
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {EVALUATION_CRITERIA.map((c) => (
          <div key={c.key}>
            <label className="text-xs font-medium text-on-dark/70">
              {c.label} (max {c.maxWeight})
            </label>
            <Input
              type="number"
              min={0}
              max={c.maxWeight}
              value={scores[c.key]}
              onChange={(e) => setScores((s) => ({ ...s, [c.key]: e.target.value }))}
              className="mt-1"
            />
          </div>
        ))}
      </div>
      <div className="mt-3">
        <label className="text-xs font-medium text-on-dark/70">Comments (optional for scoring, required for modifications)</label>
        <Textarea
          rows={3}
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          className="mt-1"
        />
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-sm font-semibold text-on-dark">
          Running total: {total}/{EVALUATION_TOTAL_WEIGHT}
        </span>
        <div className="flex gap-2 flex-wrap justify-end">
          <Button
            onClick={requestModifications}
            disabled={saving}
            variant="outline"
            className="border-accent text-accent hover:bg-accent/10"
          >
            {saving ? "Saving…" : "Request modifications"}
          </Button>
          <Button
            onClick={submit}
            disabled={saving}
            className="bg-accent text-accent-foreground hover:bg-accent/90"
          >
            {saving ? "Saving…" : "Submit score"}
          </Button>
        </div>
      </div>
    </div>
  );
}
