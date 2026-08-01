import { withSupabase } from "@supabase/server";
import type { FetchHandler } from "@/server/fetch-handler";
import { phase2Schema } from "@/lib/portal/phase2-schema";
import {
  DETAILED_INTRO_SPEC,
  INNOVATION_DESCRIPTION_SPEC,
  METHODOLOGY_SPEC,
  SIMULATIONS_SPEC,
  DRAWINGS_SPEC,
  LAB_DEMO_SPEC,
  TIMELINE_SPEC,
  TRL_SUPPORT_SPEC,
  PRESENTATION_SPEC,
  FINAL_DPR_SPEC,
} from "@/lib/portal/phase2-file-specs";
import { safeFileName, type FileSpec } from "@/lib/validators";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- ctx.supabaseAdmin isn't generic over our schema
type AnySupabase = any;

function fieldErrorsFrom(issues: { path: (string | number)[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.join(".");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

const UPLOAD_SECTIONS: Record<string, FileSpec> = {
  detailed_intro: DETAILED_INTRO_SPEC,
  innovation_description: INNOVATION_DESCRIPTION_SPEC,
  methodology: METHODOLOGY_SPEC,
  simulations: SIMULATIONS_SPEC,
  drawings: DRAWINGS_SPEC,
  lab_demo: LAB_DEMO_SPEC,
  timeline: TIMELINE_SPEC,
  trl_support: TRL_SUPPORT_SPEC,
  presentation: PRESENTATION_SPEC,
  final_dpr: FINAL_DPR_SPEC,
};

/**
 * Signed upload URL for one of the 10 Phase II sections. Same direct-to-
 * Storage pattern as Phase I — necessary here even more so, since several
 * sections run up to 100-500 MB, far past any serverless function's body
 * cap. A single PUT is used (not a chunked/resumable upload) for consistency
 * with the rest of the app; on very large files over a poor connection a
 * failed upload means re-uploading from scratch — TUS-based resumable
 * upload would remove that, and is worth adding if that becomes a real
 * problem in practice, but wasn't built now given the size of everything
 * else in this pass.
 */
const phase2UploadUrl: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  let body: { section?: unknown; name?: unknown; size?: unknown; type?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }

  const section = typeof body.section === "string" ? body.section : "";
  const spec = UPLOAD_SECTIONS[section];
  if (!spec) return Response.json({ error: "Unknown upload section." }, { status: 400 });

  const name = typeof body.name === "string" ? body.name : "";
  const size = typeof body.size === "number" ? body.size : -1;
  const type = typeof body.type === "string" ? body.type : "";
  const ext = name.split(".").pop()?.toLowerCase() ?? "";

  if (!spec.extensions.includes(ext) || (type && !spec.mimeTypes.includes(type))) {
    return Response.json(
      { error: `Accepted formats: ${spec.extensions.map((e) => e.toUpperCase()).join(", ")}` },
      { status: 400 },
    );
  }
  if (size <= 0) return Response.json({ error: "That file is empty." }, { status: 400 });
  if (size > spec.maxBytes) {
    return Response.json({ error: `File must be under ${spec.maxLabel}` }, { status: 400 });
  }

  const path = `${crypto.randomUUID()}/${safeFileName(name, spec)}`;
  const { data, error } = await ctx.supabaseAdmin.storage
    .from(spec.bucket)
    .createSignedUploadUrl(path);
  if (error || !data) {
    return Response.json(
      { error: "Could not prepare the upload. Please try again." },
      { status: 500 },
    );
  }
  return Response.json({ path: data.path, token: data.token });
});

async function verifyUploadedFile(
  admin: AnySupabase,
  path: string,
  spec: FileSpec,
): Promise<string | null> {
  const slash = path.indexOf("/");
  if (slash < 0) return "Invalid file reference — please re-attach.";
  const folder = path.slice(0, slash);
  const fileName = path.slice(slash + 1);
  const { data: objects, error } = await admin.storage
    .from(spec.bucket)
    .list(folder, { limit: 100 });
  const uploaded = (objects ?? []).find((o: { name: string }) => o.name === fileName);
  if (error || !uploaded) return "File wasn't received — please re-attach and submit again.";
  const meta = uploaded.metadata as { size?: number; mimetype?: string } | null;
  if (!meta?.size) return "The attached file is empty.";
  if (meta.mimetype && !spec.mimeTypes.includes(meta.mimetype)) return "Unexpected file format.";
  if (meta.size > spec.maxBytes) return "File exceeds the allowed size for this section.";
  return null;
}

/**
 * Submit or resubmit the Phase II DPR for one problem statement.
 *
 * Gated: the organization must be flagged is_stage1_awardee on their Phase I
 * submission for this exact problem statement — checked here (via the
 * RLS-scoped client, so it can only see the caller's own submission) rather
 * than as a DB CHECK constraint, since it's a one-time workflow gate rather
 * than a per-value format rule. Same versioning discipline as Phase I:
 * resubmission snapshots the current row before overwriting it.
 */
const phase2Submit: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const url = new URL(req.url);
  const problemStatement = url.searchParams.get("ps") ?? "";
  if (problemStatement !== "ps1" && problemStatement !== "ps2") {
    return Response.json({ error: "A valid problem statement is required." }, { status: 400 });
  }

  const { data: org } = await ctx.supabase.from("organizations").select("id").single();
  if (!org) {
    return Response.json(
      { error: "Complete your organization registration first." },
      { status: 400 },
    );
  }
  const organizationId = (org as { id: string }).id;

  const { data: phase1Row, error: phase1Error } = await ctx.supabase
    .from("phase1_submissions")
    .select("id, is_stage1_awardee")
    .eq("problem_statement", problemStatement)
    .maybeSingle();
  if (
    phase1Error ||
    !phase1Row ||
    !(phase1Row as { is_stage1_awardee: boolean }).is_stage1_awardee
  ) {
    return Response.json(
      { error: "Phase II is only available to Stage-I awardees for this problem statement." },
      { status: 403 },
    );
  }
  const phase1SubmissionId = (phase1Row as { id: string }).id;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }
  const parsed = phase2Schema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Please correct the highlighted fields.",
        fieldErrors: fieldErrorsFrom(parsed.error.issues),
      },
      { status: 400 },
    );
  }
  const v = parsed.data;
  const admin = ctx.supabaseAdmin as AnySupabase;

  const fileChecks: Array<[string, string, FileSpec]> = [
    [v.detailed_intro_file_path, "detailed_intro_file_path", DETAILED_INTRO_SPEC],
    [
      v.innovation_description_file_path,
      "innovation_description_file_path",
      INNOVATION_DESCRIPTION_SPEC,
    ],
    [v.methodology_file_path, "methodology_file_path", METHODOLOGY_SPEC],
    [v.simulations_file_path, "simulations_file_path", SIMULATIONS_SPEC],
    [v.drawings_file_path, "drawings_file_path", DRAWINGS_SPEC],
    [v.lab_demo_file_path, "lab_demo_file_path", LAB_DEMO_SPEC],
    [v.timeline_file_path, "timeline_file_path", TIMELINE_SPEC],
    [v.trl_support_file_path, "trl_support_file_path", TRL_SUPPORT_SPEC],
    [v.presentation_file_path, "presentation_file_path", PRESENTATION_SPEC],
    [v.final_dpr_file_path, "final_dpr_file_path", FINAL_DPR_SPEC],
  ];
  for (const [path, field, spec] of fileChecks) {
    const problem = await verifyUploadedFile(admin, path, spec);
    if (problem) {
      return Response.json(
        {
          error: "One of your attachments could not be verified.",
          fieldErrors: { [field]: problem },
        },
        { status: 400 },
      );
    }
  }

  const fields = {
    detailed_intro_file_path: v.detailed_intro_file_path,
    detailed_intro_file_name: v.detailed_intro_file_name,
    innovation_description_file_path: v.innovation_description_file_path,
    innovation_description_file_name: v.innovation_description_file_name,
    methodology_file_path: v.methodology_file_path,
    methodology_file_name: v.methodology_file_name,
    simulations_file_path: v.simulations_file_path,
    simulations_file_name: v.simulations_file_name,
    drawings_file_path: v.drawings_file_path,
    drawings_file_name: v.drawings_file_name,
    lab_demo_file_path: v.lab_demo_file_path,
    lab_demo_file_name: v.lab_demo_file_name,
    timeline_file_path: v.timeline_file_path,
    timeline_file_name: v.timeline_file_name,
    trl_level: v.trl_level,
    trl_support_file_path: v.trl_support_file_path,
    trl_support_file_name: v.trl_support_file_name,
    presentation_file_path: v.presentation_file_path,
    presentation_file_name: v.presentation_file_name,
    final_dpr_file_path: v.final_dpr_file_path,
    final_dpr_file_name: v.final_dpr_file_name,
  };

  const { data: existing } = await admin
    .from("phase2_submissions")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("problem_statement", problemStatement)
    .maybeSingle();

  if (existing) {
    const { error: archiveErr } = await admin.from("phase2_submission_versions").insert({
      submission_id: existing.id,
      version: existing.version,
      snapshot: existing,
    });
    if (archiveErr) {
      return Response.json(
        { error: "Could not save your resubmission. Please try again." },
        { status: 500 },
      );
    }
    const { error: updateErr } = await admin
      .from("phase2_submissions")
      .update({ ...fields, version: existing.version + 1 })
      .eq("id", existing.id);
    if (updateErr) {
      return Response.json(
        { error: "Could not save your resubmission. Please try again." },
        { status: 500 },
      );
    }
    return Response.json({
      ok: true,
      reference_no: existing.reference_no,
      version: existing.version + 1,
    });
  }

  const { data: refData, error: refError } = await admin.rpc("next_phase2_reference", {
    _ps: problemStatement,
  });
  if (refError || !refData) {
    return Response.json(
      { error: "Could not generate a submission reference. Please try again." },
      { status: 500 },
    );
  }

  const { error: insertErr } = await admin.from("phase2_submissions").insert({
    organization_id: organizationId,
    phase1_submission_id: phase1SubmissionId,
    problem_statement: problemStatement,
    reference_no: refData,
    version: 1,
    ...fields,
  });
  if (insertErr) {
    if (insertErr.code === "23505") {
      return Response.json(
        { error: "You have already submitted a DPR for this problem statement." },
        { status: 409 },
      );
    }
    return Response.json({ error: "Submission failed. Please try again." }, { status: 500 });
  }

  return Response.json({ ok: true, reference_no: refData, version: 1 }, { status: 201 });
});

const PHASE2_FIELD_BUCKETS: Record<string, string> = {
  detailed_intro_file_path: DETAILED_INTRO_SPEC.bucket,
  innovation_description_file_path: INNOVATION_DESCRIPTION_SPEC.bucket,
  methodology_file_path: METHODOLOGY_SPEC.bucket,
  simulations_file_path: SIMULATIONS_SPEC.bucket,
  drawings_file_path: DRAWINGS_SPEC.bucket,
  lab_demo_file_path: LAB_DEMO_SPEC.bucket,
  timeline_file_path: TIMELINE_SPEC.bucket,
  trl_support_file_path: TRL_SUPPORT_SPEC.bucket,
  presentation_file_path: PRESENTATION_SPEC.bucket,
  final_dpr_file_path: FINAL_DPR_SPEC.bucket,
};

/**
 * Signed download URL for a Phase II file — same "reuse RLS, don't
 * reimplement it" pattern as the Phase I file-url endpoint: the submission
 * lookup goes through the RLS-scoped client (org owner or admin only; no
 * evaluator policy exists for phase2_submissions since Phase II scoring
 * wasn't specified), and the requested path must match one of that
 * submission's own fields.
 */
const phase2FileUrl: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  const url = new URL(req.url);
  const submissionId = url.searchParams.get("submission_id") ?? "";
  const path = url.searchParams.get("path") ?? "";
  if (!submissionId || !path) {
    return Response.json({ error: "submission_id and path are required." }, { status: 400 });
  }

  const { data: submission, error } = await ctx.supabase
    .from("phase2_submissions")
    .select(Object.keys(PHASE2_FIELD_BUCKETS).join(", "))
    .eq("id", submissionId)
    .maybeSingle();
  if (error || !submission) {
    return Response.json({ error: "Not found, or you don't have access to it." }, { status: 404 });
  }

  let bucket: string | null = null;
  for (const [field, b] of Object.entries(PHASE2_FIELD_BUCKETS)) {
    if ((submission as Record<string, unknown>)[field] === path) bucket = b;
  }
  if (!bucket) {
    return Response.json({ error: "That file isn't part of this submission." }, { status: 400 });
  }

  const { data, error: signError } = await ctx.supabaseAdmin.storage
    .from(bucket)
    .createSignedUrl(path, 300);
  if (signError || !data) {
    return Response.json({ error: "Could not create a download link." }, { status: 404 });
  }
  return Response.json({ url: data.signedUrl });
});

export const phase2Routes: Record<string, FetchHandler> = {
  "/api/portal/phase2/upload-url": phase2UploadUrl,
  "/api/portal/phase2": phase2Submit,
  "/api/portal/phase2/file-url": phase2FileUrl,
};
