import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Paperclip, CheckCircle2, Landmark } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { FieldLabel } from "@/components/form-fieldset";
import { validateFile } from "@/lib/validators";
import { BANK_PROOF_SPEC } from "@/lib/portal/file-specs";
import {
  bankDetailsSchema,
  bankDetailsDefaults,
  type BankDetailsFormValues,
} from "@/lib/portal/bank-schema";
import { cn } from "@/lib/utils";

const fieldClass =
  "border-on-dark/20 bg-on-dark/5 text-on-dark placeholder:text-on-dark/40 transition-all duration-200 focus-visible:border-secondary focus-visible:ring-2 focus-visible:ring-secondary/40 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/20";

/** Uploads the cancelled cheque / bank proof via the authenticated endpoint. */
async function uploadProof(file: File): Promise<{ path: string; name: string }> {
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
    body: JSON.stringify({
      section: "bank_proof",
      name: file.name,
      size: file.size,
      type: file.type,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    path?: string;
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.path || !data.token) throw new Error(data.error ?? "Upload failed");
  const { error } = await supabase.storage
    .from(BANK_PROOF_SPEC.bucket)
    .uploadToSignedUrl(data.path, data.token, file, { contentType: file.type || undefined });
  if (error) throw new Error(error.message);
  return { path: data.path, name: file.name };
}

/**
 * Bank-details form shown on the dashboard to Stage-I awardees (client
 * requirement: collected before prize disbursement). Prefills the text fields
 * from any saved row; the cancelled cheque must be re-attached on each save.
 */
export function BankDetailsCard() {
  const [saved, setSaved] = useState<{ proof_name: string; updated_at: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const form = useForm<BankDetailsFormValues>({
    resolver: zodResolver(bankDetailsSchema),
    mode: "onTouched",
    defaultValues: bankDetailsDefaults,
  });
  const proofName = form.watch("proof_name");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch("/api/portal/bank-details", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        bankDetails?: {
          account_holder_name: string;
          bank_name: string;
          account_number: string;
          ifsc_code: string;
          branch_name: string;
          proof_name: string;
          updated_at: string;
        } | null;
      };
      if (cancelled || !data.bankDetails) return;
      const b = data.bankDetails;
      form.reset({
        account_holder_name: b.account_holder_name,
        bank_name: b.bank_name,
        account_number: b.account_number,
        ifsc_code: b.ifsc_code,
        branch_name: b.branch_name,
        proof_path: "",
        proof_name: "",
      });
      setSaved({ proof_name: b.proof_name, updated_at: b.updated_at });
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  async function onProofSelect(file?: File) {
    if (!file) return;
    form.clearErrors("proof_path");
    const problem = validateFile(file, BANK_PROOF_SPEC);
    if (problem) {
      form.setError("proof_path", { type: "manual", message: problem });
      return;
    }
    setBusy(true);
    try {
      const { path, name } = await uploadProof(file);
      form.setValue("proof_path", path, { shouldValidate: true });
      form.setValue("proof_name", name);
    } catch (e) {
      form.setError("proof_path", {
        type: "manual",
        message: e instanceof Error ? e.message : "Upload failed. Please try again.",
      });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function onSubmit(values: BankDetailsFormValues) {
    setBusy(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      setBusy(false);
      toast.error("Session expired — sign in again.");
      return;
    }
    const res = await fetch("/api/portal/bank-details", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(values),
    });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      fieldErrors?: Record<string, string>;
    };
    if (!res.ok) {
      if (data.fieldErrors) {
        for (const [k, m] of Object.entries(data.fieldErrors)) {
          form.setError(k as keyof BankDetailsFormValues, { type: "server", message: m });
        }
      }
      toast.error(data.error ?? "Could not save your bank details.");
      return;
    }
    toast.success("Bank details saved.");
    setSaved({ proof_name: values.proof_name || "", updated_at: new Date().toISOString() });
  }

  return (
    <div className="glass-card mt-8 p-6">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-accent/10 text-accent">
          <Landmark className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-base font-semibold">Bank details for prize disbursement</h3>
          <p className="text-xs text-on-dark/60">
            Required from Stage-I awardees before the award can be released.
          </p>
        </div>
      </div>

      {saved && (
        <p className="mt-4 rounded-sm border border-accent/30 bg-accent/5 px-3 py-2 text-xs text-accent">
          Saved. A bank proof is on file{saved.proof_name ? ` (${saved.proof_name})` : ""}.
          Re-attach the cheque and save again to update.
        </p>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          <FormField
            control={form.control}
            name="account_holder_name"
            render={({ field }) => (
              <FormItem>
                <FieldLabel>Account holder name</FieldLabel>
                <FormControl>
                  <Input {...field} className={fieldClass} />
                </FormControl>
                <FormMessage className="animate-field-error" />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="bank_name"
              render={({ field }) => (
                <FormItem>
                  <FieldLabel>Bank name</FieldLabel>
                  <FormControl>
                    <Input {...field} className={fieldClass} />
                  </FormControl>
                  <FormMessage className="animate-field-error" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="branch_name"
              render={({ field }) => (
                <FormItem>
                  <FieldLabel>Branch name</FieldLabel>
                  <FormControl>
                    <Input {...field} className={fieldClass} />
                  </FormControl>
                  <FormMessage className="animate-field-error" />
                </FormItem>
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="account_number"
              render={({ field }) => (
                <FormItem>
                  <FieldLabel>Account number</FieldLabel>
                  <FormControl>
                    <Input {...field} className={fieldClass} inputMode="numeric" />
                  </FormControl>
                  <FormMessage className="animate-field-error" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="ifsc_code"
              render={({ field }) => (
                <FormItem>
                  <FieldLabel>IFSC code</FieldLabel>
                  <FormControl>
                    <Input {...field} className={fieldClass} placeholder="e.g. SBIN0001234" />
                  </FormControl>
                  <FormMessage className="animate-field-error" />
                </FormItem>
              )}
            />
          </div>

          <div>
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Cancelled cheque / bank proof
            </div>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => onProofSelect(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className={cn(
                fieldClass,
                "mt-1 flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-sm",
                proofName && "border-secondary/50",
              )}
            >
              {busy && !proofName ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-on-dark/60" />
              ) : proofName ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-secondary" />
              ) : (
                <Paperclip className="h-4 w-4 shrink-0 text-on-dark/60" />
              )}
              <span className="truncate">
                {proofName || "Attach a cancelled cheque (PDF or image, max 10 MB)"}
              </span>
            </button>
            {form.formState.errors.proof_path && (
              <p className="animate-field-error mt-1 text-xs text-destructive">
                {String(form.formState.errors.proof_path.message ?? "")}
              </p>
            )}
          </div>

          <Button
            disabled={busy}
            type="submit"
            className="h-auto bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:bg-accent/90"
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving…
              </>
            ) : (
              "Save bank details"
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}
