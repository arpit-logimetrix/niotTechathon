import type { FileSpec } from "@/lib/validators";

/**
 * Phase I upload sections — formats/sizes/buckets exactly as specified by the
 * client, one FileSpec per section (see validators.ts for what a FileSpec
 * drives: client-side pre-check, server-side re-check, and the storage
 * bucket's own mime/size config from the migration).
 */

export const CONCEPT_BRIEFING_SPEC: FileSpec = {
  bucket: "phase1-concept-briefing",
  extensions: ["pdf", "doc", "docx", "ppt", "pptx"],
  mimeTypes: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
  maxBytes: 10 * 1024 * 1024,
  maxLabel: "10 MB",
};

/**
 * Schematic representation: images 20 MB, video 100 MB (client spec). The
 * bucket itself is configured to the 100 MB ceiling (see migration); the
 * tighter 20 MB image cap is enforced here, per-mime, in application code.
 */
export const SCHEMATIC_IMAGE_MAX_BYTES = 20 * 1024 * 1024;
export const SCHEMATIC_VIDEO_MAX_BYTES = 100 * 1024 * 1024;
export const SCHEMATIC_SPEC: FileSpec = {
  bucket: "phase1-schematic",
  extensions: ["pdf", "jpg", "jpeg", "png", "gif", "mp4"],
  mimeTypes: ["application/pdf", "image/jpeg", "image/png", "image/gif", "video/mp4"],
  maxBytes: SCHEMATIC_VIDEO_MAX_BYTES,
  maxLabel: "100 MB (20 MB for images)",
};

export function schematicMaxBytesFor(fileName: string): number {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  return ext === "mp4" ? SCHEMATIC_VIDEO_MAX_BYTES : SCHEMATIC_IMAGE_MAX_BYTES;
}

const OFFICE_DOC_MIMES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export const FEASIBILITY_SPEC: FileSpec = {
  bucket: "phase1-feasibility",
  extensions: ["pdf", "doc", "docx"],
  mimeTypes: OFFICE_DOC_MIMES,
  maxBytes: 15 * 1024 * 1024,
  maxLabel: "15 MB",
};

export const SCALABILITY_SPEC: FileSpec = {
  bucket: "phase1-scalability",
  extensions: ["pdf", "doc", "docx"],
  mimeTypes: OFFICE_DOC_MIMES,
  maxBytes: 10 * 1024 * 1024,
  maxLabel: "10 MB",
};

export const MAX_SCHEMATIC_FILES = 10;
export const MAX_CO_APPLICANTS = 10;

/**
 * Registration documents (PAN card for everyone, Certificate of Incorporation
 * for incubation centres). Both live in the same private `registration-docs`
 * bucket and are uploaded BEFORE the account exists, via the anonymous
 * register upload endpoint. PDF or image, 10 MB.
 */
const REG_DOC_MIMES = ["application/pdf", "image/jpeg", "image/png"];

export const PAN_CARD_SPEC: FileSpec = {
  bucket: "registration-docs",
  extensions: ["pdf", "jpg", "jpeg", "png"],
  mimeTypes: REG_DOC_MIMES,
  maxBytes: 10 * 1024 * 1024,
  maxLabel: "10 MB",
};

export const INCORPORATION_SPEC: FileSpec = {
  bucket: "registration-docs",
  extensions: ["pdf", "jpg", "jpeg", "png"],
  mimeTypes: REG_DOC_MIMES,
  maxBytes: 10 * 1024 * 1024,
  maxLabel: "10 MB",
};

/** Cancelled cheque / bank proof from Stage-I winners. PDF or image, 10 MB. */
export const BANK_PROOF_SPEC: FileSpec = {
  bucket: "bank-proof",
  extensions: ["pdf", "jpg", "jpeg", "png"],
  mimeTypes: REG_DOC_MIMES,
  maxBytes: 10 * 1024 * 1024,
  maxLabel: "10 MB",
};
