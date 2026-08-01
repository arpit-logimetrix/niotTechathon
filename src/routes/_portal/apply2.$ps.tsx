import { createFileRoute, useNavigate, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Fieldset, FieldLabel } from "@/components/form-fieldset";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, CheckCircle2 } from "lucide-react";
import { cn, handleGlow } from "@/lib/utils";
import { psTheme } from "@/lib/ps-theme";
import { Button } from "@/components/ui/button";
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
import { validateFile, type FileSpec } from "@/lib/validators";
import { phase2Schema, phase2Defaults, type Phase2FormValues } from "@/lib/portal/phase2-schema";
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
  TRL_OPTIONS,
} from "@/lib/portal/phase2-file-specs";
import { PROBLEM_STATEMENT_OPTIONS, PROBLEM_STATEMENT_VALUES } from "@/lib/portal/phase1-schema";

export const Route = createFileRoute("/_portal/apply2/$ps")({
  head: () => ({
    meta: [{ title: "Phase II — DPR Submission" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ params }) => {
    if (!(PROBLEM_STATEMENT_VALUES as readonly string[]).includes(params.ps)) throw notFound();
  },
  component: Apply2Page,
});

const fieldClass =
  "transition-all duration-200 focus-visible:border-secondary focus-visible:ring-2 focus-visible:ring-secondary/40 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/20";

type SectionKey =
  | "detailed_intro"
  | "innovation_description"
  | "methodology"
  | "simulations"
  | "drawings"
  | "lab_demo"
  | "timeline"
  | "trl_support"
  | "presentation"
  | "final_dpr";

const SECTIONS: Array<{
  key: SectionKey;
  legend: string;
  spec: FileSpec;
  pathField: FieldPath<Phase2FormValues>;
  nameField: FieldPath<Phase2FormValues>;
  accept: string;
}> = [
  {
    key: "detailed_intro",
    legend: "1. Detailed introduction of concept / novelty",
    spec: DETAILED_INTRO_SPEC,
    pathField: "detailed_intro_file_path",
    nameField: "detailed_intro_file_name",
    accept: ".pdf,.doc,.docx",
  },
  {
    key: "innovation_description",
    legend: "2. Detailed description of innovation",
    spec: INNOVATION_DESCRIPTION_SPEC,
    pathField: "innovation_description_file_path",
    nameField: "innovation_description_file_name",
    accept: ".pdf,.doc,.docx",
  },
  {
    key: "methodology",
    legend: "3. Methodology / flow chart",
    spec: METHODOLOGY_SPEC,
    pathField: "methodology_file_path",
    nameField: "methodology_file_name",
    accept: ".pdf,.ppt,.pptx,.jpg,.jpeg,.png",
  },
  {
    key: "simulations",
    legend: "4. Simulations / analysis / calculations",
    spec: SIMULATIONS_SPEC,
    pathField: "simulations_file_path",
    nameField: "simulations_file_name",
    accept: ".pdf,.xls,.xlsx,.zip",
  },
  {
    key: "drawings",
    legend: "5. 2D / 3D drawings",
    spec: DRAWINGS_SPEC,
    pathField: "drawings_file_path",
    nameField: "drawings_file_name",
    accept: ".dwg,.step,.stp,.pdf,.zip",
  },
  {
    key: "lab_demo",
    legend: "6. Lab scale demonstration",
    spec: LAB_DEMO_SPEC,
    pathField: "lab_demo_file_path",
    nameField: "lab_demo_file_name",
    accept: ".mp4,.mov,.avi",
  },
  {
    key: "timeline",
    legend: "7. Estimated timeline",
    spec: TIMELINE_SPEC,
    pathField: "timeline_file_path",
    nameField: "timeline_file_name",
    accept: ".pdf,.xlsx,.pptx",
  },
  {
    key: "trl_support",
    legend: "8b. TRL supporting document",
    spec: TRL_SUPPORT_SPEC,
    pathField: "trl_support_file_path",
    nameField: "trl_support_file_name",
    accept: ".pdf",
  },
  {
    key: "presentation",
    legend: "9. DPR presentation",
    spec: PRESENTATION_SPEC,
    pathField: "presentation_file_path",
    nameField: "presentation_file_name",
    accept: ".ppt,.pptx,.pdf",
  },
  {
    key: "final_dpr",
    legend: "10. Final DPR document (mandatory, PDF only)",
    spec: FINAL_DPR_SPEC,
    pathField: "final_dpr_file_path",
    nameField: "final_dpr_file_name",
    accept: ".pdf",
  },
];

async function uploadToSection(section: SectionKey, bucket: string, file: File) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Session expired — please sign in again.");
  const res = await fetch("/api/portal/phase2/upload-url", {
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

function Apply2Page() {
  const { ps } = Route.useParams();
  const navigate = useNavigate();
  const psOption = PROBLEM_STATEMENT_OPTIONS.find((o) => o.v === ps)!;

  const [gateChecked, setGateChecked] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [existingRef, setExistingRef] = useState<{ reference_no: string; version: number } | null>(
    null,
  );
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const form = useForm<Phase2FormValues>({
    resolver: zodResolver(phase2Schema),
    mode: "onTouched",
    defaultValues: phase2Defaults,
  });

  // Gate + prefill: only Stage-I awardees for this PS may be here. RLS
  // already scopes phase1_submissions to the caller's own rows, so a lookup
  // miss / is_stage1_awardee=false simply means "not eligible yet."
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: p1 } = await supabase
        .from("phase1_submissions")
        .select("is_stage1_awardee")
        .eq("problem_statement", ps)
        .maybeSingle();
      if (cancelled) return;
      if (!p1 || !(p1 as { is_stage1_awardee: boolean }).is_stage1_awardee) {
        setAllowed(false);
        setGateChecked(true);
        return;
      }
      setAllowed(true);

      const { data: existing } = await supabase
        .from("phase2_submissions")
        .select("*")
        .eq("problem_statement", ps)
        .maybeSingle();
      if (existing) {
        const row = existing as Record<string, unknown>;
        form.reset({
          detailed_intro_file_path: row.detailed_intro_file_path as string,
          detailed_intro_file_name: row.detailed_intro_file_name as string,
          innovation_description_file_path: row.innovation_description_file_path as string,
          innovation_description_file_name: row.innovation_description_file_name as string,
          methodology_file_path: row.methodology_file_path as string,
          methodology_file_name: row.methodology_file_name as string,
          simulations_file_path: row.simulations_file_path as string,
          simulations_file_name: row.simulations_file_name as string,
          drawings_file_path: row.drawings_file_path as string,
          drawings_file_name: row.drawings_file_name as string,
          lab_demo_file_path: row.lab_demo_file_path as string,
          lab_demo_file_name: row.lab_demo_file_name as string,
          timeline_file_path: row.timeline_file_path as string,
          timeline_file_name: row.timeline_file_name as string,
          trl_level: row.trl_level as string,
          trl_support_file_path: row.trl_support_file_path as string,
          trl_support_file_name: row.trl_support_file_name as string,
          presentation_file_path: row.presentation_file_path as string,
          presentation_file_name: row.presentation_file_name as string,
          final_dpr_file_path: row.final_dpr_file_path as string,
          final_dpr_file_name: row.final_dpr_file_name as string,
        });
        setExistingRef({
          reference_no: row.reference_no as string,
          version: row.version as number,
        });
      }
      setGateChecked(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per PS on mount
  }, [ps]);

  async function handleUpload(section: (typeof SECTIONS)[number], file: File | undefined) {
    form.clearErrors(section.pathField);
    if (!file) return;
    const problem = validateFile(file, section.spec);
    if (problem) {
      const el = inputRefs.current[section.key];
      if (el) el.value = "";
      form.setError(section.pathField, { type: "manual", message: problem });
      return;
    }
    setUploading((u) => ({ ...u, [section.key]: true }));
    try {
      const { path, name } = await uploadToSection(section.key, section.spec.bucket, file);
      form.setValue(section.pathField, path, { shouldValidate: true });
      form.setValue(section.nameField, name);
    } catch (e) {
      const el = inputRefs.current[section.key];
      if (el) el.value = "";
      form.setError(section.pathField, {
        type: "manual",
        message: e instanceof Error ? e.message : "Upload failed",
      });
    } finally {
      setUploading((u) => ({ ...u, [section.key]: false }));
    }
  }

  async function onSubmit(values: Phase2FormValues) {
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
      const res = await fetch(`/api/portal/phase2?ps=${ps}`, {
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
            form.setError(name as FieldPath<Phase2FormValues>, { type: "server", message });
          }
        }
        toast.error(data.error ?? "Submission failed. Please try again.");
        setShake(true);
        return;
      }
      toast.success(`DPR submitted — reference ${data.reference_no} (version ${data.version}).`);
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

  if (!gateChecked) {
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

  if (!allowed) {
    return (
      <SiteLayout>
        <PageHeader
          flush
          eyebrow="Phase II — DPR"
          title="Not yet available"
          lead="Phase II access is granted only to organisations selected as Stage-I awardees for this problem statement."
        />
        <DeepSection>
          <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-on-dark/70">
            If you believe this is an error, please contact the organising committee.
          </div>
        </DeepSection>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow={`Phase II — Detailed Project Report · Problem Statement ${ps === "ps2" ? "II" : "I"}`}
        eyebrowClassName={psTheme(ps).text}
        title={psOption.l}
        lead={
          existingRef
            ? `You last submitted this DPR as ${existingRef.reference_no} (version ${existingRef.version}). Resubmitting creates a new version.`
            : "All 10 sections below are mandatory."
        }
      />
      <DeepSection>
        <section className="relative mx-auto max-w-3xl px-4 py-14 lg:px-8">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit, onInvalid)}
              onAnimationEnd={() => setShake(false)}
              className={cn("space-y-8", shake && "animate-shake")}
              noValidate
            >
              {SECTIONS.map((section, i) => (
                <Fieldset
                  key={section.key}
                  step={i + 1}
                  legend={
                    section.key === "trl_support"
                      ? "8. Technology Readiness Level (TRL)"
                      : section.legend
                  }
                >
                  {section.key === "trl_support" && (
                    <FormField
                      control={form.control}
                      name="trl_level"
                      render={({ field }) => (
                        <FormItem>
                          <FieldLabel>TRL level</FieldLabel>
                          <Select onValueChange={field.onChange} value={field.value || undefined}>
                            <FormControl>
                              <SelectTrigger className={fieldClass}>
                                <SelectValue placeholder="Select a TRL…" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {TRL_OPTIONS.map((t) => (
                                <SelectItem key={t} value={t}>
                                  {t}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage className="animate-field-error" />
                        </FormItem>
                      )}
                    />
                  )}
                  {/* Plain markup, not <FieldLabel> — this sits outside any
                      <FormField>, and FieldLabel (like the standalone one
                      that crashed /apply/$ps) throws without that context. */}
                  <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {section.key === "trl_support" ? "Supporting document" : "Document"}
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Accepted: {section.spec.extensions.map((e) => e.toUpperCase()).join(", ")}. Max{" "}
                    {section.spec.maxLabel}.
                  </p>
                  <FormField
                    control={form.control}
                    name={section.pathField}
                    render={() => (
                      <FormItem>
                        <FormControl>
                          <input
                            ref={(el) => {
                              inputRefs.current[section.key] = el;
                            }}
                            type="file"
                            accept={section.accept}
                            onChange={(e) => handleUpload(section, e.target.files?.[0])}
                            className={cn(
                              "block w-full cursor-pointer rounded-sm border border-input bg-background text-sm text-foreground",
                              "file:mr-3 file:cursor-pointer file:border-0 file:bg-muted file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-foreground hover:file:bg-muted/70",
                              fieldClass,
                            )}
                          />
                        </FormControl>
                        {uploading[section.key] ? (
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading…
                          </p>
                        ) : (
                          form.watch(section.nameField) && (
                            <p className="flex items-center gap-1.5 text-xs text-secondary">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {String(form.watch(section.nameField))}
                            </p>
                          )
                        )}
                        <FormMessage className="animate-field-error" />
                      </FormItem>
                    )}
                  />
                </Fieldset>
              ))}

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
                      "Resubmit DPR"
                    ) : (
                      "Submit DPR"
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Finalize Submission?</AlertDialogTitle>
                    <AlertDialogDescription>
                      You are about to submit your DPR. Once submitted, these changes cannot be undone and your application will be locked for review. Are you sure you want to proceed?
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
            </form>
          </Form>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
