import { z } from "zod";

/**
 * Shared Zod validation primitives — the common logic behind every form on
 * this site (organization-schema.ts, phase1-schema.ts, phase2-schema.ts).
 * One copy of each rule, so "what counts as a valid name/email/phone/file"
 * can't quietly drift between forms. New forms should import from here rather
 * than re-declaring their own version of a name/email/phone field.
 *
 * Every field normalises as it validates (trim, whitespace-collapse, lower-
 * case emails, E.164 phones), so the value that reaches the DB is already
 * clean — parse once, store clean.
 */

// ---------------------------------------------------------------- primitives

/** Letters plus ' - . separated by single spaces. Rejects digits and symbols. */
const NAME_REGEX = /^[A-Za-z][A-Za-z.'-]*(?:[ ][A-Za-z.'-]+)*$/;

/** Free text may carry punctuation, but never markup or control characters. */
// eslint-disable-next-line no-control-regex -- rejecting control chars is the point
const UNSAFE_TEXT = /[<>{}[\]|\\^~`\x00-\x1f\x7f]/;
const HAS_LETTER_OR_DIGIT = /[A-Za-z0-9]/;

/**
 * Pragmatic strict email. Zod's .email() accepts shapes most registries reject
 * (consecutive dots, leading/trailing dots in the local part). Length caps are
 * RFC 5321: 64 for the local part, 254 overall.
 */
const EMAIL_REGEX =
  /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;

/** Collapse whitespace runs and trim — kills leading/trailing/double spaces. */
export const squish = (v: string) => v.replace(/\s+/g, " ").trim();

export const required = (label: string) => ({
  required_error: `${label} is required`,
  invalid_type_error: `${label} is required`,
});

/** A person's name. */
export function nameField(label: string) {
  return z
    .string(required(label))
    .transform(squish)
    .pipe(
      z.string().superRefine((val, ctx) => {
        const add = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
        if (val.length === 0) add(`${label} is required`);
        else if (val.length < 2) add(`${label} is too short (minimum 2 characters)`);
        else if (val.length > 100) add(`${label} is too long (maximum 100 characters)`);
        else if (/\d/.test(val)) add(`${label} can't contain numbers`);
        else if (!NAME_REGEX.test(val))
          add(`${label} can only contain letters, spaces, hyphens and apostrophes`);
      }),
    );
}

/** Email: normalised to lowercase, strictly formatted, length-capped. */
export function emailField(label: string) {
  return z
    .string(required(label))
    .transform((v) => v.trim().toLowerCase())
    .pipe(
      z.string().superRefine((val, ctx) => {
        const add = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
        if (val.length === 0) add(`${label} is required`);
        else if (val.length > 254) add(`${label} is too long`);
        else if ((val.split("@")[0] ?? "").length > 64) add(`${label} is not a valid address`);
        else if (!EMAIL_REGEX.test(val)) add(`Enter a valid ${label.toLowerCase()}`);
      }),
    );
}

/**
 * Indian mobile number, stored E.164 (+91XXXXXXXXXX).
 *
 * Formatting the user types (spaces, hyphens, brackets) is stripped before
 * validation rather than rejected — the standard enterprise affordance, and
 * the STORED value still contains digits only. Letters and other symbols are
 * rejected, the digit count is exact (10), and an optional +91/91/0 prefix is
 * accepted. Normalising here is also what makes phone dedupe reliable.
 */
export function phoneField(label: string) {
  return (
    z
      .string(required(label))
      .transform((v) => v.replace(/[\s().-]/g, "").trim())
      .pipe(
        z.string().superRefine((val, ctx) => {
          const add = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
          if (val.length === 0) return add(`${label} is required`);
          if (/[A-Za-z]/.test(val)) return add(`${label} can't contain letters`);
          if (/[^0-9+]/.test(val)) return add(`${label} can only contain digits`);
          if (!/^(?:\+?91|0)?[0-9]{10}$/.test(val))
            return add(`${label} must be exactly 10 digits (optionally prefixed with +91)`);
          if (!/^(?:\+?91|0)?[6-9]/.test(val))
            add("Enter a valid Indian mobile number — it should start with 6, 7, 8 or 9");
        }),
      )
      // BUG FIXED: a prefix-STRIP regex here (`val.replace(/^(?:\+?91|0)/, "")`)
      // corrupted any number whose own first two digits are literally "91" —
      // e.g. 9123456780 — because the regex can't tell "91 country code" from
      // "91 the start of the subscriber number" and greedily strips it either
      // way, leaving only 8 digits (e.g. "+9123456780", 11 chars, not 13).
      // The subscriber number is ALWAYS the last 10 characters regardless of
      // which prefix format was supplied, so slice(-10) is unambiguous.
      .transform((val) => `+91${val.slice(-10)}`)
  );
}

/** Free text (org/title/address names): punctuation allowed, markup is not. */
export function textField(
  label: string,
  { min = 2, max = 200 }: { min?: number; max?: number } = {},
) {
  return z
    .string(required(label))
    .transform(squish)
    .pipe(
      z.string().superRefine((val, ctx) => {
        const add = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
        if (val.length === 0) add(`${label} is required`);
        else if (val.length < min) add(`${label} must be at least ${min} characters`);
        else if (val.length > max) add(`${label} must be under ${max} characters`);
        else if (!HAS_LETTER_OR_DIGIT.test(val)) add(`${label} can't be only symbols`);
        else if (UNSAFE_TEXT.test(val)) add(`${label} contains characters that aren't allowed`);
      }),
    );
}

/** An optional free-text field — same rules as textField, but "" is allowed. */
export function optionalTextField(label: string, { max = 200 }: { max?: number } = {}) {
  return z
    .string()
    .optional()
    .default("")
    .transform((v) => squish(v ?? ""))
    .pipe(
      z.string().superRefine((val, ctx) => {
        if (val.length === 0) return;
        const add = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
        if (val.length > max) add(`${label} must be under ${max} characters`);
        else if (UNSAFE_TEXT.test(val)) add(`${label} contains characters that aren't allowed`);
      }),
    );
}

/** A required choice from a fixed list; "" (the placeholder) is rejected. */
export function choiceField(values: readonly string[], message: string) {
  return z
    .string({ required_error: message, invalid_type_error: message })
    .refine((v) => values.includes(v), { message });
}

/**
 * A declaration/consent checkbox: must be a real `true`. Deliberately NOT
 * z.coerce.boolean() — coercion runs Boolean(v), so the STRING "false" would
 * become true, letting a hand-crafted request "accept" terms it never agreed
 * to.
 */
export function mustAccept(message: string) {
  return z
    .boolean({ required_error: message, invalid_type_error: message })
    .refine((v) => v === true, {
      message,
    });
}

/** Word count, counted consistently everywhere it's validated (client, server, DB CHECK). */
export const countWords = (v: string) => (v.trim() ? v.trim().split(/\s+/).length : 0);

/** A text field bounded by WORD count (not character count) — e.g. a write-up. */
export function wordBoundedText(label: string, { min, max }: { min: number; max: number }) {
  return z
    .string(required(label))
    .transform((v) => v.trim())
    .pipe(
      z.string().superRefine((val, ctx) => {
        const add = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
        const words = countWords(val);
        if (words === 0) add(`${label} is required`);
        else if (words < min) add(`Minimum ${min} words required — ${words}/${min} so far`);
        else if (words > max) add(`Too long — ${words} words (maximum ${max})`);
      }),
    );
}

// -------------------------------------------------------------- file uploads

/**
 * Describes one upload slot: which extensions/mime types it accepts and its
 * size ceiling. Shared by the client (pre-upload check), the server (issuing
 * signed URLs), and the storage bucket itself (configured with the same caps
 * as defence in depth — see the migration). One FileSpec per section keeps
 * the 4+ Phase I upload slots (and, later, Phase II's 10) from re-deriving
 * this logic each time.
 */
export type FileSpec = {
  bucket: string;
  extensions: string[]; // lowercase, no leading dot, e.g. ["pdf", "doc"]
  mimeTypes: string[];
  maxBytes: number;
  maxLabel: string;
};

/** Strip anything path-ish/exotic from a filename, keep its (allowed) extension. */
export function safeFileName(name: string, spec: FileSpec): string {
  const base = name.replace(/\\/g, "/").split("/").pop() ?? "file";
  const dot = base.lastIndexOf(".");
  const ext = dot >= 0 ? base.slice(dot + 1).toLowerCase() : "";
  const stem = (dot >= 0 ? base.slice(0, dot) : base)
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 100);
  const safeExt = spec.extensions.includes(ext) ? ext : spec.extensions[0];
  return `${stem || "file"}.${safeExt}`;
}

/** Client-side file gate; the bucket enforces the same limits server-side. */
export function validateFile(
  file: { name: string; size: number; type: string },
  spec: FileSpec,
  { maxBytesOverride }: { maxBytesOverride?: number } = {},
): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const extOk = spec.extensions.includes(ext);
  const mimeOk = !file.type || spec.mimeTypes.includes(file.type);
  if (!extOk || !mimeOk) {
    return `Accepted formats: ${spec.extensions.map((e) => e.toUpperCase()).join(", ")}`;
  }
  if (file.size === 0) return "That file is empty — please attach a valid file";
  const cap = maxBytesOverride ?? spec.maxBytes;
  if (file.size > cap)
    return `File must be under ${maxBytesOverride ? formatBytes(cap) : spec.maxLabel}`;
  return null;
}

function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${Math.round(bytes / (1024 * 1024))} MB`
    : `${Math.round(bytes / 1024)} KB`;
}

/** Storage object path: "<uuid>/<safe-name>.<ext>". */
export function filePathRegex(spec: FileSpec): RegExp {
  const extAlt = spec.extensions.join("|");
  return new RegExp(
    `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9._-]{1,120}\\.(${extAlt})$`,
    "i",
  );
}

/** A single required-file field: the client sends only the storage path. */
export function singleFileField(spec: FileSpec, label: string) {
  const re = filePathRegex(spec);
  return z
    .string({ required_error: `Attach ${label}`, invalid_type_error: `Attach ${label}` })
    .refine((v) => re.test(v), { message: `Attach ${label}` });
}

/** A multi-file field: 1..max paths, each matching the spec's path shape. */
export function multiFileField(spec: FileSpec, label: string, { min = 1, max = 10 } = {}) {
  const re = filePathRegex(spec);
  return z
    .array(z.string().refine((v) => re.test(v), { message: `Invalid file for ${label}` }))
    .min(min, `Attach at least ${min} file${min > 1 ? "s" : ""} for ${label}`)
    .max(max, `At most ${max} files allowed for ${label}`);
}
