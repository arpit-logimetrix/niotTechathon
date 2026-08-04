import { withSupabase } from "@supabase/server";
import { sendEmail } from "@/server/email";
import type { FetchHandler } from "@/server/fetch-handler";
import { organizationSchema, organizationProfileSchema } from "@/lib/portal/organization-schema";
import { phase1Schema } from "@/lib/portal/phase1-schema";
import { bankDetailsSchema } from "@/lib/portal/bank-schema";
import {
  CONCEPT_BRIEFING_SPEC,
  SCHEMATIC_SPEC,
  FEASIBILITY_SPEC,
  SCALABILITY_SPEC,
  PAN_CARD_SPEC,
  INCORPORATION_SPEC,
  BANK_PROOF_SPEC,
  schematicMaxBytesFor,
} from "@/lib/portal/file-specs";
import { safeFileName, type FileSpec } from "@/lib/validators";

/**
 * Applicant-portal endpoints — the organization signup, the Phase I (PoC)
 * submission with versioned resubmission, and the signed-upload-url issuer
 * for its four file sections. Mounted into the shared /api/* router in
 * src/server/api.ts.
 *
 * Same discipline as the legacy /api/register: the client schema is re-parsed
 * here (never trust client-side validation alone), every uploaded file is
 * independently confirmed to exist and match its section's format/size before
 * being accepted, and writes go through the service client — RLS gives
 * authenticated users read-only access to their own rows for the dashboard.
 */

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

/**
 * Registers a new organization account: creates the Supabase Auth user
 * server-side (service role, `email_confirm: true`) rather than the client
 * calling `signUp()` directly — this sidesteps any dependency on SMTP (not
 * wired up yet) or an email-confirmation round trip, matching the client's
 * explicit "standard login/email-based workflow, no OTP dependency for
 * go-live." If the profile insert fails after the auth user is created, the
 * auth user is deleted (a compensating action — these are two systems
 * without a shared transaction).
 */
const portalRegister: FetchHandler = withSupabase({ auth: "none" }, async (req, ctx) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }

  const parsed = organizationSchema.safeParse(body);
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

  // Verify the mandatory registration documents actually landed BEFORE creating
  // anything — the PAN card for everyone, plus the incorporation certificate for
  // incubation centres. (Presence/format of the identifier NUMBERS was already
  // enforced by the schema re-parse above.)
  const docChecks: Array<[string, string, FileSpec]> = [
    [v.pan_card_path, "pan_card_path", PAN_CARD_SPEC],
  ];
  if (v.org_type === "incubation_centre") {
    docChecks.push([v.incorporation_cert_path, "incorporation_cert_path", INCORPORATION_SPEC]);
  }
  for (const [path, fieldName, spec] of docChecks) {
    const problem = await verifyUploadedFile(admin, path, spec);
    if (problem) {
      return Response.json(
        {
          error: "One of your documents could not be verified.",
          fieldErrors: { [fieldName]: problem },
        },
        { status: 400 },
      );
    }
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: v.email,
    password: v.password,
    email_confirm: true,
  });
  if (createErr) {
    // GoTrue's actual wording is "has already been registered" and its code
    // is "email_exists" (verified against the real admin API response) — the
    // code check is primary since message wording isn't a stable contract;
    // the regex is a fallback, deliberately loose ("already ... registered")
    // rather than requiring an exact contiguous phrase.
    const code = String((createErr as { code?: string }).code ?? "");
    const msg = String(createErr.message ?? "");
    if (code === "email_exists" || /already.*registered|already exists|duplicate/i.test(msg)) {
      return Response.json(
        {
          error: "An account with this email already exists.",
          fieldErrors: {
            email: "An account with this email already exists — please sign in instead.",
          },
        },
        { status: 409 },
      );
    }
    return Response.json(
      { error: "Could not create your account. Please try again." },
      { status: 500 },
    );
  }
  const userId = created?.user?.id as string | undefined;
  if (!userId) {
    return Response.json(
      { error: "Could not create your account. Please try again." },
      { status: 500 },
    );
  }

  const row = {
    user_id: userId,
    org_name: v.org_name,
    org_type: v.org_type,
    rep_name: v.rep_name,
    designation: v.designation,
    mobile: v.mobile,
    email: v.email,
    gst_no: v.gst_no,
    address: v.address,
    city: v.city,
    state: v.state,
    website: v.website,
    cin: v.cin,
    udyam_no: v.udyam_no,
    dpiit_no: v.dpiit_no,
    pan_no: v.pan_no,
    pan_card_path: v.pan_card_path,
    pan_card_name: v.pan_card_name,
    incorporation_cert_path: v.incorporation_cert_path,
    incorporation_cert_name: v.incorporation_cert_name,
  };
  const { error: orgErr } = await admin.from("organizations").insert(row);
  if (orgErr) {
    await admin.auth.admin.deleteUser(userId);
    if (orgErr.code === "23505") {
      return Response.json(
        {
          error: "An account with this email already exists.",
          fieldErrors: {
            email: "An account with this email already exists — please sign in instead.",
          },
        },
        { status: 409 },
      );
    }
    return Response.json(
      { error: "Could not save your organization profile. Please try again." },
      { status: 500 },
    );
  }

  await sendEmail({
    to: v.email,
    subject: "Welcome to Technothon 2026 - Registration Successful",
    text: `Dear ${v.org_name},\n\nThank you for registering for Technothon 2026. Your organization profile has been successfully created.\n\nYou can now log in to the portal to submit your Phase I (PoC) proposal.\n\nRegards,\nThe Technothon Team`,
  });

  return Response.json({ ok: true }, { status: 201 });
});

const UPLOAD_SECTIONS: Record<string, FileSpec> = {
  concept_briefing: CONCEPT_BRIEFING_SPEC,
  schematic: SCHEMATIC_SPEC,
  feasibility: FEASIBILITY_SPEC,
  scalability: SCALABILITY_SPEC,
  bank_proof: BANK_PROOF_SPEC,
};

/**
 * Issues a signed upload URL for one of the four Phase I file sections. The
 * file goes browser -> Storage directly (never through this function —
 * serverless bodies are capped well under the 100 MB schematic-video limit).
 * Requires a logged-in applicant; buckets independently enforce mime/size, so
 * a caller that lies about `type`/`size` here still can't land a bad object.
 */
const portalUploadUrl: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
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
  const cap = section === "schematic" ? schematicMaxBytesFor(name) : spec.maxBytes;
  if (size > cap) {
    const label =
      cap >= 1024 * 1024 ? `${Math.round(cap / (1024 * 1024))} MB` : `${Math.round(cap / 1024)} KB`;
    return Response.json({ error: `File must be under ${label}` }, { status: 400 });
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

const REG_DOC_SECTIONS: Record<string, FileSpec> = {
  pan_card: PAN_CARD_SPEC,
  incorporation_cert: INCORPORATION_SPEC,
};

/**
 * Anonymous signed-upload issuer for registration documents (PAN card,
 * Certificate of Incorporation). These are uploaded BEFORE the account exists —
 * the org row is created only after the register handler verifies the files
 * landed — so this can't require a session (same precedent as the retired
 * anonymous proposals intake). The bucket independently enforces mime/size and
 * the register handler re-verifies, so an abusive caller can at worst deposit a
 * small private object that no successful registration ever claims.
 */
const registerUploadUrl: FetchHandler = withSupabase({ auth: "none" }, async (req, ctx) => {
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
  const spec = REG_DOC_SECTIONS[section];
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
    console.error("[registerUploadUrl] Supabase createSignedUploadUrl error:", error);
    return Response.json(
      { error: "Could not prepare the upload. Please try again." },
      { status: 500 },
    );
  }
  return Response.json({ path: data.path, token: data.token });
});

/** Confirms an uploaded object really exists, and matches its section's rules. */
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
  const cap = spec.bucket === "phase1-schematic" ? schematicMaxBytesFor(fileName) : spec.maxBytes;
  if (meta.size > cap) return "File exceeds the allowed size for this section.";
  return null;
}

/**
 * Submit or resubmit a Phase I proposal for one problem statement.
 *
 * One row per (organization, problem_statement) — enforced by a DB unique
 * constraint. Resubmission is an UPDATE: the CURRENT row is snapshotted into
 * phase1_submission_versions first ("version tracking for resubmissions" per
 * the client), then overwritten with the new values and version+1. The
 * human-readable reference number is assigned once, on first submission, via
 * a DB sequence (atomic — can't collide under concurrent submissions).
 */
const portalPhase1Submit: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const { data: org, error: orgError } = await ctx.supabase
    .from("organizations")
    .select("id")
    .single();
  if (orgError || !org) {
    return Response.json(
      { error: "Complete your organization registration before submitting a proposal." },
      { status: 400 },
    );
  }
  const organizationId = (org as { id: string }).id;
  const admin = ctx.supabaseAdmin as AnySupabase;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }

  const parsed = phase1Schema.safeParse(body);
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

  // Every referenced file must really exist and match its section's rules —
  // the paths are just strings the client sent.
  const fileChecks: Array<[string, string, FileSpec]> = [
    [v.concept_briefing_file_path, "concept_briefing_file_path", CONCEPT_BRIEFING_SPEC],
    [v.feasibility_file_path, "feasibility_file_path", FEASIBILITY_SPEC],
    [v.scalability_file_path, "scalability_file_path", SCALABILITY_SPEC],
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
  for (let i = 0; i < v.schematic_files.length; i++) {
    const problem = await verifyUploadedFile(admin, v.schematic_files[i].path, SCHEMATIC_SPEC);
    if (problem) {
      return Response.json(
        {
          error: "One of your schematic attachments could not be verified.",
          fieldErrors: { [`schematic_files.${i}.path`]: problem },
        },
        { status: 400 },
      );
    }
  }

  const fields = {
    proposal_title: v.proposal_title,
    lead_applicant_name: v.lead_applicant_name,
    co_applicants: v.co_applicants,
    concept_summary: v.concept_summary,
    innovation_writeup: v.innovation_writeup,
    concept_briefing_file_path: v.concept_briefing_file_path,
    concept_briefing_file_name: v.concept_briefing_file_name,
    schematic_files: v.schematic_files,
    feasibility_file_path: v.feasibility_file_path,
    feasibility_file_name: v.feasibility_file_name,
    scalability_file_path: v.scalability_file_path,
    scalability_file_name: v.scalability_file_name,
    declarations: {
      eligible: v.eligible,
      read_sop: v.read_sop,
      award_terms: v.award_terms,
      ipr_terms: v.ipr_terms,
    },
    consent_given: v.consent_given,
  };

  const { data: existing } = await admin
    .from("phase1_submissions")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("problem_statement", v.problem_statement)
    .maybeSingle();

  if (existing) {
    // Archive the pre-update state, then overwrite with the resubmission.
    const { error: archiveErr } = await admin.from("phase1_submission_versions").insert({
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
      .from("phase1_submissions")
      .update({
        ...fields,
        version: existing.version + 1,
        status: "submitted",
        modification_comments: null,
      })
      .eq("id", existing.id);
    if (updateErr) {
      return Response.json(
        { error: "Could not save your resubmission. Please try again." },
        { status: 500 },
      );
    }
    
    // Log the resubmission
    await admin.from("submission_logs").insert({
      submission_id: existing.id,
      actor_id: ctx.userClaims!.id,
      actor_email: ctx.userClaims!.email,
      action_type: "resubmitted",
      message: `Resubmitted as version ${existing.version + 1}`,
    });

    return Response.json(
      { ok: true, reference_no: existing.reference_no, version: existing.version + 1 },
      { status: 200 },
    );
  }

  const { data: refData, error: refError } = await admin.rpc("next_phase1_reference", {
    _ps: v.problem_statement,
  });
  if (refError || !refData) {
    return Response.json(
      { error: "Could not generate a submission reference. Please try again." },
      { status: 500 },
    );
  }

  const { error: insertErr } = await admin.from("phase1_submissions").insert({
    organization_id: organizationId,
    problem_statement: v.problem_statement,
    reference_no: refData,
    version: 1,
    ...fields,
  });
  if (insertErr) {
    if (insertErr.code === "23505") {
      return Response.json(
        { error: "You have already submitted for this problem statement." },
        { status: 409 },
      );
    }
    return Response.json({ error: "Submission failed. Please try again." }, { status: 500 });
  }

  return Response.json({ ok: true, reference_no: refData, version: 1 }, { status: 201 });
});

const PHASE1_BUCKETS: Record<string, string> = {
  concept_briefing_file_path: CONCEPT_BRIEFING_SPEC.bucket,
  feasibility_file_path: FEASIBILITY_SPEC.bucket,
  scalability_file_path: SCALABILITY_SPEC.bucket,
};

/**
 * Signed download URL for a Phase I file. Authorization is NOT re-implemented
 * here — the submission lookup goes through the RLS-scoped client, whose
 * existing policies (org owner / admin / assigned evaluator) already define
 * exactly who may see a given submission. The requested path must exactly
 * match one of that submission's own file fields (or be one of its schematic
 * files), so a caller can't request an arbitrary path in the bucket — only a
 * path already legitimately part of a submission they're allowed to view.
 */
const portalFileUrl: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  const url = new URL(req.url);
  const submissionId = url.searchParams.get("submission_id") ?? "";
  const path = url.searchParams.get("path") ?? "";
  if (!submissionId || !path) {
    return Response.json({ error: "submission_id and path are required." }, { status: 400 });
  }

  const { data: submission, error } = await ctx.supabase
    .from("phase1_submissions")
    .select(
      "concept_briefing_file_path, feasibility_file_path, scalability_file_path, schematic_files",
    )
    .eq("id", submissionId)
    .maybeSingle();
  if (error || !submission) {
    return Response.json({ error: "Not found, or you don't have access to it." }, { status: 404 });
  }

  let bucket: string | null = null;
  for (const [field, b] of Object.entries(PHASE1_BUCKETS)) {
    if ((submission as Record<string, unknown>)[field] === path) bucket = b;
  }
  if (!bucket) {
    const schematic =
      (submission as { schematic_files: Array<{ path: string }> }).schematic_files ?? [];
    if (schematic.some((f) => f.path === path)) bucket = SCHEMATIC_SPEC.bucket;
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

/**
 * Bank details for prize disbursement. GET returns the org's saved row (if
 * any); POST saves/updates it. Gated to Stage-I awardees — the org must have at
 * least one phase1_submissions row flagged is_stage1_awardee. The awardee check
 * uses the RLS-scoped client (the org can only see its own submissions), then
 * the write goes through the service client since applicants have no direct
 * INSERT grant on bank_details (it's sensitive).
 */
const portalBankDetails: FetchHandler = withSupabase({ auth: "user" }, async (req, ctx) => {
  const { data: org, error: orgError } = await ctx.supabase
    .from("organizations")
    .select("id")
    .single();
  if (orgError || !org) {
    return Response.json(
      { error: "Complete your organization registration first." },
      { status: 400 },
    );
  }
  const organizationId = (org as { id: string }).id;

  if (req.method === "GET") {
    const { data } = await ctx.supabase
      .from("bank_details")
      .select(
        "account_holder_name, bank_name, account_number, ifsc_code, branch_name, proof_name, updated_at",
      )
      .eq("organization_id", organizationId)
      .maybeSingle();
    return Response.json({ bankDetails: data ?? null });
  }

  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  // Awardee gate: only Stage-I awardees submit bank details.
  const { data: awardRows } = await ctx.supabase
    .from("phase1_submissions")
    .select("id")
    .eq("is_stage1_awardee", true)
    .limit(1);
  if (!awardRows?.length) {
    return Response.json(
      { error: "Bank details can be submitted only by Stage-I awardees." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed request body." }, { status: 400 });
  }
  const parsed = bankDetailsSchema.safeParse(body);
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

  const problem = await verifyUploadedFile(admin, v.proof_path, BANK_PROOF_SPEC);
  if (problem) {
    return Response.json(
      { error: "Your bank proof could not be verified.", fieldErrors: { proof_path: problem } },
      { status: 400 },
    );
  }

  // One row per org (unique constraint) — upsert on organization_id.
  const { error } = await admin.from("bank_details").upsert(
    {
      organization_id: organizationId,
      account_holder_name: v.account_holder_name,
      bank_name: v.bank_name,
      account_number: v.account_number,
      ifsc_code: v.ifsc_code,
      branch_name: v.branch_name,
      proof_path: v.proof_path,
      proof_name: v.proof_name,
    },
    { onConflict: "organization_id" },
  );
  if (error) {
    return Response.json(
      { error: "Could not save your bank details. Please try again." },
      {
        status: 500,
      },
    );
  }
  return Response.json({ ok: true });
});

export const portalRoutes: Record<string, FetchHandler> = {
  "/api/portal/register": portalRegister,
  "/api/portal/register/upload-url": registerUploadUrl,
  "/api/portal/upload-url": portalUploadUrl,
  "/api/portal/phase1": portalPhase1Submit,
  "/api/portal/phase1/file-url": portalFileUrl,
  "/api/portal/bank-details": portalBankDetails,
};

/** Re-exported so the portal profile-update route (added alongside the
 * dashboard) can reuse the same field-level validation as signup. */
export { organizationProfileSchema };
