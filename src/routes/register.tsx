import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useForm, type FieldPath, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Fieldset, FieldLabel } from "@/components/form-fieldset";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Paperclip, CheckCircle2 } from "lucide-react";
import { cn, handleGlow } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import {
  organizationSchema,
  organizationDefaults,
  ORG_TYPE_OPTIONS,
  INDIAN_STATES,
  PASSWORD_MIN_LENGTH,
  type OrganizationFormValues,
} from "@/lib/portal/organization-schema";
import { PAN_CARD_SPEC, INCORPORATION_SPEC } from "@/lib/portal/file-specs";
import { validateFile, type FileSpec } from "@/lib/validators";

/**
 * Uploads a registration document (PAN card / incorporation certificate) to
 * the private registration-docs bucket via the ANONYMOUS register upload
 * endpoint — the account doesn't exist yet at this point. Returns the stored
 * path + original filename.
 */
async function uploadRegDoc(
  section: "pan_card" | "incorporation_cert",
  file: File,
): Promise<{ path: string; name: string }> {
  const res = await fetch("/api/portal/register/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ section, name: file.name, size: file.size, type: file.type }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    path?: string;
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.path || !data.token) throw new Error(data.error ?? "Upload failed");
  const { error } = await supabase.storage
    .from(PAN_CARD_SPEC.bucket)
    .uploadToSignedUrl(data.path, data.token, file, { contentType: file.type || undefined });
  if (error) throw new Error(error.message);
  return { path: data.path, name: file.name };
}

/**
 * Organization account registration — the applicant-portal signup, replacing
 * the earlier anonymous one-shot Stage-I form. Same URL (/register) the site
 * nav already links to, so no nav changes were needed; only the page content
 * changed. See /login, /dashboard, /apply/$ps for the rest of the portal.
 */
export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create your account — Technothon 2026" },
      {
        name: "description",
        content: "Register your organization to submit a Phase I proposal for the Technothon 2026.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RegisterPage,
});

const fieldClass =
  "transition-all duration-200 focus-visible:border-secondary focus-visible:ring-2 focus-visible:ring-secondary/40 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/20";

/** A required-document upload row for the registration form (PAN, incorporation). */
function DocUpload({
  form,
  section,
  spec,
  pathField,
  nameField,
  label,
  help,
}: {
  form: UseFormReturn<OrganizationFormValues>;
  section: "pan_card" | "incorporation_cert";
  spec: FileSpec;
  pathField: FieldPath<OrganizationFormValues>;
  nameField: FieldPath<OrganizationFormValues>;
  label: string;
  help: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const currentName = (form.watch(nameField) as string) || "";
  const error = form.formState.errors[pathField as keyof typeof form.formState.errors];

  async function onSelect(file?: File) {
    if (!file) return;
    form.clearErrors(pathField);
    const problem = validateFile(file, spec);
    if (problem) {
      form.setError(pathField, { type: "manual", message: problem });
      return;
    }
    setBusy(true);
    try {
      const { path, name } = await uploadRegDoc(section, file);
      form.setValue(pathField, path, { shouldValidate: true });
      form.setValue(nameField, name);
    } catch (e) {
      form.setError(pathField, {
        type: "manual",
        message: e instanceof Error ? e.message : "Upload failed. Please try again.",
      });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </label>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        className="hidden"
        onChange={(e) => onSelect(e.target.files?.[0])}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className={cn(
          fieldClass,
          "mt-1 flex w-full items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-left text-sm hover:bg-muted/40",
          currentName && "border-secondary/50 text-foreground",
        )}
      >
        {busy ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
        ) : currentName ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-secondary" />
        ) : (
          <Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
        <span className="truncate">
          {busy ? "Uploading…" : currentName || "Choose a file (PDF or image, max 10 MB)"}
        </span>
      </button>
      <p className="mt-1 text-xs text-muted-foreground">{help}</p>
      {error && (
        <p className="animate-field-error mt-1 text-xs text-destructive">
          {String(error.message ?? "")}
        </p>
      )}
    </div>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const form = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationSchema),
    mode: "onTouched",
    defaultValues: organizationDefaults,
  });
  const orgType = form.watch("org_type");

  async function onSubmit(values: OrganizationFormValues) {
    setLoading(true);
    try {
      const res = await fetch("/api/portal/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: Record<string, string>;
      };
      if (!res.ok) {
        if (data.fieldErrors) {
          for (const [name, message] of Object.entries(data.fieldErrors)) {
            form.setError(name as FieldPath<OrganizationFormValues>, { type: "server", message });
          }
        }
        toast.error(data.error ?? "Registration failed. Please try again.");
        setShake(true);
        return;
      }

      // Account + profile created server-side; sign in now to get a session.
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (signInError) {
        toast.success("Account created. Please sign in.");
        navigate({ to: "/login" });
        return;
      }
      toast.success("Account created.");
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

  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow="Registration"
        title="Create your organization account"
        lead="One account lets you submit a Phase I proposal for either or both problem statements, track status, and access Phase II when eligible."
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
              {/* Honeypot */}
              <input
                {...form.register("website_hp")}
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="pointer-events-none absolute left-[-9999px] h-0 w-0 opacity-0"
              />

              <Fieldset step={1} legend="Organization details">
                <FormField
                  control={form.control}
                  name="org_name"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Organization/Institution name</FieldLabel>
                      <FormControl>
                        <Input {...field} className={fieldClass} />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="org_type"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Organization type</FieldLabel>
                      <Select onValueChange={field.onChange} value={field.value || undefined}>
                        <FormControl>
                          <SelectTrigger className={fieldClass}>
                            <SelectValue placeholder="Select an organization type…" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ORG_TYPE_OPTIONS.map((o) => (
                            <SelectItem key={o.v} value={o.v}>
                              {o.l}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="gst_no"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>GST No. (optional)</FieldLabel>
                      <FormControl>
                        <Input
                          {...field}
                          className={fieldClass}
                          placeholder="e.g. 29ABCDE1234F1Z5"
                        />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Website URL (optional)</FieldLabel>
                      <FormControl>
                        <Input {...field} className={fieldClass} placeholder="https://" />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Organization address</FieldLabel>
                      <FormControl>
                        <Textarea rows={3} {...field} className={fieldClass} />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FieldLabel>City</FieldLabel>
                        <FormControl>
                          <Input {...field} className={fieldClass} />
                        </FormControl>
                        <FormMessage className="animate-field-error" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FieldLabel>State</FieldLabel>
                        <Select onValueChange={field.onChange} value={field.value || undefined}>
                          <FormControl>
                            <SelectTrigger className={fieldClass}>
                              <SelectValue placeholder="Select a state…" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="max-h-72">
                            {INDIAN_STATES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage className="animate-field-error" />
                      </FormItem>
                    )}
                  />
                </div>
              </Fieldset>

              <Fieldset step={2} legend="Authorized representative">
                <FormField
                  control={form.control}
                  name="rep_name"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Authorized representative name</FieldLabel>
                      <FormControl>
                        <Input {...field} className={fieldClass} />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="designation"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Designation</FieldLabel>
                      <FormControl>
                        <Input {...field} className={fieldClass} />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="mobile"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Mobile number</FieldLabel>
                      <FormControl>
                        <Input type="tel" {...field} className={fieldClass} />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Email ID</FieldLabel>
                      <FormControl>
                        <Input type="email" {...field} className={fieldClass} />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
              </Fieldset>

              <Fieldset step={3} legend="Eligibility identifiers & documents">
                <p className="text-xs text-muted-foreground">
                  Fields below depend on your organization type. All are mandatory — registration
                  cannot be completed until they are provided.
                </p>

                {!orgType && (
                  <p className="rounded-sm border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                    Select an organization type in step 1 to see the identifiers required for your
                    category.
                  </p>
                )}

                {orgType === "industry_msme" && (
                  <div className="space-y-4">
                    <p className="text-xs text-muted-foreground">
                      Provide at least one of CIN or UDYAM registration number.
                    </p>
                    <FormField
                      control={form.control}
                      name="cin"
                      render={({ field }) => (
                        <FormItem>
                          <FieldLabel>CIN (Corporate Identification Number)</FieldLabel>
                          <FormControl>
                            <Input
                              {...field}
                              className={fieldClass}
                              placeholder="e.g. L12345TN2020PLC123456"
                            />
                          </FormControl>
                          <FormMessage className="animate-field-error" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="udyam_no"
                      render={({ field }) => (
                        <FormItem>
                          <FieldLabel>UDYAM registration number</FieldLabel>
                          <FormControl>
                            <Input
                              {...field}
                              className={fieldClass}
                              placeholder="e.g. UDYAM-TN-01-1234567"
                            />
                          </FormControl>
                          <FormMessage className="animate-field-error" />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {orgType === "startup" && (
                  <FormField
                    control={form.control}
                    name="dpiit_no"
                    render={({ field }) => (
                      <FormItem>
                        <FieldLabel>DPIIT Startup recognition number</FieldLabel>
                        <FormControl>
                          <Input {...field} className={fieldClass} placeholder="e.g. DIPP123456" />
                        </FormControl>
                        <FormMessage className="animate-field-error" />
                      </FormItem>
                    )}
                  />
                )}

                {orgType === "incubation_centre" && (
                  <DocUpload
                    form={form}
                    section="incorporation_cert"
                    spec={INCORPORATION_SPEC}
                    pathField="incorporation_cert_path"
                    nameField="incorporation_cert_name"
                    label="Certificate of Incorporation"
                    help="Required for incubation centres. PDF or image, max 10 MB."
                  />
                )}

                {orgType === "faculty_professor" && (
                  <div className="space-y-4">
                    <p className="rounded-sm border border-secondary/30 bg-secondary/5 px-3 py-2 text-sm text-foreground">
                      Please provide your institutional details below. Note that personal emails
                      such as Gmail or Yahoo are not accepted for faculty accounts.
                    </p>
                    <FormField
                      control={form.control}
                      name="institution_name"
                      render={({ field }) => (
                        <FormItem>
                          <FieldLabel>Institution Name</FieldLabel>
                          <FormControl>
                            <Input {...field} className={fieldClass} />
                          </FormControl>
                          <FormMessage className="animate-field-error" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="official_email"
                      render={({ field }) => (
                        <FormItem>
                          <FieldLabel>Official Institutional Email ID</FieldLabel>
                          <FormControl>
                            <Input type="email" {...field} className={fieldClass} />
                          </FormControl>
                          <FormMessage className="animate-field-error" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="faculty_designation"
                      render={({ field }) => (
                        <FormItem>
                          <FieldLabel>Designation</FieldLabel>
                          <FormControl>
                            <Input {...field} className={fieldClass} />
                          </FormControl>
                          <FormMessage className="animate-field-error" />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {orgType && (
                  <>
                    <FormField
                      control={form.control}
                      name="pan_no"
                      render={({ field }) => (
                        <FormItem>
                          <FieldLabel>PAN of the organization</FieldLabel>
                          <FormControl>
                            <Input
                              {...field}
                              className={fieldClass}
                              placeholder="e.g. ABCDE1234F"
                            />
                          </FormControl>
                          <FormMessage className="animate-field-error" />
                        </FormItem>
                      )}
                    />
                    <DocUpload
                      form={form}
                      section="pan_card"
                      spec={PAN_CARD_SPEC}
                      pathField="pan_card_path"
                      nameField="pan_card_name"
                      label="PAN card"
                      help="Required for all applicants. PDF or image, max 10 MB."
                    />
                  </>
                )}
              </Fieldset>

              <Fieldset step={4} legend="Set a password">
                <p className="text-xs text-muted-foreground">
                  At least {PASSWORD_MIN_LENGTH} characters, including a letter and a number.
                </p>
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Password</FieldLabel>
                      <FormControl>
                        <Input
                          type="password"
                          autoComplete="new-password"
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
                  name="confirm_password"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel>Confirm password</FieldLabel>
                      <FormControl>
                        <Input
                          type="password"
                          autoComplete="new-password"
                          {...field}
                          className={fieldClass}
                        />
                      </FormControl>
                      <FormMessage className="animate-field-error" />
                    </FormItem>
                  )}
                />
              </Fieldset>

              <Button
                disabled={loading}
                type="submit"
                onMouseMove={handleGlow}
                className="btn-glow h-auto w-full bg-accent px-6 py-3.5 text-sm font-semibold text-accent-foreground shadow-sm hover:bg-accent/90 sm:w-auto"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Creating account…
                  </>
                ) : (
                  "Create account"
                )}
              </Button>
              <p className="text-xs text-muted-foreground">
                Already have an account?{" "}
                <Link to="/login" className="font-semibold text-secondary hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          </Form>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
