import { z } from "zod";
import {
  nameField,
  emailField,
  phoneField,
  textField,
  optionalTextField,
  choiceField,
  required,
  squish,
} from "@/lib/validators";
import { CATEGORY_OPTIONS, CATEGORY_VALUES } from "@/lib/sop-constants";

/**
 * Organization account registration — the applicant-portal signup form.
 * CATEGORY_OPTIONS/CATEGORY_VALUES are re-exported from sop-constants.ts
 * rather than redeclared here: they're the SAME four SOP §1 groups the client
 * confirmed twice now, and a single source of truth is the whole point.
 */
export { CATEGORY_OPTIONS as ORG_TYPE_OPTIONS };
export const ORG_TYPE_VALUES = CATEGORY_VALUES;

/**
 * States and Union Territories of India — a fixed, well-known list (not
 * something to ask the client to enumerate).
 */
export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** GST is optional; when present it must be a well-formed 15-char GSTIN. */
const gstField = z
  .string()
  .optional()
  .default("")
  .transform((v) => (v ?? "").trim().toUpperCase())
  .pipe(
    z.string().superRefine((val, ctx) => {
      if (val.length === 0) return;
      if (!GST_REGEX.test(val)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter a valid 15-character GSTIN, or leave this blank",
        });
      }
    }),
  );

/** Website is optional; when present it must be a well-formed http(s) URL. */
const websiteField = z
  .string()
  .optional()
  .default("")
  .transform((v) => (v ?? "").trim())
  .pipe(
    z.string().superRefine((val, ctx) => {
      if (val.length === 0) return;
      try {
        const u = new URL(val);
        if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error();
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Enter a valid website URL (starting with http:// or https://), or leave this blank",
        });
      }
    }),
  );

/**
 * Password: a standard enterprise-minimum policy (min 8 chars, at least one
 * letter and one digit). Not specified in the client's field list, but a
 * password is implied by "registration should create a user account/login" —
 * documented as an assumption, not silently invented.
 */
export const PASSWORD_MIN_LENGTH = 8;
function passwordField() {
  return z.string(required("Password")).superRefine((val, ctx) => {
    const add = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    if (val.length < PASSWORD_MIN_LENGTH)
      add(`Password must be at least ${PASSWORD_MIN_LENGTH} characters`);
    else if (!/[A-Za-z]/.test(val) || !/[0-9]/.test(val))
      add("Password must include at least one letter and one number");
  });
}

/**
 * Category-specific identifier formats (client requirement). Validated when
 * present; whether a given one is REQUIRED depends on org_type — see
 * refineOrgIdentifiers below. Kept in sync with the DB CHECKs in the
 * 20260728100000 migration.
 */
export const CIN_REGEX = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
export const UDYAM_REGEX = /^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/;
export const DPIIT_REGEX = /^[A-Za-z0-9-]{5,30}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

/** Optional identifier — trims + upper-cases, checks format only when present. */
function identifierField(regex: RegExp, message: string) {
  return z
    .string()
    .optional()
    .default("")
    .transform((v) => (v ?? "").trim().toUpperCase())
    .pipe(
      z.string().superRefine((val, ctx) => {
        if (val.length === 0) return;
        if (!regex.test(val)) ctx.addIssue({ code: z.ZodIssueCode.custom, message });
      }),
    );
}

/**
 * Common free-mail providers. Faculty/professor accounts must register with an
 * official institutional email, so these are rejected for that category (the
 * client asked to discourage personal emails). Not exhaustive — it's a
 * discouragement, not a security control.
 */
const PERSONAL_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.in",
  "yahoo.co.in",
  "ymail.com",
  "rocketmail.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "msn.com",
  "rediffmail.com",
  "rediff.com",
  "icloud.com",
  "me.com",
  "protonmail.com",
  "proton.me",
  "aol.com",
  "gmx.com",
  "mail.com",
  "yandex.com",
]);

export function isPersonalEmail(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  return PERSONAL_EMAIL_DOMAINS.has(domain);
}

/**
 * Cross-field requirement rules that depend on org_type (client's hard-block
 * registration requirements). Shared so both the register schema (client) and
 * the server re-parse enforce the same thing. PAN (number + card) is required
 * of everyone; the rest is per category.
 */
export function refineOrgIdentifiers(
  val: {
    org_type: string;
    email: string;
    cin: string;
    udyam_no: string;
    dpiit_no: string;
    pan_no: string;
    pan_card_path: string;
    incorporation_cert_path: string;
  },
  ctx: z.RefinementCtx,
) {
  const add = (path: string, message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });

  if (!val.pan_no) add("pan_no", "PAN number is required");
  if (!val.pan_card_path) add("pan_card_path", "Upload the organization's PAN card");

  if (val.org_type === "industry_msme" && !val.cin && !val.udyam_no) {
    add("cin", "Enter your CIN or UDYAM registration number");
    add("udyam_no", "Enter your CIN or UDYAM registration number");
  }
  if (val.org_type === "startup" && !val.dpiit_no) {
    add("dpiit_no", "DPIIT Startup recognition number is required");
  }
  if (val.org_type === "incubation_centre" && !val.incorporation_cert_path) {
    add("incorporation_cert_path", "Upload the Certificate of Incorporation");
  }
  if (val.org_type === "faculty_professor") {
    if (!val.institution_name) add("institution_name", "Institution name is required");
    if (!val.official_email) add("official_email", "Official institutional email is required");
    if (val.official_email && isPersonalEmail(val.official_email)) {
      add("official_email", "Use your official institutional email address, not a personal email");
    }
    if (!val.faculty_designation) add("faculty_designation", "Designation is required");
  }
}

/**
 * Base profile fields — no password, no honeypot. This is the exact shape
 * stored in `organizations` and re-validated server-side, so the client
 * schema (below) extends it rather than duplicating it.
 */
export const organizationProfileSchema = z.object({
  org_name: textField("Organization/Institution name", { min: 2, max: 200 }),
  org_type: choiceField(ORG_TYPE_VALUES, "Select an organization type"),
  rep_name: nameField("Authorized representative name"),
  designation: textField("Designation", { min: 2, max: 100 }),
  mobile: phoneField("Mobile number"),
  email: emailField("Email ID"),
  gst_no: gstField,
  address: textField("Organization address", { min: 5, max: 500 }),
  city: textField("City", { min: 2, max: 100 }),
  state: choiceField(INDIAN_STATES, "Select a state"),
  website: websiteField,

  // Category-specific identifiers + mandatory documents (presence enforced by
  // refineOrgIdentifiers; format enforced here + at the DB).
  cin: identifierField(CIN_REGEX, "Enter a valid 21-character CIN"),
  udyam_no: identifierField(UDYAM_REGEX, "Enter a valid UDYAM number (e.g. UDYAM-TN-01-1234567)"),
  dpiit_no: identifierField(DPIIT_REGEX, "Enter a valid DPIIT recognition number"),
  pan_no: identifierField(PAN_REGEX, "Enter a valid 10-character PAN (e.g. ABCDE1234F)"),
  pan_card_path: z.string().optional().default(""),
  pan_card_name: z.string().optional().default(""),
  incorporation_cert_path: z.string().optional().default(""),
  incorporation_cert_name: z.string().optional().default(""),
  institution_name: z.string().optional().default(""),
  official_email: z.string().optional().default(""),
  faculty_designation: z.string().optional().default(""),
});
export type OrganizationProfileValues = z.output<typeof organizationProfileSchema>;
export type OrganizationProfileFormValues = z.input<typeof organizationProfileSchema>;

/** The signup form: profile fields + password + honeypot. */
export const organizationSchema = organizationProfileSchema
  .extend({
    password: passwordField(),
    confirm_password: z.string(required("Confirm password")),
    /** Honeypot: hidden from real users, so anything here means a bot. */
    website_hp: z.string().max(0, "Invalid submission").optional().default(""),
  })
  .superRefine((val, ctx) => {
    if (val.password !== val.confirm_password) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirm_password"],
        message: "Passwords don't match",
      });
    }
    refineOrgIdentifiers(val, ctx);
  });

export type OrganizationValues = z.output<typeof organizationSchema>;
export type OrganizationFormValues = z.input<typeof organizationSchema>;

export const organizationDefaults: OrganizationFormValues = {
  org_name: "",
  org_type: "",
  rep_name: "",
  designation: "",
  mobile: "",
  email: "",
  gst_no: "",
  address: "",
  city: "",
  state: "",
  website: "",
  cin: "",
  udyam_no: "",
  dpiit_no: "",
  pan_no: "",
  pan_card_path: "",
  pan_card_name: "",
  incorporation_cert_path: "",
  incorporation_cert_name: "",
  institution_name: "",
  official_email: "",
  faculty_designation: "",
  password: "",
  confirm_password: "",
  website_hp: "",
};

/** Squish helper re-exported for the register route's login-prefill logic. */
export { squish };
