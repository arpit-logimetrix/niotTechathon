import { z } from "zod";
import { textField, required } from "@/lib/validators";
import { BANK_PROOF_SPEC } from "@/lib/portal/file-specs";
import { singleFileField } from "@/lib/validators";

/**
 * Bank details collected from Stage-I winners before prize disbursement
 * (client requirement). Shared by the dashboard form (client) and the
 * /api/portal/bank-details endpoint (server re-parse). The awardee gate is
 * enforced in the endpoint, not here.
 *
 * IFSC is the RBI format: 4 letters, a mandatory 0, then 6 alphanumerics.
 * Account numbers vary 9–18 digits across Indian banks.
 */
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_REGEX = /^[0-9]{9,18}$/;

export const bankDetailsSchema = z.object({
  account_holder_name: textField("Account holder name", { min: 2, max: 120 }),
  bank_name: textField("Bank name", { min: 2, max: 120 }),
  account_number: z
    .string(required("Account number"))
    .transform((v) => v.replace(/\s+/g, ""))
    .pipe(z.string().regex(ACCOUNT_REGEX, "Enter a valid account number (9–18 digits)")),
  ifsc_code: z
    .string(required("IFSC code"))
    .transform((v) => v.trim().toUpperCase())
    .pipe(z.string().regex(IFSC_REGEX, "Enter a valid IFSC code (e.g. SBIN0001234)")),
  branch_name: textField("Branch name", { min: 2, max: 120 }),
  proof_path: singleFileField(BANK_PROOF_SPEC, "a cancelled cheque or bank proof"),
  proof_name: z.string().min(1).max(140),
});

export type BankDetailsValues = z.output<typeof bankDetailsSchema>;
export type BankDetailsFormValues = z.input<typeof bankDetailsSchema>;

export const bankDetailsDefaults: BankDetailsFormValues = {
  account_holder_name: "",
  bank_name: "",
  account_number: "",
  ifsc_code: "",
  branch_name: "",
  proof_path: "",
  proof_name: "",
};
