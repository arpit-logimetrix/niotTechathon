import { createFileRoute, useNavigate, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useFieldArray, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Fieldset, FieldLabel } from "@/components/form-fieldset";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, Paperclip, CheckCircle2 } from "lucide-react";
import { cn, handleGlow } from "@/lib/utils";
import { psTheme } from "@/lib/ps-theme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { validateFile, countWords, type FileSpec } from "@/lib/validators";
import {
  phase1Schema,
  phase1Defaults,
  PROBLEM_STATEMENT_OPTIONS,
  PROBLEM_STATEMENT_VALUES,
  DECLARATIONS,
  CONCEPT_SUMMARY_MAX_WORDS,
  type Phase1FormValues,
} from "@/lib/portal/phase1-schema";
import {
  CONCEPT_BRIEFING_SPEC,
  SCHEMATIC_SPEC,
  FEASIBILITY_SPEC,
  SCALABILITY_SPEC,
  MAX_CO_APPLICANTS,
  MAX_SCHEMATIC_FILES,
  schematicMaxBytesFor,
} from "@/lib/portal/file-specs";
import { ABSTRACT_MIN_WORDS, ABSTRACT_MAX_WORDS } from "@/lib/sop-constants";

export const Route = createFileRoute("/_portal/apply/$ps")({
  head: () => ({
    meta: [
      { title: "Phase I submission — Technothon 2026" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ params }) => {
    // Widen to string[] for the check — PROBLEM_STATEMENT_VALUES is a literal
    // ("ps1"|"ps2")[] via `as const`, but params.ps is a plain route string.
    if (!(PROBLEM_STATEMENT_VALUES as readonly string[]).includes(params.ps)) throw notFound();
  },
  component: ApplyPage,
});

const fieldClass =
  "transition-all duration-200 focus-visible:border-secondary focus-visible:ring-2 focus-visible:ring-secondary/40 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/20";

/** Uploads one file to a named Phase I section via a server-issued signed URL. */
async function uploadToSection(
  section: "concept_briefing" | "schematic" | "feasibility" | "scalability",
  bucket: string,
  file: File,
): Promise<{ path: string; name: string }> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Session expired — please sign in again.");

  const res = await fetch("/api/portal/upload-url", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ section, name: file.name, size: file.size, type: file.type }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    path?: string;
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.path || !data.token) throw new Error(data.error ?? "Upload failed");

  const { error } = await supabase.storage
    .from(bucket)
    .uploadToSignedUrl(data.path, data.token, file, { contentType: file.type || undefined });
  if (error) throw new Error(error.message);
  return { path: data.path, name: file.name };
}

function ApplyPage() {
  const { ps } = Route.useParams();
  const navigate = useNavigate();
  const psOption = PROBLEM_STATEMENT_OPTIONS.find((o) => o.v === ps)!;

  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(true);
  const [existingRef, setExistingRef] = useState<{ reference_no: string; version: number } | null>(
    null,
  );
  const [submissionStatus, setSubmissionStatus] = useState<string | null>(null);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});

  const form = useForm<Phase1FormValues>({
    resolver: zodResolver(phase1Schema),
    mode: "onTouched",
    defaultValues: { ...phase1Defaults, problem_statement: ps },
  });
  const {
    fields: coFields,
    append: appendCo,
    remove: removeCo,
  } = useFieldArray({
    control: form.control,
    name: "co_applicants",
  });
  const {
    fields: schematicFields,
    append: appendSchematic,
    remove: removeSchematic,
  } = useFieldArray({ control: form.control, name: "schematic_files" });

  const conceptWords = countWords(form.watch("concept_summary") ?? "");
  const innovationWords = countWords(form.watch("innovation_writeup") ?? "");

  const briefingInputRef = useRef<HTMLInputElement>(null);
  const feasibilityInputRef = useRef<HTMLInputElement>(null);
  const scalabilityInputRef = useRef<HTMLInputElement>(null);
  const schematicInputRef = useRef<HTMLInputElement>(null);

  // Prefill from an existing submission, if the org already has one for this PS.
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await supabase
        .from("phase1_submissions")
        .select("*")
        .eq("problem_statement", ps)
        .maybeSingle();
      if (cancelled || !data) {
        setLoadingExisting(false);
        return;
      }
      const row = data as Record<string, unknown>;
      form.reset({
        problem_statement: ps,
        proposal_title: row.proposal_title as string,
        lead_applicant_name: row.lead_applicant_name as string,
        co_applicants: (row.co_applicants as Phase1FormValues["co_applicants"]) ?? [],
        concept_summary: row.concept_summary as string,
        innovation_writeup: row.innovation_writeup as string,
        concept_briefing_file_path: row.concept_briefing_file_path as string,
        concept_briefing_file_name: row.concept_briefing_file_name as string,
        schematic_files: (row.schematic_files as Phase1FormValues["schematic_files"]) ?? [],
        feasibility_file_path: row.feasibility_file_path as string,
        feasibility_file_name: row.feasibility_file_name as string,
        scalability_file_path: row.scalability_file_path as string,
        scalability_file_name: row.scalability_file_name as string,
        eligible: ((row.declarations as Record<string, boolean>)?.eligible as boolean) ?? false,
        read_sop: ((row.declarations as Record<string, boolean>)?.read_sop as boolean) ?? false,
        award_terms:
          ((row.declarations as Record<string, boolean>)?.award_terms as boolean) ?? false,
        ipr_terms: ((row.declarations as Record<string, boolean>)?.ipr_terms as boolean) ?? false,
        consent_given: (row.consent_given as boolean) ?? false,
        website: "",
      });
      setExistingRef({ reference_no: row.reference_no as string, version: row.version as number });
      setSubmissionStatus(row.status as string);
      setLoadingExisting(false);
    }
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per PS on mount
  }, [ps]);

  async function handleSingleUpload(
    section: "concept_briefing" | "feasibility" | "scalability",
    spec: FileSpec,
    pathField: FieldPath<Phase1FormValues>,
    nameField: FieldPath<Phase1FormValues>,
    inputRef: React.RefObject<HTMLInputElement | null>,
    file: File | undefined,
  ) {
    form.clearErrors(pathField);
    if (!file) return;
    const problem = validateFile(file, spec);
    if (problem) {
      if (inputRef.current) inputRef.current.value = "";
      form.setError(pathField, { type: "manual", message: problem });
      return;
    }
    setUploading((u) => ({ ...u, [section]: true }));
    try {
      const { path, name } = await uploadToSection(section, spec.bucket, file);
      form.setValue(pathField, path, { shouldValidate: true });
      form.setValue(nameField, name);
    } catch (e) {
      if (inputRef.current) inputRef.current.value = "";
      form.setError(pathField, {
        type: "manual",
        message: e instanceof Error ? e.message : "Upload failed",
      });
    } finally {
      setUploading((u) => ({ ...u, [section]: false }));
    }
  }

  async function handleSchematicUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const remaining = MAX_SCHEMATIC_FILES - schematicFields.length;
    const files = Array.from(fileList).slice(0, Math.max(0, remaining));
    if (files.length < fileList.length) {
      toast.error(`Only ${MAX_SCHEMATIC_FILES} schematic files are allowed in total.`);
    }
    for (const file of files) {
      const problem = validateFile(file, SCHEMATIC_SPEC, {
        maxBytesOverride: schematicMaxBytesFor(file.name),
      });
      if (problem) {
        toast.error(`${file.name}: ${problem}`);
        continue;
      }
      setUploading((u) => ({ ...u, schematic: true }));
      try {
        const { path, name } = await uploadToSection("schematic", SCHEMATIC_SPEC.bucket, file);
        appendSchematic({ path, name });
      } catch (e) {
        toast.error(`${file.name}: ${e instanceof Error ? e.message : "Upload failed"}`);
      } finally {
        setUploading((u) => ({ ...u, schematic: false }));
      }
    }
    if (schematicInputRef.current) schematicInputRef.current.value = "";
  }

  async function onSubmit(values: Phase1FormValues) {
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Session expired — please sign in again.");
        navigate({ to: "/login" });
        return;
      }
      const res = await fetch("/api/portal/phase1", {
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
        reference_no?: string;
        version?: number;
      };
      if (!res.ok) {
        if (data.fieldErrors) {
          for (const [name, message] of Object.entries(data.fieldErrors)) {
            form.setError(name as FieldPath<Phase1FormValues>, { type: "server", message });
          }
        }
        toast.error(data.error ?? "Submission failed. Please try again.");
        setShake(true);
        return;
      }
      toast.success(
        `Proposal submitted — reference ${data.reference_no} (version ${data.version}).`,
      );
      navigate({ to: "/dashboard" });
    } catch {
      toast.error("Network error — please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function onInvalid() {
    toast.error("Please correct the highlighted fields.");
    setShake(true);
  }

  if (loadingExisting) {
    return (
      <SiteLayout>
        <DeepSection>
          <div className="mx-auto max-w-3xl px-4 py-24 text-center text-sm text-on-dark/60">
            Loading…
          </div>
        </DeepSection>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow={`Phase I — Proof of Concept · Problem Statement ${ps === "ps2" ? "II" : "I"}`}
        eyebrowClassName={psTheme(ps).text}
        title={psOption.l}
        lead={
          existingRef
            ? `You last submitted this as ${existingRef.reference_no} (version ${existingRef.version}). Resubmitting creates a new version — your previous submission is kept on file.`
            : "All fields and attachments below are mandatory unless marked optional."
        }
      />
      <DeepSection>
        <section className="relative mx-auto max-w-3xl px-4 py-14 lg:px-8">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit, onInvalid)}
              onAnimationEnd={() => setShake(false)}
              className={cn("space-y-10", shake && "animate-shake")}
              noValidate
            >
              {submissionStatus === "submitted" && (
                <div className="rounded-sm border border-accent/20 bg-accent/10 p-4">
                  <h4 className="text-sm font-semibold text-accent uppercase tracking-widest">Application Submitted</h4>
                  <p className="mt-1 text-sm text-on-dark/80">
                    Your application is currently under review and cannot be modified. If the evaluators request changes, you will be notified and this form will be unlocked.
                  </p>
                </div>
              )}
              <fieldset disabled={submissionStatus === "submitted"} className="space-y-10">
                <input
                {...form.register("website")}
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="pointer-events-none absolute left-[-9999px] h-0 w-0 opacity-0"
              />

              <Fieldset step={1} legend="Basic details">
                <FormField
                  control={form.control}
                  name="proposal_title"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Team/Proposal title</FieldLabel>
                      <FormControl>
                        <Input {...field} className={fieldClass} />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                {/*
                  Plain markup, NOT <FormItem>/<FieldLabel> — those shadcn
                  primitives call useFormField() internally, which requires an
                  enclosing <FormField>. This block is a static disabled
                  display (the PS comes from the route param, not a form
                  field), so there's no <FormField> here; using the Form
                  primitives anyway threw on every render and crashed the
                  whole route in production (verified: "This page didn't
                  load"). Same visual output via plain elements instead.
                */}
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Problem statement
                  </label>
                  <Select value={ps} disabled>
                    <SelectTrigger className={cn(fieldClass, "mt-2")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ps}>{psOption.l}</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Entering both? Submit a separate application from your dashboard for the other
                    problem statement.
                  </p>
                </div>
                <FormField
                  control={form.control}
                  name="lead_applicant_name"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Lead applicant</FieldLabel>
                      <FormControl>
                        <Input {...field} className={fieldClass} />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
              </Fieldset>

              <Fieldset
                step={2}
                legend={`Co-applicant(s) (${coFields.length}/${MAX_CO_APPLICANTS})`}
              >
                {coFields.map((member, idx) => (
                  <div
                    key={member.id}
                    className="animate-pop-in rounded-sm border border-border bg-muted/30 p-4"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        Co-applicant {idx + 1}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCo(idx)}
                        className="text-xs text-destructive transition-colors hover:underline"
                      >
                        <Trash2 className="inline h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name={`co_applicants.${idx}.name`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input placeholder="Name" {...field} className={fieldClass} />
                            </FormControl>
                            <FormMessage className="animate-field-error" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`co_applicants.${idx}.designation`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input placeholder="Designation" {...field} className={fieldClass} />
                            </FormControl>
                            <FormMessage className="animate-field-error" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`co_applicants.${idx}.organization`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input placeholder="Organization" {...field} className={fieldClass} />
                            </FormControl>
                            <FormMessage className="animate-field-error" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`co_applicants.${idx}.email`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="Email"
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
                        name={`co_applicants.${idx}.mobile`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type="tel"
                                placeholder="Mobile number"
                                {...field}
                                className={fieldClass}
                              />
                            </FormControl>
                            <FormMessage className="animate-field-error" />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                ))}
                {coFields.length < MAX_CO_APPLICANTS && (
                  <button
                    type="button"
                    onClick={() =>
                      appendCo({
                        name: "",
                        designation: "",
                        organization: "",
                        email: "",
                        mobile: "",
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-sm border border-dashed border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add a co-applicant
                  </button>
                )}
              </Fieldset>

              <Fieldset step={3} legend="Concept summary">
                <FormField
                  control={form.control}
                  name="concept_summary"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>
                        Brief concept summary (max {CONCEPT_SUMMARY_MAX_WORDS} words)
                      </FieldLabel>
                      <FormControl>
                        <Textarea rows={8} {...field} className={fieldClass} />
                      </FormControl>
                      <div className="flex items-center justify-between gap-4">
                        <FormMessage className="animate-field-error" />
                        <span
                          className={cn(
                            "ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground",
                            conceptWords > CONCEPT_SUMMARY_MAX_WORDS && "text-destructive",
                          )}
                        >
                          {conceptWords}/{CONCEPT_SUMMARY_MAX_WORDS} words
                        </span>
                      </div>
                    </FormItem>
                  )}
                />
              </Fieldset>

              <Fieldset step={4} legend="A. Concept briefing">
                <p className="text-xs text-muted-foreground">
                  Upload a concept briefing document. Accepted: PDF, DOC, DOCX, PPT/PPTX. Max{" "}
                  {CONCEPT_BRIEFING_SPEC.maxLabel}.
                </p>
                <FormField
                  control={form.control}
                  name="concept_briefing_file_path"
                  render={() => (
                    <FormItem>
                      <FormControl>
                        <input
                          ref={briefingInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx,.ppt,.pptx"
                          onChange={(e) =>
                            handleSingleUpload(
                              "concept_briefing",
                              CONCEPT_BRIEFING_SPEC,
                              "concept_briefing_file_path",
                              "concept_briefing_file_name",
                              briefingInputRef,
                              e.target.files?.[0],
                            )
                          }
                          className={cn(
                            "block w-full cursor-pointer rounded-sm border border-input bg-background text-sm text-foreground",
                            "file:mr-3 file:cursor-pointer file:border-0 file:bg-muted file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-foreground hover:file:bg-muted/70",
                            fieldClass,
                          )}
                        />
                      </FormControl>
                      <FileStatus
                        uploading={uploading.concept_briefing}
                        name={form.watch("concept_briefing_file_name")}
                      />
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
              </Fieldset>

              <Fieldset step={5} legend="B. Innovation / novelty write-up">
                <p className="text-xs text-muted-foreground">
                  {ABSTRACT_MIN_WORDS}–{ABSTRACT_MAX_WORDS} words, entered directly below — no file
                  upload for this section.
                </p>
                <FormField
                  control={form.control}
                  name="innovation_writeup"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea rows={12} {...field} className={fieldClass} />
                      </FormControl>
                      <div className="flex items-center justify-between gap-4">
                        <FormMessage className="animate-field-error" />
                        <span
                          className={cn(
                            "ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground",
                            innovationWords >= ABSTRACT_MIN_WORDS &&
                              innovationWords <= ABSTRACT_MAX_WORDS &&
                              "text-secondary",
                            innovationWords > ABSTRACT_MAX_WORDS && "text-destructive",
                          )}
                        >
                          {innovationWords}/{ABSTRACT_MIN_WORDS} words min
                        </span>
                      </div>
                    </FormItem>
                  )}
                />
              </Fieldset>

              <Fieldset step={6} legend="C. Schematic representation">
                <p className="text-xs text-muted-foreground">
                  Line diagrams, drawings or an animation. Accepted: PDF, JPG, PNG, GIF, MP4. Max 20
                  MB for images, 100 MB for video. Up to {MAX_SCHEMATIC_FILES} files.
                </p>
                <input
                  ref={schematicInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.gif,.mp4"
                  onChange={(e) => handleSchematicUpload(e.target.files)}
                  className={cn(
                    "block w-full cursor-pointer rounded-sm border border-input bg-background text-sm text-foreground",
                    "file:mr-3 file:cursor-pointer file:border-0 file:bg-muted file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-foreground hover:file:bg-muted/70",
                    fieldClass,
                  )}
                />
                {uploading.schematic && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading…
                  </p>
                )}
                {schematicFields.length > 0 && (
                  <ul className="space-y-1.5">
                    {schematicFields.map((f, idx) => (
                      <li
                        key={f.id}
                        className="flex items-center justify-between gap-2 rounded-sm border border-border bg-muted/30 px-3 py-2 text-xs"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Paperclip className="h-3.5 w-3.5 shrink-0" /> {f.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeSchematic(idx)}
                          className="shrink-0 text-destructive hover:underline"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {form.formState.errors.schematic_files?.message && (
                  <p className="animate-field-error text-xs text-destructive">
                    {form.formState.errors.schematic_files.message}
                  </p>
                )}
              </Fieldset>

              <Fieldset step={7} legend="D. Engineering feasibility">
                <p className="text-xs text-muted-foreground">
                  Upload a detailed feasibility document. Accepted: PDF, DOC, DOCX. Max{" "}
                  {FEASIBILITY_SPEC.maxLabel}.
                </p>
                <FormField
                  control={form.control}
                  name="feasibility_file_path"
                  render={() => (
                    <FormItem>
                      <FormControl>
                        <input
                          ref={feasibilityInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={(e) =>
                            handleSingleUpload(
                              "feasibility",
                              FEASIBILITY_SPEC,
                              "feasibility_file_path",
                              "feasibility_file_name",
                              feasibilityInputRef,
                              e.target.files?.[0],
                            )
                          }
                          className={cn(
                            "block w-full cursor-pointer rounded-sm border border-input bg-background text-sm text-foreground",
                            "file:mr-3 file:cursor-pointer file:border-0 file:bg-muted file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-foreground hover:file:bg-muted/70",
                            fieldClass,
                          )}
                        />
                      </FormControl>
                      <FileStatus
                        uploading={uploading.feasibility}
                        name={form.watch("feasibility_file_name")}
                      />
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
              </Fieldset>

              <Fieldset step={8} legend="E. Scalability">
                <p className="text-xs text-muted-foreground">
                  Upload a supporting document. Accepted: PDF, DOC, DOCX. Max{" "}
                  {SCALABILITY_SPEC.maxLabel}.
                </p>
                <FormField
                  control={form.control}
                  name="scalability_file_path"
                  render={() => (
                    <FormItem>
                      <FormControl>
                        <input
                          ref={scalabilityInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={(e) =>
                            handleSingleUpload(
                              "scalability",
                              SCALABILITY_SPEC,
                              "scalability_file_path",
                              "scalability_file_name",
                              scalabilityInputRef,
                              e.target.files?.[0],
                            )
                          }
                          className={cn(
                            "block w-full cursor-pointer rounded-sm border border-input bg-background text-sm text-foreground",
                            "file:mr-3 file:cursor-pointer file:border-0 file:bg-muted file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-foreground hover:file:bg-muted/70",
                            fieldClass,
                          )}
                        />
                      </FormControl>
                      <FileStatus
                        uploading={uploading.scalability}
                        name={form.watch("scalability_file_name")}
                      />
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
              </Fieldset>

              <Fieldset step={9} legend="Declaration">
                {DECLARATIONS.map((d) => (
                  <FormField
                    key={d.key}
                    control={form.control}
                    name={d.key}
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-start gap-3">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="mt-0.5 shrink-0 transition-transform data-[state=checked]:scale-110"
                            />
                          </FormControl>
                          <span
                            className="cursor-pointer text-sm text-foreground"
                            onClick={() => field.onChange(!field.value)}
                          >
                            {d.label}
                          </span>
                        </div>
                        <FormMessage className="animate-field-error mt-1" />
                      </FormItem>
                    )}
                  />
                ))}
                <FormField
                  control={form.control}
                  name="consent_given"
                  render={({ field }) => (
                    <FormItem className="border-t border-border pt-4">
                      <div className="flex items-start gap-3">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className="mt-0.5 shrink-0 transition-transform data-[state=checked]:scale-110"
                          />
                        </FormControl>
                        <span
                          className="cursor-pointer text-sm text-foreground"
                          onClick={() => field.onChange(!field.value)}
                        >
                          I consent to the processing of this data solely for the purposes of the
                          Technothon 2026, in accordance with the Digital Personal Data Protection
                          Act, 2023.
                        </span>
                      </div>
                      <FormMessage className="animate-field-error mt-1" />
                    </FormItem>
                  )}
                />
              </Fieldset>

              {submissionStatus !== "submitted" && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      disabled={loading || Object.values(uploading).some(Boolean)}
                      type="button"
                      onMouseMove={handleGlow}
                      className="btn-glow h-auto w-full bg-accent px-6 py-3.5 text-sm font-semibold text-accent-foreground shadow-sm hover:bg-accent/90 sm:w-auto"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
                        </>
                      ) : existingRef ? (
                        "Resubmit proposal"
                      ) : (
                        "Submit proposal"
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Finalize Submission?</AlertDialogTitle>
                      <AlertDialogDescription>
                        You are about to submit your proposal. Once submitted, these changes cannot be undone and your application will be locked for review. Are you sure you want to proceed?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={form.handleSubmit(onSubmit, onInvalid)}
                      >
                        Confirm Submission
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
              </fieldset>
            </form>
          </Form>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}

function FileStatus({ uploading, name }: { uploading?: boolean; name?: string }) {
  if (uploading) {
    return (
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading…
      </p>
    );
  }
  if (name) {
    return (
      <p className="flex items-center gap-1.5 text-xs text-secondary">
        <CheckCircle2 className="h-3.5 w-3.5" /> {name}
      </p>
    );
  }
  return null;
}
