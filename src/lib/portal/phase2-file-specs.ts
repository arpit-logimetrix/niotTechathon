import type { FileSpec } from "@/lib/validators";

/**
 * Phase II (DPR) upload sections — formats/sizes/buckets exactly as specified
 * by the client. See file-specs.ts for the Phase I equivalents and the
 * FileSpec contract.
 *
 * CAD (DWG/STEP/STP) and some video containers (MOV/AVI) don't have a single
 * mime type every browser/OS sends reliably — 'application/octet-stream' is
 * accepted as a fallback on the two buckets where that applies (drawings,
 * lab-demo); extension is still the authoritative check either way.
 */

const OFFICE_DOC_MIMES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export const DETAILED_INTRO_SPEC: FileSpec = {
  bucket: "phase2-detailed-intro",
  extensions: ["pdf", "doc", "docx"],
  mimeTypes: OFFICE_DOC_MIMES,
  maxBytes: 20 * 1024 * 1024,
  maxLabel: "20 MB",
};

export const INNOVATION_DESCRIPTION_SPEC: FileSpec = {
  bucket: "phase2-innovation-description",
  extensions: ["pdf", "doc", "docx"],
  mimeTypes: OFFICE_DOC_MIMES,
  maxBytes: 20 * 1024 * 1024,
  maxLabel: "20 MB",
};

export const METHODOLOGY_SPEC: FileSpec = {
  bucket: "phase2-methodology",
  extensions: ["pdf", "ppt", "pptx", "jpg", "jpeg", "png"],
  mimeTypes: [
    "application/pdf",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "image/jpeg",
    "image/png",
  ],
  maxBytes: 20 * 1024 * 1024,
  maxLabel: "20 MB",
};

export const SIMULATIONS_SPEC: FileSpec = {
  bucket: "phase2-simulations",
  extensions: ["pdf", "xls", "xlsx", "zip"],
  mimeTypes: [
    "application/pdf",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/zip",
    "application/x-zip-compressed",
  ],
  maxBytes: 50 * 1024 * 1024,
  maxLabel: "50 MB",
};

export const DRAWINGS_SPEC: FileSpec = {
  bucket: "phase2-drawings",
  extensions: ["dwg", "step", "stp", "pdf", "zip"],
  mimeTypes: [
    "application/pdf",
    "application/zip",
    "application/x-zip-compressed",
    "application/octet-stream",
  ],
  maxBytes: 100 * 1024 * 1024,
  maxLabel: "100 MB",
};

export const LAB_DEMO_SPEC: FileSpec = {
  bucket: "phase2-lab-demo",
  extensions: ["mp4", "mov", "avi"],
  mimeTypes: [
    "video/mp4",
    "video/quicktime",
    "video/x-msvideo",
    "video/avi",
    "application/octet-stream",
  ],
  maxBytes: 500 * 1024 * 1024,
  maxLabel: "500 MB",
};

export const TIMELINE_SPEC: FileSpec = {
  bucket: "phase2-timeline",
  extensions: ["pdf", "xlsx", "pptx"],
  mimeTypes: [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
  maxBytes: 10 * 1024 * 1024,
  maxLabel: "10 MB",
};

export const TRL_SUPPORT_SPEC: FileSpec = {
  bucket: "phase2-trl-support",
  extensions: ["pdf"],
  mimeTypes: ["application/pdf"],
  maxBytes: 10 * 1024 * 1024,
  maxLabel: "10 MB",
};

export const PRESENTATION_SPEC: FileSpec = {
  bucket: "phase2-presentation",
  extensions: ["ppt", "pptx", "pdf"],
  mimeTypes: [
    "application/pdf",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
  maxBytes: 50 * 1024 * 1024,
  maxLabel: "50 MB",
};

export const FINAL_DPR_SPEC: FileSpec = {
  bucket: "phase2-final-dpr",
  extensions: ["pdf"],
  mimeTypes: ["application/pdf"],
  maxBytes: 100 * 1024 * 1024,
  maxLabel: "100 MB",
};

export const TRL_OPTIONS = [
  "TRL 1",
  "TRL 2",
  "TRL 3",
  "TRL 4",
  "TRL 5",
  "TRL 6",
  "TRL 7",
  "TRL 8",
  "TRL 9",
] as const;
