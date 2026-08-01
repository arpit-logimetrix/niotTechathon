import { withSupabase } from "@supabase/server";
import type { FetchHandler } from "@/server/fetch-handler";
import { evaluationSchema } from "@/lib/portal/evaluation-schema";
import { sendEmail } from "@/server/email";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- ctx.supabaseAdmin isn't generic over our schema
type AnySupabase = any;

/**
 * Evaluator submits (or updates) their score for an assigned Phase I
 * submission. Ownership of the assignment is confirmed through the
 * RLS-scoped client — its "Evaluators view own assignments" policy only
 * returns a row if evaluator_id = auth.uid(), so a lookup miss here means
 * either the submission isn't assigned to this evaluator or doesn't exist;
 * either way, the write is refused before it reaches the service client.
 */
const evaluatorScore: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }
  const parsed = evaluationSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] = issue.message;
    return Response.json(
      { error: "Please correct the highlighted fields.", fieldErrors },
      { status: 400 },
    );
  }
  const v = parsed.data;

  const { data: assignment, error: findError } = await ctx.supabase
    .from("phase1_evaluations")
    .select("id")
    .eq("submission_id", v.submission_id)
    .maybeSingle();
  if (findError || !assignment) {
    return Response.json({ error: "This submission isn't assigned to you." }, { status: 403 });
  }

  const admin = ctx.supabaseAdmin as AnySupabase;
  const { error } = await admin
    .from("phase1_evaluations")
    .update({
      concept_score: v.concept_score,
      innovation_score: v.innovation_score,
      schematic_score: v.schematic_score,
      feasibility_score: v.feasibility_score,
      scalability_score: v.scalability_score,
      comments: v.comments,
      status: "submitted",
    })
    .eq("id", (assignment as { id: string }).id);
  if (error) {
    return Response.json(
      { error: "Could not save your score. Please try again." },
      { status: 500 },
    );
  }

  return Response.json({ ok: true });
});
const evaluatorRequestModification: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  let body: { submission_id?: string; comments?: string };
  try {
    body = await req.json() as typeof body;
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }

  if (!body.submission_id || !body.comments || typeof body.comments !== "string") {
    return Response.json({ error: "Missing submission ID or comments." }, { status: 400 });
  }
  const comments = body.comments.trim();
  if (comments.length === 0) {
    return Response.json({ error: "Comments are required to request modifications." }, { status: 400 });
  }

  const { data: assignment, error: findError } = await ctx.supabase
    .from("phase1_evaluations")
    .select("id")
    .eq("submission_id", body.submission_id)
    .maybeSingle();
  if (findError || !assignment) {
    return Response.json({ error: "This submission isn't assigned to you." }, { status: 403 });
  }

  const admin = ctx.supabaseAdmin as AnySupabase;
  const { error } = await admin
    .from("phase1_submissions")
    .update({
      status: "modification_requested",
      modification_comments: comments,
    })
    .eq("id", body.submission_id);
  
  if (error) {
    return Response.json(
      { error: "Could not request modifications. Please try again." },
      { status: 500 },
    );
  }

  const { data: subData } = await admin
    .from("phase1_submissions")
    .select("reference_no, organization_id")
    .eq("id", body.submission_id)
    .maybeSingle();

  // Log the action
  await admin.from("submission_logs").insert({
    submission_id: body.submission_id,
    actor_id: ctx.userClaims!.id,
    actor_email: ctx.userClaims!.email,
    action_type: "modification_requested",
    message: comments,
  });

  // Send Email
  if (subData) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("email, org_name")
      .eq("id", subData.organization_id)
      .maybeSingle();
    
    if (orgData?.email) {
      await sendEmail({
        to: orgData.email,
        subject: `Modifications requested for your application: ${subData.reference_no}`,
        text: `Dear ${orgData.org_name},\n\nAn evaluator has requested modifications for your application ${subData.reference_no}.\n\nEvaluator Comments:\n${comments}\n\nPlease log in to your dashboard to edit and resubmit your application.`,
      });
    }
  }

  return Response.json({ ok: true });
});

const evaluatorReject: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  let body: { submission_id?: string; comments?: string };
  try {
    body = await req.json() as typeof body;
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }

  if (!body.submission_id || !body.comments || typeof body.comments !== "string") {
    return Response.json({ error: "Missing submission ID or rejection comments." }, { status: 400 });
  }
  const comments = body.comments.trim();
  if (comments.length === 0) {
    return Response.json({ error: "Comments (reason and improvements) are required to reject." }, { status: 400 });
  }

  const { data: assignment, error: findError } = await ctx.supabase
    .from("phase1_evaluations")
    .select("id")
    .eq("submission_id", body.submission_id)
    .maybeSingle();
  if (findError || !assignment) {
    return Response.json({ error: "This submission isn't assigned to you." }, { status: 403 });
  }

  const admin = ctx.supabaseAdmin as AnySupabase;
  
  // Get org email and ref before updating
  const { data: subData } = await admin
    .from("phase1_submissions")
    .select("reference_no, organization_id")
    .eq("id", body.submission_id)
    .maybeSingle();

  const { error } = await admin
    .from("phase1_submissions")
    .update({
      status: "rejected",
      modification_comments: comments, // reuse this field to show rejection comments
    })
    .eq("id", body.submission_id);
  
  if (error) {
    return Response.json(
      { error: "Could not reject submission. Please try again." },
      { status: 500 },
    );
  }

  // Log the rejection
  await admin.from("submission_logs").insert({
    submission_id: body.submission_id,
    actor_id: ctx.userClaims!.id,
    actor_email: ctx.userClaims!.email,
    action_type: "rejected",
    message: comments,
  });

  // Send Email
  if (subData) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("email, org_name")
      .eq("id", subData.organization_id)
      .maybeSingle();
    
    if (orgData?.email) {
      await sendEmail({
        to: orgData.email,
        subject: `Update on your application: ${subData.reference_no}`,
        text: `Dear ${orgData.org_name},\n\nYour application ${subData.reference_no} has been rejected by an evaluator for the following reason(s) and suggested improvements:\n\n${comments}\n\nYou may still update and resubmit your application from your dashboard before the participation end date.`,
      });
    }
  }

  return Response.json({ ok: true });
});

const evaluatorRevertRejection: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  let body: { submission_id?: string };
  try {
    body = await req.json() as typeof body;
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }

  if (!body.submission_id) {
    return Response.json({ error: "Missing submission ID." }, { status: 400 });
  }

  const { data: assignment, error: findError } = await ctx.supabase
    .from("phase1_evaluations")
    .select("id")
    .eq("submission_id", body.submission_id)
    .maybeSingle();
  if (findError || !assignment) {
    return Response.json({ error: "This submission isn't assigned to you." }, { status: 403 });
  }

  const admin = ctx.supabaseAdmin as AnySupabase;
  
  const { error } = await admin
    .from("phase1_submissions")
    .update({
      status: "submitted",
      modification_comments: null,
    })
    .eq("id", body.submission_id);
  
  if (error) {
    return Response.json(
      { error: "Could not restore submission. Please try again." },
      { status: 500 },
    );
  }

  // Log the action
  await admin.from("submission_logs").insert({
    submission_id: body.submission_id,
    actor_id: ctx.userClaims!.id,
    actor_email: ctx.userClaims!.email,
    action_type: "reverted_rejection",
    message: "Restored application to allow further modifications and scoring.",
  });

  return Response.json({ ok: true });
});

const evaluatorSubmissions: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (req.method !== "GET") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const admin = ctx.supabaseAdmin as AnySupabase;
  const evaluatorId = ctx.userClaims!.id;

  const { data: allEvals, error: evalErr } = await admin
    .from("phase1_evaluations")
    .select("submission_id, evaluator_id");

  if (evalErr) {
    return Response.json({ error: "Failed to fetch evaluations" }, { status: 500 });
  }

  const assignedSubmissionIds = new Set(allEvals?.map((e: any) => e.submission_id));
  const myAssignedSubmissionIds = new Set(
    allEvals?.filter((e: any) => e.evaluator_id === evaluatorId).map((e: any) => e.submission_id)
  );

  const { data: subs, error: subError } = await admin
    .from("phase1_submissions")
    .select(
      "id, reference_no, proposal_title, problem_statement, lead_applicant_name, concept_summary, innovation_writeup, concept_briefing_file_path, concept_briefing_file_name, schematic_files, feasibility_file_path, feasibility_file_name, scalability_file_path, scalability_file_name, status",
    );

  if (subError) {
    return Response.json({ error: "Failed to fetch submissions" }, { status: 500 });
  }

  // Filter: unassigned OR assigned specifically to me
  const visibleSubs = subs?.filter(
    (sub: any) => !assignedSubmissionIds.has(sub.id) || myAssignedSubmissionIds.has(sub.id)
  );

  return Response.json({ submissions: visibleSubs });
});

export const evaluatorRoutes: Record<string, FetchHandler> = {
  "/api/evaluator/score": evaluatorScore,
  "/api/evaluator/request-modification": evaluatorRequestModification,
  "/api/evaluator/reject": evaluatorReject,
  "/api/evaluator/revert-rejection": evaluatorRevertRejection,
  "/api/evaluator/submissions": evaluatorSubmissions,
};
