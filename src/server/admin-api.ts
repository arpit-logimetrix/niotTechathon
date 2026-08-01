import { withSupabase } from "@supabase/server";
import type { FetchHandler } from "@/server/fetch-handler";
import { nameField, emailField } from "@/lib/validators";
import { z } from "zod";
import { sendEmail } from "@/server/email";

/**
 * Admin-only endpoints: create evaluator accounts, assign submissions to
 * evaluators, set the SOP stage flags, and send DPR reminders. Every handler
 * checks the admin role through the RLS-scoped client BEFORE touching the
 * service client — a non-admin SELECT on user_roles returns zero rows rather
 * than an error, so the check must be explicit and must come first.
 *
 * Read-only admin views (listing Phase I/II submissions, organizations) don't
 * need endpoints here: RLS already grants admins SELECT on those tables, so
 * the admin pages query them directly with the RLS-scoped client. Only
 * privileged WRITES and the evaluator listing (which would otherwise need a
 * broad RLS policy exposing every account) go through the service role here.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- ctx.supabaseAdmin isn't generic over our schema
type AnySupabase = any;

async function requireAdmin(ctx: { supabase: AnySupabase }): Promise<boolean> {
  const { data: roles, error } = await ctx.supabase
    .from("user_roles")
    .select("role")
    .eq("role", "admin")
    .limit(1);
  return !error && !!roles?.length;
}

const createEvaluatorSchema = z.object({
  name: nameField("Evaluator name"),
  email: emailField("Evaluator email").refine(
    (val) => val.toLowerCase().endsWith("@niot.res.in"),
    "Only NIOT email accounts (@niot.res.in) are permitted"
  ),
});

/**
 * GET: list evaluator accounts. POST: create one.
 *
 *
 * Creation leverages Supabase's inviteUserByEmail to send an invitation link.
 * Then user_roles gets an 'evaluator' row; if that insert fails, the auth user is
 * deleted (compensating action).
 */
const adminEvaluators: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (!(await requireAdmin(ctx))) {
    return Response.json({ error: "Admin role required." }, { status: 403 });
  }
  const admin = ctx.supabaseAdmin as AnySupabase;

  if (req.method === "GET") {
    const { data: roles, error } = await admin
      .from("user_roles")
      .select("user_id, created_at")
      .eq("role", "evaluator");
    if (error) return Response.json({ error: "Could not load evaluators." }, { status: 500 });

    const ids: string[] = (roles ?? []).map((r: { user_id: string }) => r.user_id);
    const evaluators: Array<{ id: string; email: string; created_at: string }> = [];
    for (const id of ids) {
      const { data } = await admin.auth.admin.getUserById(id);
      if (data?.user) {
        evaluators.push({
          id: data.user.id,
          email: data.user.email ?? "",
          created_at: data.user.created_at,
        });
      }
    }
    return Response.json({ evaluators });
  }

  if (req.method === "DELETE") {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "Malformed request body." }, { status: 400 });
    }
    const { id } = body as { id: string };
    if (!id || typeof id !== "string") {
      return Response.json({ error: "Invalid evaluator ID." }, { status: 400 });
    }
    
    // Explicitly delete from user_roles first (just in case cascade is not set)
    await admin.from("user_roles").delete().eq("user_id", id);
    
    // Delete the auth user
    const { error: delErr } = await admin.auth.admin.deleteUser(id);
    if (delErr) {
      return Response.json({ error: "Could not delete the evaluator account." }, { status: 500 });
    }
    return Response.json({ ok: true }, { status: 200 });
  }

  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }
  const parsed = createEvaluatorSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] = issue.message;
    return Response.json(
      { error: "Please correct the highlighted fields.", fieldErrors },
      { status: 400 },
    );
  }
  const { name, email } = parsed.data;

  const { data: created, error: createErr } = await admin.auth.admin.inviteUserByEmail(
    email,
    { data: { name } }
  );
  if (createErr) {
    const code = String((createErr as { code?: string }).code ?? "");
    if (
      code === "email_exists" ||
      /already.*registered|already exists/i.test(String(createErr.message ?? ""))
    ) {
      return Response.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    return Response.json({ error: "Could not create the evaluator account." }, { status: 500 });
  }
  const userId = created?.user?.id as string | undefined;
  if (!userId) {
    return Response.json({ error: "Could not create the evaluator account." }, { status: 500 });
  }

  const { error: roleErr } = await admin
    .from("user_roles")
    .insert({ user_id: userId, role: "evaluator" });
  if (roleErr) {
    await admin.auth.admin.deleteUser(userId);
    return Response.json({ error: "Could not grant the evaluator role." }, { status: 500 });
  }

  return Response.json({ ok: true, id: userId, email }, { status: 201 });
});

const assignSchema = z.object({
  submission_id: z.string().uuid(),
  evaluator_id: z.string().uuid(),
});

/** Assigns a Phase I submission to an evaluator (creates an empty scoring row). */
const adminAssignEvaluator: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (!(await requireAdmin(ctx))) {
    return Response.json({ error: "Admin role required." }, { status: 403 });
  }
  if (req.method === "DELETE") {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "Malformed request body." }, { status: 400 });
    }
    const parsed = assignSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "submission_id and evaluator_id are required." },
        { status: 400 },
      );
    }
    const admin = ctx.supabaseAdmin as AnySupabase;
    const { error } = await admin
      .from("phase1_evaluations")
      .delete()
      .match({
        submission_id: parsed.data.submission_id,
        evaluator_id: parsed.data.evaluator_id,
      });
    if (error) {
      return Response.json({ error: "Could not remove the assignment." }, { status: 500 });
    }
    return Response.json({ ok: true }, { status: 200 });
  }

  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }
  const parsed = assignSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "submission_id and evaluator_id are required." },
      { status: 400 },
    );
  }

  const admin = ctx.supabaseAdmin as AnySupabase;

  const { count, error: countErr } = await admin
    .from("phase1_evaluations")
    .select("*", { count: "exact", head: true })
    .eq("submission_id", parsed.data.submission_id);

  if (countErr) {
    return Response.json({ error: "Could not verify existing assignments." }, { status: 500 });
  }

  if (count !== null && count >= 3) {
    return Response.json(
      { error: "A maximum of 3 evaluators can be assigned to an application." },
      { status: 400 },
    );
  }

  const { error } = await admin.from("phase1_evaluations").insert({
    submission_id: parsed.data.submission_id,
    evaluator_id: parsed.data.evaluator_id,
  });
  if (error) {
    if (error.code === "23505") {
      return Response.json(
        { error: "This submission is already assigned to that evaluator." },
        { status: 409 },
      );
    }
    return Response.json({ error: "Could not assign the evaluator." }, { status: 500 });
  }
  return Response.json({ ok: true }, { status: 201 });
});

/**
 * The SOP's three selection stages, each an independent flag rather than one
 * overloaded status. Top 10 -> shortlisted for the PoC presentation; top 4 ->
 * Stage-I awardee (Rs 5 L, and the gate that unlocks the DPR form); top 2 ->
 * Stage-II awardee (Rs 50 L). `phase1_submissions` carries the first two,
 * `phase2_submissions` the last.
 */
const STAGE_FLAGS = {
  is_shortlisted: {
    table: "phase1_submissions",
    subject: (ref: string) => `Shortlisted for PoC presentation — ${ref}`,
    body: (org: string, ref: string, message?: string) =>
      `${org}, your proposal ${ref} has been shortlisted for the Proof of Concept presentation round of the Technothon 2026. ${
        message ? `\n\nVenue / Schedule Details:\n${message}\n\n` : ""
      }Details of the presentation schedule will follow.`,
  },
  is_stage1_awardee: {
    table: "phase1_submissions",
    subject: (ref: string) => `Winner Selected for Stage I — ${ref}`,
    body: (org: string, ref: string) =>
      `Congratulations! ${org} has been selected as the Winner for Stage I (PoC) for the application ${ref}. You may now submit your Detailed Project Report (DPR) from your dashboard. Additionally, please submit your Bank Account Details securely via your dashboard. The Stage-I prize disbursement will be processed only after successful submission of your Bank Details and Cancelled Cheque.`,
  },
  is_stage2_awardee: {
    table: "phase2_submissions",
    subject: (ref: string) => `Winner Selected for Stage II — ${ref}`,
    body: (org: string, ref: string) =>
      `Congratulations! ${org} has been selected as the Winner for Stage II for the application ${ref}. NIOT will be in touch regarding the project agreement and milestone-wise fund release.`,
  },
} as const;

type StageFlag = keyof typeof STAGE_FLAGS;

const stageFlagSchema = z.object({
  submission_id: z.string().uuid(),
  flag: z.enum(["is_shortlisted", "is_stage1_awardee", "is_stage2_awardee"]),
  value: z.boolean(),
  message: z.string().optional(),
});

/**
 * Sets/clears one SOP stage flag. Setting it sends a best-effort notification
 * to the organization (see email.ts); clearing it never does — an admin
 * correcting a mis-click shouldn't mail anyone.
 */
const adminStageFlag: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (!(await requireAdmin(ctx))) {
    return Response.json({ error: "Admin role required." }, { status: 403 });
  }
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }
  const parsed = stageFlagSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "A valid submission_id and flag are required." },
      { status: 400 },
    );
  }
  const { submission_id, flag, value, message } = parsed.data;
  const spec = STAGE_FLAGS[flag as StageFlag];

  const admin = ctx.supabaseAdmin as AnySupabase;

  // Enforce the SOP cap: max 4 Stage-I awardees per problem statement.
  // We check BEFORE writing so admins get an immediate, actionable error
  // rather than a silent over-grant.
  if (flag === "is_stage1_awardee" && value === true) {
    // First resolve which problem_statement this submission belongs to.
    const { data: subRow } = await admin
      .from("phase1_submissions")
      .select("problem_statement")
      .eq("id", submission_id)
      .maybeSingle();
    if (subRow) {
      const { count: awardeeCount, error: countErr } = await admin
        .from("phase1_submissions")
        .select("id", { count: "exact", head: true })
        .eq("problem_statement", subRow.problem_statement)
        .eq("is_stage1_awardee", true);
      if (!countErr && awardeeCount !== null && awardeeCount >= 4) {
        return Response.json(
          {
            error: `The maximum of 4 Stage-I awardees for ${subRow.problem_statement.toUpperCase()} has already been reached.`,
          },
          { status: 409 },
        );
      }
    }
  }

  const { data: updated, error } = await admin
    .from(spec.table)
    .update({ [flag]: value })
    .eq("id", submission_id)
    .select("id, reference_no, organization_id")
    .maybeSingle();
  if (error || !updated) {
    return Response.json({ error: "Could not update the submission." }, { status: 500 });
  }

  if (value) {
    const { data: org } = await admin
      .from("organizations")
      .select("email, org_name")
      .eq("id", updated.organization_id)
      .maybeSingle();
    if (org?.email) {
      await sendEmail({
        to: org.email,
        subject: spec.subject(updated.reference_no),
        text: spec.body(org.org_name, updated.reference_no, message),
      });
    }
  }

  return Response.json({ ok: true });
});

const dprReminderSchema = z.object({ submission_id: z.string().uuid() });

/**
 * DPR submission reminder (client's Communication requirement). Admin-triggered
 * rather than scheduled: there's no cron in this deployment, and the DPR
 * deadline isn't a fixed date in the SOP — it follows each team's Stage-I
 * award. Refuses to send if the team isn't a Stage-I awardee (nothing to
 * remind them about) or has already submitted their DPR.
 */
const adminDprReminder: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (!(await requireAdmin(ctx))) {
    return Response.json({ error: "Admin role required." }, { status: 403 });
  }
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }
  const parsed = dprReminderSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "A valid submission_id is required." }, { status: 400 });
  }

  const admin = ctx.supabaseAdmin as AnySupabase;
  const { data: sub } = await admin
    .from("phase1_submissions")
    .select("id, reference_no, organization_id, problem_statement, is_stage1_awardee")
    .eq("id", parsed.data.submission_id)
    .maybeSingle();
  if (!sub) return Response.json({ error: "Submission not found." }, { status: 404 });
  if (!sub.is_stage1_awardee) {
    return Response.json({ error: "Only Stage-I awardees have a DPR to submit." }, { status: 400 });
  }

  const { data: existingDpr } = await admin
    .from("phase2_submissions")
    .select("id")
    .eq("organization_id", sub.organization_id)
    .eq("problem_statement", sub.problem_statement)
    .maybeSingle();
  if (existingDpr) {
    return Response.json({ error: "This team has already submitted their DPR." }, { status: 400 });
  }

  const { data: org } = await admin
    .from("organizations")
    .select("email, org_name")
    .eq("id", sub.organization_id)
    .maybeSingle();
  if (!org?.email) {
    return Response.json({ error: "No contact email on file." }, { status: 400 });
  }

  const { sent } = await sendEmail({
    to: org.email,
    subject: `Reminder — Detailed Project Report pending for ${sub.reference_no}`,
    text: `${org.org_name}, your Detailed Project Report (DPR) for ${sub.reference_no} has not been submitted yet. The Stage-I award is released only after successful DPR submission. You can submit it from your dashboard.`,
  });

  return Response.json({ ok: true, sent });
});

/**
 * Admin-only signed download for a registration document or bank proof (PAN
 * card, incorporation certificate, cancelled cheque). These buckets are
 * private; this is the only read path. Restricted to the two sensitive
 * registration buckets so it can't be turned into a generic file-signer.
 */
const ADMIN_DOC_BUCKETS = new Set(["registration-docs", "bank-proof"]);

const adminOrgFileUrl: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (!(await requireAdmin(ctx))) {
    return Response.json({ error: "Admin role required." }, { status: 403 });
  }
  const url = new URL(req.url);
  const bucket = url.searchParams.get("bucket") ?? "";
  const path = url.searchParams.get("path") ?? "";
  if (!ADMIN_DOC_BUCKETS.has(bucket)) {
    return Response.json({ error: "Unknown document bucket." }, { status: 400 });
  }
  if (!path || path.includes("..") || path.startsWith("/")) {
    return Response.json({ error: "Invalid path." }, { status: 400 });
  }
  const { data, error } = await (ctx.supabaseAdmin as AnySupabase).storage
    .from(bucket)
    .createSignedUrl(path, 300);
  if (error || !data) {
    return Response.json({ error: "Could not create a download link." }, { status: 404 });
  }
  return Response.json({ url: data.signedUrl });
});

export const adminRoutes: Record<string, FetchHandler> = {
  "/api/admin/evaluators": adminEvaluators,
  "/api/admin/assign-evaluator": adminAssignEvaluator,
  "/api/admin/org-file-url": adminOrgFileUrl,
  "/api/admin/stage-flag": adminStageFlag,
  "/api/admin/dpr-reminder": adminDprReminder,
};
