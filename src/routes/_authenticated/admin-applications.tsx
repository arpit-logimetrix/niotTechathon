import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteLayout } from "@/components/site-layout";
import { Reveal } from "@/components/reveal";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Eye,
  Search,
  Download,
  Trophy,
  ShieldAlert,
  ListChecks,
  Bell,
  Trash2,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { psTheme, psShortLabel } from "@/lib/ps-theme";
import { CountUp } from "@/components/count-up";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin-applications")({
  head: () => ({
    meta: [{ title: "Applications — Admin" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminApplicationsPage,
});

type Org = {
  id: string;
  org_name: string;
  email: string;
  org_type: string;
  rep_name?: string;
  designation?: string;
  mobile?: string;
  city?: string;
  state?: string;
  created_at?: string;
  cin: string;
  udyam_no: string;
  dpiit_no: string;
  pan_no: string;
  pan_card_path: string;
  pan_card_name: string;
  incorporation_cert_path: string;
  incorporation_cert_name: string;
};
type BankDetails = {
  organization_id: string;
  account_holder_name: string;
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  branch_name: string;
  proof_path: string;
  proof_name: string;
};
type Submission = {
  id: string;
  organization_id: string;
  reference_no: string;
  proposal_title: string;
  problem_statement: string;
  lead_applicant_name: string;
  co_applicants: Array<{
    name: string;
    designation: string;
    organization: string;
    email: string;
    mobile: string;
  }>;
  concept_summary: string;
  innovation_writeup: string;
  concept_briefing_file_path: string;
  concept_briefing_file_name: string;
  schematic_files: Array<{ path: string; name: string }>;
  feasibility_file_path: string;
  feasibility_file_name: string;
  scalability_file_path: string;
  scalability_file_name: string;
  declarations: Record<string, boolean>;
  consent_given: boolean;
  status: string;
  is_shortlisted: boolean;
  is_stage1_awardee: boolean;
  version: number;
  created_at: string;
  updated_at: string;
};
type Evaluation = {
  id: string;
  submission_id: string;
  evaluator_id: string;
  status: string;
  weighted_total: number | null;
};
type Evaluator = { id: string; email: string };
type Phase2 = {
  id: string;
  organization_id: string;
  problem_statement: string;
  reference_no: string;
  version: number;
  status: string;
  is_stage2_awardee: boolean;
};
type SubmissionLog = {
  id: string;
  submission_id: string;
  actor_email: string | null;
  action_type: string;
  message: string;
  created_at: string;
};

function AdminApplicationsPage() {
  const { user, isAdmin } = Route.useRouteContext();
  const [loading, setLoading] = useState(isAdmin);
  const [orgs, setOrgs] = useState<Record<string, Org>>({});
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [evaluators, setEvaluators] = useState<Evaluator[]>([]);
  const [shortlistPrompt, setShortlistPrompt] = useState<{
    submissionId: string;
    value: boolean;
    label: string;
  } | null>(null);
  const [venueMessage, setVenueMessage] = useState("");
  const [phase2, setPhase2] = useState<Phase2[]>([]);
  const [bank, setBank] = useState<Record<string, BankDetails>>({});
  const [logs, setLogs] = useState<SubmissionLog[]>([]);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"latest" | "score">("latest");

  const [selected, setSelected] = useState<Submission | null>(null);
  const [assignTarget, setAssignTarget] = useState("");

  async function loadAll() {
    // organizations' new identifier columns and the bank_details table postdate
    // the generated types.ts (regenerated after the 20260728100000 migration is
    // applied), so those two queries go through an untyped view until then.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above
    const db = supabase as any;
    const [
      { data: orgData },
      { data: subData },
      { data: evalData },
      { data: p2Data },
      { data: bankData },
      { data: logsData },
    ] = await Promise.all([
      db
        .from("organizations")
        .select(
          "id, org_name, email, org_type, rep_name, designation, mobile, city, state, created_at, cin, udyam_no, dpiit_no, pan_no, pan_card_path, pan_card_name, incorporation_cert_path, incorporation_cert_name",
        ),
      supabase.from("phase1_submissions").select("*"),
      supabase
        .from("phase1_evaluations")
        .select("id, submission_id, evaluator_id, status, weighted_total"),
      supabase
        .from("phase2_submissions")
        .select(
          "id, organization_id, problem_statement, reference_no, version, status, is_stage2_awardee",
        ),
      db
        .from("bank_details")
        .select(
          "organization_id, account_holder_name, bank_name, account_number, ifsc_code, branch_name, proof_path, proof_name",
        ),
      supabase.from("submission_logs").select("*").order("created_at", { ascending: false }),
    ]);
    const orgMap: Record<string, Org> = {};
    for (const o of (orgData ?? []) as Org[]) orgMap[o.id] = o;
    setOrgs(orgMap);
    const bankMap: Record<string, BankDetails> = {};
    for (const b of (bankData ?? []) as BankDetails[]) bankMap[b.organization_id] = b;
    setBank(bankMap);
    setSubmissions((subData as Submission[] | null) ?? []);
    setEvaluations((evalData as Evaluation[] | null) ?? []);
    setPhase2((p2Data as Phase2[] | null) ?? []);
    setLogs((logsData as SubmissionLog[] | null) ?? []);
    setLoading(false);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      const res = await fetch("/api/admin/evaluators", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = (await res.json().catch(() => ({}))) as { evaluators?: Evaluator[] };
      setEvaluators(data.evaluators ?? []);
    }
  }

  useEffect(() => {
    if (!isAdmin) return;
    loadAll();
  }, [isAdmin]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return submissions
      .map((s) => {
        const scores = evaluations
          .filter((e) => e.submission_id === s.id && e.weighted_total != null)
          .map((e) => e.weighted_total as number);
        const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
        // A DPR belongs to the same org AND the same problem statement — an org
        // entering both PSs has a separate Phase I and Phase II row for each.
        const dpr = phase2.find(
          (p) =>
            p.organization_id === s.organization_id && p.problem_statement === s.problem_statement,
        );
        return { sub: s, org: orgs[s.organization_id], avg, dpr };
      })
      .filter(
        ({ sub, org }) =>
          (!q ||
            [sub.reference_no, sub.proposal_title, org?.org_name, org?.email]
              .join(" ")
              .toLowerCase()
              .includes(q)) &&
          sub.status !== "rejected",
      )
      .sort((a, b) => {
        if (sortBy === "score") {
          return (b.avg ?? -1) - (a.avg ?? -1);
        }
        return new Date(b.sub.created_at).getTime() - new Date(a.sub.created_at).getTime();
      });
  }, [submissions, orgs, evaluations, phase2, query, sortBy]);

  /** The five figures the client's Reports requirement asks for. */
  const reports = useMemo(
    () => ({
      organizations: Object.keys(orgs).length,
      ps1: submissions.filter((s) => s.problem_statement === "ps1").length,
      ps2: submissions.filter((s) => s.problem_statement === "ps2").length,
      scored: evaluations.filter((e) => e.status === "submitted").length,
      pendingScores: evaluations.filter((e) => e.status !== "submitted").length,
      shortlisted: submissions.filter((s) => s.is_shortlisted).length,
      stage1: submissions.filter((s) => s.is_stage1_awardee).length,
      dprSubmitted: phase2.length,
      stage2: phase2.filter((p) => p.is_stage2_awardee).length,
    }),
    [orgs, submissions, evaluations, phase2],
  );

  async function withSession<T>(fn: (token: string) => Promise<T>): Promise<T | null> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      toast.error("Session expired — sign in again.");
      return null;
    }
    return fn(session.access_token);
  }

  /**
   * The SOP's three selection stages. Kept as separate flags rather than one
   * status because they're genuinely independent states a team moves through
   * (top 10 -> top 4 -> top 2), and the client's Reports requirement asks for
   * the shortlist and the Stage-II awardees as distinct figures.
   */
  async function setStageFlag(
    submissionId: string,
    flag: "is_shortlisted" | "is_stage1_awardee" | "is_stage2_awardee",
    value: boolean,
    label: string,
    message?: string,
  ) {
    const ok = await withSession(async (token) => {
      const res = await fetch("/api/admin/stage-flag", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ submission_id: submissionId, flag, value, message }),
      });
      return res.ok;
    });
    if (!ok) {
      toast.error("Could not update the submission.");
      return;
    }
    toast.success(value ? `Marked as ${label}.` : `${label} flag removed.`);
    await loadAll();
    if (flag !== "is_stage2_awardee") {
      setSelected((s) => (s && s.id === submissionId ? { ...s, [flag]: value } : s));
    }
  }

  async function sendDprReminder(sub: Submission) {
    await withSession(async (token) => {
      const res = await fetch("/api/admin/dpr-reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ submission_id: sub.id }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; sent?: boolean };
      if (!res.ok) {
        toast.error(data.error ?? "Could not send the reminder.");
        return;
      }
      // sent:false means SMTP isn't configured yet — the action succeeded but no
      // mail left the building. Say so rather than claiming it was delivered.
      toast.success(
        data.sent
          ? "DPR reminder sent."
          : "Reminder queued — SMTP is not configured yet, so no email was delivered.",
      );
    });
  }

  /** Opens a signed download for a registration document or bank proof. */
  async function downloadOrgFile(bucket: "registration-docs" | "bank-proof", path: string) {
    await withSession(async (token) => {
      const res = await fetch(
        `/api/admin/org-file-url?bucket=${bucket}&path=${encodeURIComponent(path)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        toast.error(data.error ?? "Could not open the file.");
        return;
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
    });
  }

  async function assignEvaluator(sub: Submission, evaluatorId: string) {
    if (!evaluatorId) return;
    const ok = await withSession(async (token) => {
      const res = await fetch("/api/admin/assign-evaluator", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ submission_id: sub.id, evaluator_id: evaluatorId }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(data.error ?? "Could not assign the evaluator.");
        return false;
      }
      return true;
    });
    if (ok) {
      toast.success("Evaluator assigned.");
      await loadAll();
      setAssignTarget("");
    }
  }

  async function removeEvaluatorAssignment(sub: Submission, evaluatorId: string) {
    if (!window.confirm("Are you sure you want to remove this evaluator assignment?")) return;
    const ok = await withSession(async (token) => {
      const res = await fetch("/api/admin/assign-evaluator", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ submission_id: sub.id, evaluator_id: evaluatorId }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(data.error ?? "Could not remove the assignment.");
        return false;
      }
      return true;
    });
    if (ok) {
      toast.success("Assignment removed.");
      await loadAll();
    }
  }

  /**
   * Built client-side, not via a server endpoint: RLS already grants admins
   * SELECT on phase1_submissions/organizations (see admin-api.ts), so `rows`
   * here is the same data an equivalent server export would read — no new
   * privilege is exposed. Same formula-injection guard as the legacy
   * registrations.csv export in server/api.ts.
   */
  function exportCsv() {
    const escape = (v: unknown) => {
      let s = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const header = [
      "Reference",
      "Version",
      "Organisation",
      "Organisation Email",
      "Organisation Type",
      "PAN",
      "CIN",
      "UDYAM",
      "DPIIT",
      "Problem Statement",
      "Proposal Title",
      "Lead Applicant",
      "Co-Applicants",
      "Status",
      "Shortlisted (Top 10)",
      "Stage-I Awardee",
      "DPR Reference",
      "DPR Status",
      "Stage-II Awardee",
      "Avg Score",
      "Declarations Accepted",
      "Bank Details On File",
      "Submitted At",
      "Updated At",
    ];
    const lines = rows.map(({ sub, org, avg, dpr }) =>
      [
        sub.reference_no,
        sub.version,
        org?.org_name ?? "",
        org?.email ?? "",
        org?.org_type ?? "",
        org?.pan_no ?? "",
        org?.cin ?? "",
        org?.udyam_no ?? "",
        org?.dpiit_no ?? "",
        sub.problem_statement,
        sub.proposal_title,
        sub.co_applicants.map((c) => `${c.name} <${c.email}>`).join("; "),
        sub.status,
        sub.is_shortlisted ? "Yes" : "No",
        sub.is_stage1_awardee ? "Yes" : "No",
        dpr?.reference_no ?? "",
        dpr?.status ?? "Not submitted",
        dpr?.is_stage2_awardee ? "Yes" : "No",
        avg != null ? avg.toFixed(1) : "",
        Object.values(sub.declarations ?? {}).every(Boolean) && sub.consent_given ? "Yes" : "No",
        bank[sub.organization_id] ? "Yes" : "No",
        sub.created_at,
        sub.updated_at,
      ]
        .map(escape)
        .join(","),
    );
    const csv = [header.map(escape).join(","), ...lines].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `technothon-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV export downloaded.");
  }

  function exportPdf() {
    const escape = (s: unknown) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

    const formatOrgTypeBadge = (type?: string) => {
      if (!type) return "";
      const t = String(type).toLowerCase();
      if (t.includes("startup")) {
        return `<span class="badge badge-startup">STARTUP (DPIIT RECOGNIZED)</span>`;
      }
      if (t.includes("faculty") || t.includes("academic") || t.includes("professor")) {
        return `<span class="badge badge-academic">FACULTY / ACADEMIC INSTITUTE</span>`;
      }
      if (t.includes("msme") || t.includes("industry")) {
        return `<span class="badge badge-msme">INDUSTRY / MSME</span>`;
      }
      const label = t
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
      return `<span class="badge badge-msme">${escape(label.toUpperCase())}</span>`;
    };

    const formatOrgTypeSimple = (type?: string) => {
      if (!type) return "Faculty / Academic Institute";
      const t = String(type).toLowerCase();
      if (t.includes("startup")) return "Startup (DPIIT Recognized)";
      if (t.includes("msme") || t.includes("industry")) return "Industry / MSME";
      return "Faculty / Academic Institute";
    };

    const formatDate = (dateStr?: string) => {
      if (!dateStr) return "—";
      try {
        const d = new Date(dateStr);
        const day = String(d.getDate()).padStart(2, "0");
        const month = d.toLocaleString("en-US", { month: "short" });
        const year = d.getFullYear();
        let hours = d.getHours();
        const minutes = String(d.getMinutes()).padStart(2, "0");
        const ampm = hours >= 12 ? "pm" : "am";
        hours = hours % 12;
        hours = hours ? hours : 12;
        const hoursStr = String(hours).padStart(2, "0");
        return `${day} ${month} ${year}, ${hoursStr}:${minutes} ${ampm}`;
      } catch {
        return dateStr;
      }
    };

    const orgList = Object.values(orgs);
    let startups = 0;
    let academic = 0;
    let msme = 0;
    for (const o of orgList) {
      const t = (o.org_type || "").toLowerCase();
      if (t.includes("startup")) startups++;
      else if (t.includes("faculty") || t.includes("academic") || t.includes("professor"))
        academic++;
      else msme++;
    }

    const ps1Subs = submissions.filter((s) => s.problem_statement === "ps1");
    const ps2Subs = submissions.filter((s) => s.problem_statement === "ps2");

    const submittingOrgIds = new Set(submissions.map((s) => s.organization_id));
    const activeCount = submittingOrgIds.size;
    const pendingCount = orgList.length - activeCount;
    const activePercent = orgList.length > 0 ? Math.round((activeCount / orgList.length) * 100) : 0;

    const orgSubmissions: Record<string, Submission[]> = {};
    for (const s of submissions) {
      if (!orgSubmissions[s.organization_id]) orgSubmissions[s.organization_id] = [];
      orgSubmissions[s.organization_id].push(s);
    }

    const now = new Date();
    const generatedStr = `${String(now.getDate()).padStart(2, "0")} ${now.toLocaleString("en-US", { month: "long" })} ${now.getFullYear()} at ${formatDate(now.toISOString()).split(", ")[1]} IST`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Technothon 2026 — Registration &amp; Submissions Dossier</title>
  <style>
    @page {
      size: A4;
      margin: 10mm 12mm 10mm 12mm;
    }
    *, *::before, *::after {
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8pt;
      line-height: 1.35;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .page {
      width: 100%;
      position: relative;
      padding-bottom: 16px;
    }
    .page-break {
      page-break-before: always;
      break-before: page;
    }

    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 6px;
    }
    .header-table td {
      vertical-align: middle;
      padding: 0;
    }
    .header-logo {
      height: 42px;
      max-width: 50px;
      object-fit: contain;
    }
    .header-center {
      text-align: center;
      padding: 0 8px;
    }
    .gov-title {
      font-size: 6.8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.2px;
      color: #475569;
      margin: 0 0 1px 0;
    }
    .inst-title {
      font-size: 12.5pt;
      font-weight: 800;
      color: #003b73;
      letter-spacing: 0.3px;
      margin: 0 0 1px 0;
    }
    .event-title {
      font-size: 8pt;
      font-weight: 700;
      color: #0284c7;
      margin: 0;
    }

    .dossier-banner {
      background: #f0f7fd;
      border: 1px solid #bce0fd;
      border-radius: 4px;
      padding: 5px 8px;
      margin-bottom: 7px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .banner-left h2 {
      font-size: 9pt;
      font-weight: 800;
      color: #004080;
      letter-spacing: 0.4px;
      margin: 0 0 1px 0;
    }
    .banner-left p {
      font-size: 6.8pt;
      color: #4b6b94;
      margin: 0;
    }
    .banner-right {
      text-align: right;
      font-size: 6.8pt;
      color: #64748b;
    }
    .status-badge-verified {
      color: #004080;
      font-weight: 700;
      margin-top: 1px;
    }
    .dot-green {
      display: inline-block;
      width: 5px;
      height: 5px;
      background: #16a34a;
      border-radius: 50%;
      margin-right: 3px;
      vertical-align: middle;
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin-bottom: 8px;
    }
    .metric-card {
      background: #ffffff;
      border: 1px solid #d0e3f5;
      border-radius: 4px;
      padding: 5px 4px;
      text-align: center;
    }
    .metric-val {
      font-size: 15pt;
      font-weight: 800;
      color: #0284c7;
      line-height: 1;
      margin-bottom: 2px;
    }
    .metric-label {
      font-size: 6.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      color: #1e293b;
    }
    .metric-sub {
      font-size: 5.8pt;
      color: #64748b;
      margin-top: 1px;
      white-space: nowrap;
    }

    .section-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 7px 0 4px 0;
    }
    .section-title {
      font-size: 8pt;
      font-weight: 800;
      color: #0f172a;
      display: flex;
      align-items: center;
    }
    .accent-bar {
      display: inline-block;
      width: 3.5px;
      height: 11px;
      background: #003b73;
      border-radius: 2px;
      margin-right: 5px;
    }
    .section-meta {
      font-size: 6.8pt;
      color: #64748b;
      font-weight: 600;
    }

    table.data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 6.7pt;
      margin-bottom: 6px;
      line-height: 1.25;
    }
    table.data-table th {
      background: #0b2545;
      color: #ffffff;
      text-align: left;
      padding: 4px 5px;
      font-size: 6.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      border: 1px solid #0b2545;
    }
    table.data-table td {
      padding: 3.5px 5px;
      border: 1px solid #e2e8f0;
      vertical-align: middle;
      color: #334155;
    }
    table.data-table tr:nth-child(even) td {
      background: #fafbfc;
    }

    .badge {
      display: inline-block;
      padding: 1px 3.5px;
      border-radius: 2.5px;
      font-size: 5.8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.2px;
      white-space: nowrap;
    }
    .badge-academic {
      background: #ede9fe;
      color: #6d28d9;
      border: 1px solid #ddd6fe;
    }
    .badge-startup {
      background: #e0f2fe;
      color: #0284c7;
      border: 1px solid #bae6fd;
    }
    .badge-msme {
      background: #f1f5f9;
      color: #334155;
      border: 1px solid #cbd5e1;
    }
    .badge-submitted {
      background: #dcfce7;
      color: #16a34a;
      border: 1px solid #bbf7d0;
      font-weight: 800;
    }
    .badge-pending {
      background: #fef3c7;
      color: #d97706;
      border: 1px solid #fde68a;
      font-weight: 800;
    }
    .badge-ps1 {
      background: #e0f2fe;
      color: #0284c7;
      border: 1px solid #bae6fd;
      font-weight: 800;
      font-size: 5.8pt;
    }
    .badge-ps2 {
      background: #ede9fe;
      color: #6d28d9;
      border: 1px solid #ddd6fe;
      font-weight: 800;
      font-size: 5.8pt;
    }

    .reg-date {
      font-size: 5.8pt;
      color: #94a3b8;
      margin-top: 1px;
      line-height: 1.15;
    }

    .page2-header-table {
      margin-bottom: 3px !important;
    }
    .page2-header-logo {
      height: 32px !important;
      max-width: 42px !important;
    }
    .page2-section-bar {
      margin: 4px 0 2px 0 !important;
    }
    table.page2-table {
      font-size: 5.6pt !important;
      line-height: 1.12 !important;
      margin-bottom: 3px !important;
    }
    table.page2-table th {
      padding: 2.5px 3.5px !important;
      font-size: 5.4pt !important;
    }
    table.page2-table td {
      padding: 1.8px 3.5px !important;
    }
    table.page2-table .sub-item-line {
      margin-bottom: 1px !important;
      line-height: 1.1 !important;
    }
    table.page2-table .badge {
      padding: 0.5px 3px !important;
      font-size: 5.2pt !important;
    }
    table.page2-table .badge-submitted {
      font-size: 6.5pt !important;
      padding: 1px 5px !important;
    }
    table.page2-table .sub-ref {
      font-size: 5.6pt !important;
    }
    table.page2-table .sub-title-text {
      font-size: 5.6pt !important;
    }

    .page-footer {
      border-top: 1px solid #cbd5e1;
      padding-top: 4px;
      margin-top: 6px;
      display: flex;
      justify-content: space-between;
      font-size: 6.2pt;
      color: #64748b;
    }
  </style>
</head>
<body>

  <!-- ==================== PAGE 1 ==================== -->
  <div class="page">
    <table class="header-table">
      <tr>
        <td style="width: 60px; text-align: left;">
          <img src="/images/niot/niot-logo.png" class="header-logo" alt="NIOT Logo" />
        </td>
        <td class="header-center">
          <div class="gov-title">GOVERNMENT OF INDIA · MINISTRY OF EARTH SCIENCES</div>
          <div class="inst-title">NATIONAL INSTITUTE OF OCEAN TECHNOLOGY</div>
          <div class="event-title">Technothon Challenge 2026 — Deep Ocean Mission</div>
        </td>
        <td style="width: 60px; text-align: right;">
          <img src="/logo.png" class="header-logo" alt="Technothon Logo" />
        </td>
      </tr>
    </table>

    <div class="dossier-banner">
      <div class="banner-left">
        <h2>TECHNOTHON 2026 — REGISTRATION &amp; SUBMISSIONS DOSSIER</h2>
        <p>Official Status Report: Registered Organizations &amp; Phase I Problem Statements</p>
      </div>
      <div class="banner-right">
        <div>Generated: ${escape(generatedStr)}</div>
        <div class="status-badge-verified"><span class="dot-green"></span>Status: Live Portal Data (Verified)</div>
      </div>
    </div>

    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-val">${orgList.length}</div>
        <div class="metric-label">REGISTERED ORGS</div>
        <div class="metric-sub">${startups} Startups · ${academic} Academic · ${msme} MSME</div>
      </div>
      <div class="metric-card">
        <div class="metric-val">${submissions.length}</div>
        <div class="metric-label">TOTAL SUBMISSIONS</div>
        <div class="metric-sub">Phase I Problem Proposals</div>
      </div>
      <div class="metric-card">
        <div class="metric-val">${ps1Subs.length} / ${ps2Subs.length}</div>
        <div class="metric-label">PS-1 VS PS-2</div>
        <div class="metric-sub">${ps1Subs.length} Riser · ${ps2Subs.length} Riserless</div>
      </div>
      <div class="metric-card">
        <div class="metric-val">${activeCount} / ${orgList.length}</div>
        <div class="metric-label">ACTIVE SUBMITTING ORGS</div>
        <div class="metric-sub">${activeCount} Submitted (${activePercent}%) · ${pendingCount} Pending</div>
      </div>
    </div>

    <div class="section-bar">
      <div class="section-title">
        <span class="accent-bar"></span>
        1. Registered Organizations Details
      </div>
      <div class="section-meta">${orgList.length} Total Organizations Registered</div>
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th style="width: 26px; text-align: center;">#</th>
          <th style="width: 27%;">ORGANIZATION NAME &amp; TYPE</th>
          <th style="width: 20%;">REPRESENTATIVE &amp; DESIGNATION</th>
          <th style="width: 23%;">CONTACT DETAILS</th>
          <th style="width: 15%;">LOCATION</th>
          <th style="width: 15%; text-align: center;">STATUS</th>
        </tr>
      </thead>
      <tbody>
        ${orgList
          .map((org, index) => {
            const orgSubs = orgSubmissions[org.id] || [];
            const subCount = orgSubs.length;
            const regDateFormatted = formatDate(org.created_at);
            const regDateParts = regDateFormatted.split(", ");

            return `<tr>
              <td style="text-align: center; font-weight: 700;">${index + 1}</td>
              <td>
                <div style="font-weight: 700; color: #0f172a; line-height: 1.25;">${escape(org.org_name)}</div>
                <div style="margin-top: 3px;">${formatOrgTypeBadge(org.org_type)}</div>
              </td>
              <td>
                <div style="font-weight: 700; color: #1e293b;">${escape(org.rep_name || "—")}</div>
                <div style="color: #64748b; font-size: 6.5pt; margin-top: 1px;">${escape(org.designation || "—")}</div>
              </td>
              <td>
                <div style="color: #0284c7; word-break: break-all;">${escape(org.email || "—")}</div>
                <div style="color: #475569; font-size: 6.5pt; margin-top: 1px;">${escape(org.mobile || "—")}</div>
              </td>
              <td>
                <div style="font-weight: 600; color: #1e293b;">${escape(org.city || "—")}</div>
                <div style="color: #64748b; font-size: 6.5pt;">${escape(org.state || "—")}</div>
              </td>
              <td style="text-align: center;">
                ${
                  subCount > 0
                    ? `<span class="badge badge-submitted">${subCount} SUBMITTED</span>`
                    : `<span class="badge badge-pending">PENDING</span>`
                }
                <div class="reg-date">Reg: ${escape(regDateParts[0])},<br/>${escape(regDateParts[1] || "")}</div>
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>

    <div class="page-footer">
      <div>National Institute of Ocean Technology (NIOT), Chennai · Deep Ocean Mission</div>
      <div>Page 1 of 2</div>
      <div>Confidential · Official Use Only</div>
    </div>
  </div>

  <div class="page-break"></div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page">
    <table class="header-table page2-header-table">
      <tr>
        <td style="width: 60px; text-align: left;">
          <img src="/images/niot/niot-logo.png" class="header-logo page2-header-logo" alt="NIOT Logo" />
        </td>
        <td class="header-center">
          <div class="gov-title">GOVERNMENT OF INDIA · MINISTRY OF EARTH SCIENCES</div>
          <div class="inst-title" style="font-size: 11.5pt; margin: 0;">NATIONAL INSTITUTE OF OCEAN TECHNOLOGY</div>
          <div class="event-title" style="font-size: 7.5pt;">Technothon 2026 — Problem Statement Submissions Dossier</div>
        </td>
        <td style="width: 60px; text-align: right;">
          <img src="/logo.png" class="header-logo page2-header-logo" alt="Technothon Logo" />
        </td>
      </tr>
    </table>

    <div class="section-bar page2-section-bar">
      <div class="section-title">
        <span class="accent-bar"></span>
        2. Organizations That Have Submitted Problem Statements
      </div>
      <div class="section-meta">${activeCount} Submitting Organizations (${submissions.length} Total Proposals)</div>
    </div>

    <table class="data-table page2-table">
      <thead>
        <tr>
          <th style="width: 24px; text-align: center;">#</th>
          <th style="width: 26%;">SUBMITTING ORGANIZATION</th>
          <th style="width: 20%;">LEAD REPRESENTATIVE</th>
          <th style="width: 10%; text-align: center;">TOTAL PROPOSALS</th>
          <th style="width: 44%;">SUBMITTED PROBLEM STATEMENT PROPOSALS</th>
        </tr>
      </thead>
      <tbody>
        ${orgList
          .filter((o) => (orgSubmissions[o.id] || []).length > 0)
          .map((org, idx) => {
            const orgSubs = orgSubmissions[org.id] || [];
            return `<tr>
              <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
              <td>
                <div style="font-weight: 700; color: #0f172a;">${escape(org.org_name)}</div>
                <div style="color: #64748b; font-size: 5.8pt;">${escape(org.city || "")}${org.city && org.state ? ", " : ""}${escape(org.state || "")}</div>
                <div style="margin-top: 1px;">${formatOrgTypeBadge(org.org_type)}</div>
              </td>
              <td>
                <div style="font-weight: 700; color: #1e293b;">${escape(org.rep_name || "—")}</div>
                <div style="color: #0284c7; font-size: 5.8pt;">${escape(org.email || "—")}</div>
              </td>
              <td style="text-align: center; vertical-align: middle;">
                <span class="badge badge-submitted">${orgSubs.length}</span>
              </td>
              <td>
                ${orgSubs
                  .map((s) => {
                    const isPs1 = s.problem_statement === "ps1";
                    return `<div class="sub-item-line">
                      <span class="badge ${isPs1 ? "badge-ps1" : "badge-ps2"}">${isPs1 ? "PS1" : "PS2"}</span>
                      <span class="sub-ref">${escape(s.reference_no)}</span>
                      <span class="sub-title-text">${escape(s.proposal_title)}</span>
                    </div>`;
                  })
                  .join("")}
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>

    <div class="section-bar page2-section-bar">
      <div class="section-title">
        <span class="accent-bar"></span>
        3A. Problem Statement 1 (PS-1) Submissions — Vertical Riser Transport
      </div>
      <div class="section-meta">${ps1Subs.length} Proposals Submitted</div>
    </div>

    <table class="data-table page2-table">
      <thead>
        <tr>
          <th style="width: 24px; text-align: center;">#</th>
          <th style="width: 17%;">REFERENCE NO</th>
          <th style="width: 45%;">PROPOSAL TITLE</th>
          <th style="width: 22%;">SUBMITTING ORGANIZATION</th>
          <th style="width: 16%;">LEAD APPLICANT</th>
        </tr>
      </thead>
      <tbody>
        ${ps1Subs
          .map((sub, idx) => {
            const org = orgs[sub.organization_id];
            return `<tr>
              <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
              <td>
                <div style="font-weight: 700; color: #0f172a;">${escape(sub.reference_no)}</div>
                <div style="margin-top: 1px;"><span class="badge badge-ps1">PS-1</span></div>
              </td>
              <td>
                <div style="font-weight: 700; color: #0f172a; line-height: 1.2;">${escape(sub.proposal_title)}</div>
                <div style="font-size: 5.6pt; color: #16a34a; font-weight: 700; margin-top: 1px;">
                  Submitted: ${formatDate(sub.created_at)} · Status: ${escape((sub.status || "SUBMITTED").toUpperCase())}
                </div>
              </td>
              <td>
                <div style="font-weight: 700; color: #0f172a;">${escape(org?.org_name || "—")}</div>
                <div style="color: #64748b; font-size: 5.8pt;">${escape(org?.city || "")}${org?.city && org?.state ? ", " : ""}${escape(org?.state || "")}</div>
              </td>
              <td>
                <div style="font-weight: 700; color: #1e293b;">${escape(sub.lead_applicant_name || org?.rep_name || "—")}</div>
                <div style="color: #64748b; font-size: 5.8pt;">${formatOrgTypeSimple(org?.org_type)}</div>
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>

    <div class="section-bar page2-section-bar">
      <div class="section-title">
        <span class="accent-bar"></span>
        3B. Problem Statement 2 (PS-2) Submissions — Riserless Mining System
      </div>
      <div class="section-meta">${ps2Subs.length} Proposals Submitted</div>
    </div>

    <table class="data-table page2-table">
      <thead>
        <tr>
          <th style="width: 24px; text-align: center;">#</th>
          <th style="width: 17%;">REFERENCE NO</th>
          <th style="width: 45%;">PROPOSAL TITLE</th>
          <th style="width: 22%;">SUBMITTING ORGANIZATION</th>
          <th style="width: 16%;">LEAD APPLICANT</th>
        </tr>
      </thead>
      <tbody>
        ${ps2Subs
          .map((sub, idx) => {
            const org = orgs[sub.organization_id];
            return `<tr>
              <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
              <td>
                <div style="font-weight: 700; color: #0f172a;">${escape(sub.reference_no)}</div>
                <div style="margin-top: 1px;"><span class="badge badge-ps2">PS-2</span></div>
              </td>
              <td>
                <div style="font-weight: 700; color: #0f172a; line-height: 1.2;">${escape(sub.proposal_title)}</div>
                <div style="font-size: 5.6pt; color: #16a34a; font-weight: 700; margin-top: 1px;">
                  Submitted: ${formatDate(sub.created_at)} · Status: ${escape((sub.status || "SUBMITTED").toUpperCase())}
                </div>
              </td>
              <td>
                <div style="font-weight: 700; color: #0f172a;">${escape(org?.org_name || "—")}</div>
                <div style="color: #64748b; font-size: 5.8pt;">${escape(org?.city || "")}${org?.city && org?.state ? ", " : ""}${escape(org?.state || "")}</div>
              </td>
              <td>
                <div style="font-weight: 700; color: #1e293b;">${escape(sub.lead_applicant_name || org?.rep_name || "—")}</div>
                <div style="color: #64748b; font-size: 5.8pt;">${formatOrgTypeSimple(org?.org_type)}</div>
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>

    <div class="page-footer">
      <div>National Institute of Ocean Technology (NIOT), Chennai · Deep Ocean Mission</div>
      <div>Page 2 of 2</div>
      <div>Confidential · Official Use Only</div>
    </div>
  </div>

</body>
</html>`;

    toast.info("Generating PDF print preview...");

    // Use a hidden iframe to print without being blocked by popup blockers
    const frameId = "technothon-pdf-print-frame";
    const existing = document.getElementById(frameId);
    if (existing) existing.remove();

    const frame = document.createElement("iframe");
    frame.id = frameId;
    frame.style.position = "fixed";
    frame.style.right = "0";
    frame.style.bottom = "0";
    frame.style.width = "0";
    frame.style.height = "0";
    frame.style.border = "none";
    frame.style.visibility = "hidden";

    document.body.appendChild(frame);

    const frameDoc = frame.contentWindow?.document;
    if (!frameDoc) {
      toast.error("Could not initialize PDF print frame.");
      return;
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    // Ensure all images are loaded before printing
    setTimeout(() => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        toast.success("Print dialog opened. Select 'Save as PDF' to save.");
      } catch (err) {
        console.error("Print error:", err);
        toast.error("Could not trigger browser print dialog.");
      }
    }, 500);
  }

  async function downloadFile(submissionId: string, path: string) {
    const ok = await withSession(async (token) => {
      const res = await fetch(
        `/api/portal/phase1/file-url?submission_id=${submissionId}&path=${encodeURIComponent(path)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        toast.error(data.error ?? "Could not open the file.");
        return false;
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
      return true;
    });
    void ok;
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
            <h1 className="mt-2 text-3xl font-bold">Phase I applications</h1>
            <nav className="mt-2 flex gap-4 text-sm text-on-dark/70">
              <Link to="/admin-applications" className="font-semibold text-accent">
                Applications
              </Link>
              <Link to="/admin-evaluators" className="hover:text-on-dark hover:underline">
                Evaluators
              </Link>
            </nav>
          </div>
          <div className="flex gap-2">
            <button
              onClick={exportPdf}
              className="btn-glow inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
            >
              <FileText className="h-4 w-4" /> Export PDF
            </button>
            <button
              onClick={exportCsv}
              className="btn-glow inline-flex items-center gap-2 rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-transform hover:-translate-y-0.5"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-10 lg:px-8">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          <ListChecks className="h-4 w-4" /> Reports
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Registered organisations" value={reports.organizations} />
          <StatCard
            label="Applications by PS"
            value={reports.ps1 + reports.ps2}
            hint={`PS 1: ${reports.ps1} · PS 2: ${reports.ps2}`}
          />
          <StatCard
            label="Evaluations scored"
            value={reports.scored}
            hint={`${reports.pendingScores} awaiting score`}
          />
          <StatCard
            label="Shortlisted (Top 10)"
            value={reports.shortlisted}
            hint={`${reports.stage1} Stage-I awardees`}
          />
          <StatCard
            label="Stage-II awardees"
            value={reports.stage2}
            hint={`${reports.dprSubmitted} DPRs submitted`}
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
        <div className="overflow-hidden rounded-sm border border-border bg-card shadow-[var(--shadow-subtle)]">
          <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Select value={sortBy} onValueChange={(v: "latest" | "score") => setSortBy(v)}>
                <SelectTrigger className="w-auto gap-2 border-none bg-transparent p-0 text-xs font-semibold uppercase tracking-widest text-muted-foreground shadow-none hover:text-foreground focus:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    value="latest"
                    className="text-xs font-semibold uppercase tracking-widest"
                  >
                    Latest first
                  </SelectItem>
                  <SelectItem
                    value="score"
                    className="text-xs font-semibold uppercase tracking-widest"
                  >
                    Ranked by avg score
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search reference, title, organisation…"
                className="pl-8"
              />
            </div>
          </div>
          {loading ? (
            <div className="p-12 text-center text-sm text-muted-foreground">Loading…</div>
          ) : rows.length === 0 ? (
            <div className="p-12 text-center text-sm text-muted-foreground">
              No submissions yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-widest text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left">Reference</th>
                    <th className="px-4 py-3 text-left">Organisation</th>
                    <th className="px-4 py-3 text-left">PS</th>
                    <th className="px-4 py-3 text-left">Stage</th>
                    <th className="px-4 py-3 text-left">DPR</th>
                    <th className="px-4 py-3 text-left">Avg score</th>
                    <th className="px-4 py-3 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map(({ sub, org, avg, dpr }) => (
                    <tr key={sub.id} className="transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3 font-semibold text-foreground">
                        {sub.reference_no}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{org?.org_name ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                            psTheme(sub.problem_statement).badge,
                          )}
                        >
                          {psShortLabel(sub.problem_statement)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {dpr?.is_stage2_awardee && <StageBadge label="Stage II" tone="award" />}
                          {sub.is_stage1_awardee && <StageBadge label="Stage I" tone="award" />}
                          {sub.is_shortlisted && !sub.is_stage1_awardee && (
                            <StageBadge label="Shortlisted" tone="mid" />
                          )}
                          {!sub.is_shortlisted && (
                            <StageBadge label={sub.status.replace("_", " ")} tone="plain" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {dpr ? `${dpr.reference_no} · v${dpr.version}` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-foreground">
                          {avg != null ? `${avg.toFixed(1)}/100` : "—"}
                        </div>
                        <div className="mt-1 space-y-0.5">
                          {evaluations
                            .filter((e) => e.submission_id === sub.id && e.status === "submitted")
                            .map((e) => (
                              <div key={e.id} className="text-[11px] text-muted-foreground">
                                {evaluators
                                  .find((ev) => ev.id === e.evaluator_id)
                                  ?.email?.split("@")[0] ?? "evaluator"}
                                :{" "}
                                <span className="font-medium text-foreground">
                                  {e.weighted_total}
                                </span>
                              </div>
                            ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setSelected(sub)}
                          className="text-xs font-semibold text-secondary hover:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/60 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="animate-pop-in max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-border bg-card p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs font-semibold uppercase tracking-widest text-secondary">
              {selected.reference_no} · v{selected.version}
            </div>
            <h2 className="mt-1 text-2xl font-bold text-foreground">{selected.proposal_title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {orgs[selected.organization_id]?.org_name}
            </p>

            {(() => {
              const dpr = phase2.find(
                (p) =>
                  p.organization_id === selected.organization_id &&
                  p.problem_statement === selected.problem_statement,
              );
              // Count Stage-I awardees for the same problem statement so we
              // can show a live counter and disable the button when the SOP
              // cap of 4 per PS is reached.
              const stage1CountForPs = submissions.filter(
                (s) => s.problem_statement === selected.problem_statement && s.is_stage1_awardee,
              ).length;
              const stage1CapReached = stage1CountForPs >= 4 && !selected.is_stage1_awardee;
              return (
                <div className="mt-4 flex flex-wrap items-start gap-2">
                  <FlagButton
                    active={selected.is_shortlisted}
                    onLabel="Shortlisted for PoC (Top 10)"
                    offLabel="Shortlist for PoC (Top 10)"
                    onClick={() => {
                      if (!selected.is_shortlisted) {
                        setVenueMessage("");
                        setShortlistPrompt({
                          submissionId: selected.id,
                          value: true,
                          label: "shortlisted for the PoC presentation",
                        });
                      } else {
                        setStageFlag(
                          selected.id,
                          "is_shortlisted",
                          false,
                          "shortlisted for the PoC presentation",
                        );
                      }
                    }}
                  />
                  <div className="flex flex-col gap-1">
                    <FlagButton
                      active={selected.is_stage1_awardee}
                      onLabel="Stage-I Awardee ✓"
                      offLabel="Mark as Stage-I Awardee"
                      disabled={stage1CapReached}
                      disabledTitle={`Cap reached — ${stage1CountForPs}/4 Stage-I awardees already selected for ${selected.problem_statement.toUpperCase()}`}
                      onClick={() =>
                        setStageFlag(
                          selected.id,
                          "is_stage1_awardee",
                          !selected.is_stage1_awardee,
                          "the Stage-I Awardee",
                        )
                      }
                    />
                    <span
                      className={cn(
                        "text-[10px] font-semibold tracking-widest uppercase",
                        stage1CountForPs >= 4 ? "text-destructive" : "text-muted-foreground",
                      )}
                    >
                      {stage1CountForPs}/4 awardees · {selected.problem_statement.toUpperCase()}
                    </span>
                  </div>
                  {dpr && (
                    <FlagButton
                      active={dpr.is_stage2_awardee}
                      onLabel="Winner Selected (Stage II)"
                      offLabel="Select Winner (Stage II)"
                      onClick={() =>
                        setStageFlag(
                          dpr.id,
                          "is_stage2_awardee",
                          !dpr.is_stage2_awardee,
                          "the Winner for Stage II",
                        )
                      }
                    />
                  )}
                  {selected.is_stage1_awardee && !dpr && (
                    <button
                      onClick={() => sendDprReminder(selected)}
                      className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                    >
                      <Bell className="h-3.5 w-3.5" /> Send DPR reminder
                    </button>
                  )}
                </div>
              );
            })()}

            <div className="mt-6 grid gap-4 text-sm">
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Problem statement
                </div>
                <span
                  className={cn(
                    "mt-1 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                    psTheme(selected.problem_statement).badge,
                  )}
                >
                  {psShortLabel(selected.problem_statement)} —{" "}
                  {selected.problem_statement === "ps2"
                    ? "Collection without Vertical Riser"
                    : "Collection with Vertical Riser Transport"}
                </span>
              </div>
              <Row label="Lead applicant" value={selected.lead_applicant_name} />
              <Row
                label="Co-applicants"
                value={
                  selected.co_applicants.length
                    ? selected.co_applicants.map((c) => `${c.name} (${c.organization})`).join("; ")
                    : "None"
                }
              />
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Concept summary
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                  {selected.concept_summary}
                </p>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Innovation / novelty write-up
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                  {selected.innovation_writeup}
                </p>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Attachments
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <FileChip
                    name={selected.concept_briefing_file_name}
                    onClick={() => downloadFile(selected.id, selected.concept_briefing_file_path)}
                  />
                  {selected.schematic_files.map((f) => (
                    <FileChip
                      key={f.path}
                      name={f.name}
                      onClick={() => downloadFile(selected.id, f.path)}
                    />
                  ))}
                  <FileChip
                    name={selected.feasibility_file_name}
                    onClick={() => downloadFile(selected.id, selected.feasibility_file_path)}
                  />
                  <FileChip
                    name={selected.scalability_file_name}
                    onClick={() => downloadFile(selected.id, selected.scalability_file_path)}
                  />
                </div>
              </div>

              <Row
                label="SOP declarations accepted"
                value={
                  Object.values(selected.declarations ?? {}).every(Boolean) &&
                  selected.consent_given
                    ? "Yes — eligibility, SOP, award terms, IPR terms, consent"
                    : "Incomplete"
                }
              />
              <Row
                label="Submitted"
                value={`${new Date(selected.created_at).toLocaleString("en-IN")}${
                  selected.updated_at !== selected.created_at
                    ? ` · last updated ${new Date(selected.updated_at).toLocaleString("en-IN")}`
                    : ""
                }`}
              />

              {(() => {
                const org = orgs[selected.organization_id];
                if (!org) return null;
                const ids: Array<[string, string]> = [];
                if (org.pan_no) ids.push(["PAN", org.pan_no]);
                if (org.cin) ids.push(["CIN", org.cin]);
                if (org.udyam_no) ids.push(["UDYAM", org.udyam_no]);
                if (org.dpiit_no) ids.push(["DPIIT", org.dpiit_no]);
                return (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                      Organisation identifiers &amp; documents
                    </div>
                    <div className="mt-1 text-sm text-foreground">
                      {ids.length ? ids.map(([k, val]) => `${k}: ${val}`).join(" · ") : "—"}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {org.pan_card_path && (
                        <FileChip
                          name={org.pan_card_name || "PAN card"}
                          onClick={() => downloadOrgFile("registration-docs", org.pan_card_path)}
                        />
                      )}
                      {org.incorporation_cert_path && (
                        <FileChip
                          name={org.incorporation_cert_name || "Certificate of Incorporation"}
                          onClick={() =>
                            downloadOrgFile("registration-docs", org.incorporation_cert_path)
                          }
                        />
                      )}
                    </div>
                  </div>
                );
              })()}

              {(() => {
                const b = bank[selected.organization_id];
                if (!b) return null;
                return (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                      Bank details (Stage-I disbursement)
                    </div>
                    <div className="mt-1 text-sm text-foreground">
                      {b.account_holder_name} · {b.bank_name}, {b.branch_name}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      A/C {b.account_number} · IFSC {b.ifsc_code}
                    </div>
                    {b.proof_path && (
                      <div className="mt-2">
                        <FileChip
                          name={b.proof_name || "Bank proof"}
                          onClick={() => downloadOrgFile("bank-proof", b.proof_path)}
                        />
                      </div>
                    )}
                  </div>
                );
              })()}

              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Evaluators
                </div>
                <ul className="mt-2 space-y-1">
                  {evaluations
                    .filter((e) => e.submission_id === selected.id)
                    .map((e) => (
                      <li
                        key={e.id}
                        className="flex items-center justify-between text-sm text-foreground"
                      >
                        <span>
                          {evaluators.find((ev) => ev.id === e.evaluator_id)?.email ??
                            e.evaluator_id}{" "}
                          —{" "}
                          {e.status === "submitted" ? `${e.weighted_total}/100` : "not yet scored"}
                        </span>
                        <button
                          onClick={() => removeEvaluatorAssignment(selected, e.evaluator_id)}
                          className="text-muted-foreground transition-colors hover:text-destructive"
                          title="Remove assignment"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  {evaluations.filter((e) => e.submission_id === selected.id).length === 0 && (
                    <li className="text-sm text-muted-foreground">No evaluators assigned yet.</li>
                  )}
                </ul>
                {(() => {
                  const assignedCount = evaluations.filter(
                    (e) => e.submission_id === selected.id,
                  ).length;
                  if (assignedCount >= 3) {
                    return (
                      <div className="mt-3 text-xs font-semibold text-muted-foreground">
                        Maximum of 3 evaluators assigned.
                      </div>
                    );
                  }
                  return (
                    <div className="mt-3 flex items-center gap-2">
                      <Select value={assignTarget} onValueChange={setAssignTarget}>
                        <SelectTrigger className="w-56">
                          <SelectValue placeholder="Select an evaluator…" />
                        </SelectTrigger>
                        <SelectContent>
                          {evaluators.map((ev) => (
                            <SelectItem key={ev.id} value={ev.id}>
                              {ev.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <button
                        onClick={() => assignEvaluator(selected, assignTarget)}
                        className="rounded-sm bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground hover:bg-secondary/90"
                      >
                        Assign
                      </button>
                    </div>
                  );
                })()}
              </div>
            </div>

            {logs.filter((l) => l.submission_id === selected.id).length > 0 && (
              <div className="mt-8 border-t border-border pt-5">
                <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Communication Logs
                </div>
                <div className="mt-4 space-y-4">
                  {logs
                    .filter((l) => l.submission_id === selected.id)
                    .map((log) => (
                      <div key={log.id} className="rounded-sm border border-border bg-muted/30 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-foreground uppercase tracking-widest">
                            {log.action_type.replace("_", " ")}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-foreground whitespace-pre-wrap">
                          {log.message}
                        </p>
                        {log.actor_email && (
                          <p className="mt-2 text-[10px] text-muted-foreground text-right">
                            By: {log.actor_email}
                          </p>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            <button
              onClick={() => setSelected(null)}
              className="mt-8 w-full rounded-sm border border-border bg-background px-4 py-2 text-sm font-semibold hover:bg-muted"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <Dialog open={!!shortlistPrompt} onOpenChange={(open) => !open && setShortlistPrompt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Shortlist for PoC</DialogTitle>
            <DialogDescription>
              Provide the venue and schedule details for the Stage I (PoC) presentation. This
              information will be sent to the applicant via email.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="e.g. The presentation will be held on August 15, 2026 at NIOT Main Campus, Seminar Hall 2."
              value={venueMessage}
              onChange={(e) => setVenueMessage(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShortlistPrompt(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (shortlistPrompt) {
                  setStageFlag(
                    shortlistPrompt.submissionId,
                    "is_shortlisted",
                    shortlistPrompt.value,
                    shortlistPrompt.label,
                    venueMessage,
                  );
                  setShortlistPrompt(null);
                }
              }}
            >
              Confirm Shortlist
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SiteLayout>
  );
}

function StatCard({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <Reveal className="rounded-sm border border-border bg-card p-5">
      <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
      <div className="mt-2 text-3xl font-bold text-foreground">
        <CountUp value={String(value)} />
      </div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </Reveal>
  );
}

function StageBadge({ label, tone }: { label: string; tone: "award" | "mid" | "plain" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase",
        tone === "award" && "bg-accent/15 text-accent",
        tone === "mid" && "bg-secondary/15 text-secondary",
        tone === "plain" && "bg-muted text-muted-foreground",
      )}
    >
      {tone === "award" && <Trophy className="h-3 w-3" />}
      {label}
    </span>
  );
}

function FlagButton({
  active,
  onLabel,
  offLabel,
  disabled,
  disabledTitle,
  onClick,
}: {
  active: boolean;
  onLabel: string;
  offLabel: string;
  disabled?: boolean;
  disabledTitle?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={disabled ? disabledTitle : active ? "Click to remove this flag" : undefined}
      className={cn(
        "inline-flex items-center gap-2 rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors",
        disabled
          ? "cursor-not-allowed border border-border bg-muted text-muted-foreground opacity-50"
          : active
            ? "bg-accent text-accent-foreground hover:bg-destructive/10 hover:text-destructive"
            : "border border-border bg-background text-foreground hover:bg-muted",
      )}
    >
      <Trophy className="h-3.5 w-3.5" />
      {active ? onLabel : offLabel}
    </button>
  );
}

function FileChip({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
    >
      <Download className="h-3 w-3" /> {name}
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-sm text-foreground">{value}</div>
    </div>
  );
}
