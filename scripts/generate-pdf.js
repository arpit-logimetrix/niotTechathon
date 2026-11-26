import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "fs";
import fs from "fs/promises";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { fileURLToPath } from "url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Error: Missing SUPABASE_URL or SUPABASE_SECRET_KEY in environment variables.");
  console.error("Run with: node --env-file=.env scripts/generate-pdf.js");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY);

function findBrowserBinary() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function escapeHtml(text) {
  if (text == null) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatOrgTypeBadge(type) {
  if (!type) return "";
  const t = String(type).toLowerCase();
  if (t.includes("startup")) {
    return `<span class="badge badge-startup">STARTUP (DPIIT RECOGNIZED)</span>`;
  }
  if (t.includes("faculty") || t.includes("academic") || t.includes("professor")) {
    return `<span class="badge badge-academic">FACULTY / ACADEMIC INSTITUTE</span>`;
  }
  if (t.includes("msme") || t.includes("industry")) {
    return `<span class="badge badge-msme">INDUSTRY / MSME</span>`;
  }
  const label = t
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  return `<span class="badge badge-msme">${escapeHtml(label.toUpperCase())}</span>`;
}

function formatOrgTypeSimple(type) {
  if (!type) return "Faculty / Academic Institute";
  const t = String(type).toLowerCase();
  if (t.includes("startup")) return "Startup (DPIIT Recognized)";
  if (t.includes("msme") || t.includes("industry")) return "Industry / MSME";
  return "Faculty / Academic Institute";
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = d.toLocaleString("en-US", { month: "short" });
    const year = d.getFullYear();
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "pm" : "am";
    hours = hours % 12;
    hours = hours ? hours : 12;
    const hoursStr = String(hours).padStart(2, "0");
    return `${day} ${month} ${year}, ${hoursStr}:${minutes} ${ampm}`;
  } catch {
    return dateStr;
  }
}

export function buildDossierHtml(orgs, subs) {
  // Load base64 logos
  const niotLogoPath = path.join(__dirname, "../public/images/niot/niot-logo.png");
  const techLogoPath = path.join(__dirname, "../public/logo.png");

  let niotLogoBase64 = "";
  let techLogoBase64 = "";
  try {
    if (existsSync(niotLogoPath)) {
      niotLogoBase64 = `data:image/png;base64,${readFileSync(niotLogoPath).toString("base64")}`;
    }
    if (existsSync(techLogoPath)) {
      techLogoBase64 = `data:image/png;base64,${readFileSync(techLogoPath).toString("base64")}`;
    }
  } catch (e) {
    console.warn("Could not read logo files:", e);
  }

  const orgMap = {};
  for (const org of orgs) {
    orgMap[org.id] = org;
  }

  // Count metrics
  let startups = 0;
  let academic = 0;
  let msme = 0;
  for (const o of orgs) {
    const t = (o.org_type || "").toLowerCase();
    if (t.includes("startup")) startups++;
    else if (t.includes("faculty") || t.includes("academic") || t.includes("professor")) academic++;
    else msme++;
  }

  const ps1Subs = subs.filter((s) => s.problem_statement === "ps1");
  const ps2Subs = subs.filter((s) => s.problem_statement === "ps2");

  // Orgs with at least 1 submission
  const submittingOrgIds = new Set(subs.map((s) => s.organization_id));
  const activeCount = submittingOrgIds.size;
  const pendingCount = orgs.length - activeCount;
  const activePercent = orgs.length > 0 ? Math.round((activeCount / orgs.length) * 100) : 0;

  // Submissions per org
  const orgSubmissions = {};
  for (const s of subs) {
    if (!orgSubmissions[s.organization_id]) orgSubmissions[s.organization_id] = [];
    orgSubmissions[s.organization_id].push(s);
  }

  // Current formatted timestamp
  const now = new Date();
  const generatedStr = `${String(now.getDate()).padStart(2, "0")} ${now.toLocaleString("en-US", { month: "long" })} ${now.getFullYear()} at ${formatDate(now.toISOString()).split(", ")[1]} IST`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Technothon 2026 — Registration &amp; Submissions Dossier</title>
  <style>
    @page {
      size: A4;
      margin: 10mm 12mm 10mm 12mm;
    }
    *, *::before, *::after {
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8pt;
      line-height: 1.35;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .page {
      width: 100%;
      position: relative;
      padding-bottom: 16px;
    }
    .page-break {
      page-break-before: always;
      break-before: page;
    }
    .avoid-break {
      page-break-inside: avoid;
      break-inside: avoid;
    }

    /* Header */
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 6px;
    }
    .header-table td {
      vertical-align: middle;
      padding: 0;
    }
    .header-logo {
      height: 42px;
      max-width: 50px;
      object-fit: contain;
    }
    .header-center {
      text-align: center;
      padding: 0 8px;
    }
    .gov-title {
      font-size: 6.8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.2px;
      color: #475569;
      margin: 0 0 1px 0;
    }
    .inst-title {
      font-size: 12.5pt;
      font-weight: 800;
      color: #003b73;
      letter-spacing: 0.3px;
      margin: 0 0 1px 0;
    }
    .event-title {
      font-size: 8pt;
      font-weight: 700;
      color: #0284c7;
      margin: 0;
    }

    /* Blue Dossier Banner */
    .dossier-banner {
      background: #f0f7fd;
      border: 1px solid #bce0fd;
      border-radius: 4px;
      padding: 5px 8px;
      margin-bottom: 7px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .banner-left h2 {
      font-size: 9pt;
      font-weight: 800;
      color: #004080;
      letter-spacing: 0.4px;
      margin: 0 0 1px 0;
    }
    .banner-left p {
      font-size: 6.8pt;
      color: #4b6b94;
      margin: 0;
    }
    .banner-right {
      text-align: right;
      font-size: 6.8pt;
      color: #64748b;
    }
    .status-badge-verified {
      color: #004080;
      font-weight: 700;
      margin-top: 1px;
    }
    .dot-green {
      display: inline-block;
      width: 5px;
      height: 5px;
      background: #16a34a;
      border-radius: 50%;
      margin-right: 3px;
      vertical-align: middle;
    }

    /* Metric Cards */
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin-bottom: 8px;
    }
    .metric-card {
      background: #ffffff;
      border: 1px solid #d0e3f5;
      border-radius: 4px;
      padding: 5px 4px;
      text-align: center;
    }
    .metric-val {
      font-size: 15pt;
      font-weight: 800;
      color: #0284c7;
      line-height: 1;
      margin-bottom: 2px;
    }
    .metric-label {
      font-size: 6.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      color: #1e293b;
    }
    .metric-sub {
      font-size: 5.8pt;
      color: #64748b;
      margin-top: 1px;
      white-space: nowrap;
    }

    /* Section Bar */
    .section-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 7px 0 4px 0;
    }
    .section-title {
      font-size: 8pt;
      font-weight: 800;
      color: #0f172a;
      display: flex;
      align-items: center;
    }
    .accent-bar {
      display: inline-block;
      width: 3.5px;
      height: 11px;
      background: #003b73;
      border-radius: 2px;
      margin-right: 5px;
    }
    .section-meta {
      font-size: 6.8pt;
      color: #64748b;
      font-weight: 600;
    }

    /* Tables */
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 6.7pt;
      margin-bottom: 6px;
      line-height: 1.25;
    }
    table.data-table th {
      background: #0b2545;
      color: #ffffff;
      text-align: left;
      padding: 4px 5px;
      font-size: 6.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      border: 1px solid #0b2545;
    }
    table.data-table td {
      padding: 3.5px 5px;
      border: 1px solid #e2e8f0;
      vertical-align: middle;
      color: #334155;
    }
    table.data-table tr:nth-child(even) td {
      background: #fafbfc;
    }

    /* Badges */
    .badge {
      display: inline-block;
      padding: 1px 3.5px;
      border-radius: 2.5px;
      font-size: 5.8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.2px;
      white-space: nowrap;
    }
    .badge-academic {
      background: #ede9fe;
      color: #6d28d9;
      border: 1px solid #ddd6fe;
    }
    .badge-startup {
      background: #e0f2fe;
      color: #0284c7;
      border: 1px solid #bae6fd;
    }
    .badge-msme {
      background: #f1f5f9;
      color: #334155;
      border: 1px solid #cbd5e1;
    }
    .badge-submitted {
      background: #dcfce7;
      color: #16a34a;
      border: 1px solid #bbf7d0;
      font-weight: 800;
    }
    .badge-pending {
      background: #fef3c7;
      color: #d97706;
      border: 1px solid #fde68a;
      font-weight: 800;
    }
    .badge-ps1 {
      background: #e0f2fe;
      color: #0284c7;
      border: 1px solid #bae6fd;
      font-weight: 800;
      font-size: 5.8pt;
    }
    .badge-ps2 {
      background: #ede9fe;
      color: #6d28d9;
      border: 1px solid #ddd6fe;
      font-weight: 800;
      font-size: 5.8pt;
    }

    .reg-date {
      font-size: 5.8pt;
      color: #94a3b8;
      margin-top: 1px;
      line-height: 1.15;
    }

    /* Page 2 specific compact styles */
    .page2-header-table {
      margin-bottom: 3px !important;
    }
    .page2-header-logo {
      height: 32px !important;
      max-width: 42px !important;
    }
    .page2-section-bar {
      margin: 4px 0 2px 0 !important;
    }
    table.page2-table {
      font-size: 5.6pt !important;
      line-height: 1.12 !important;
      margin-bottom: 3px !important;
    }
    table.page2-table th {
      padding: 2.5px 3.5px !important;
      font-size: 5.4pt !important;
    }
    table.page2-table td {
      padding: 1.8px 3.5px !important;
    }
    table.page2-table .sub-item-line {
      margin-bottom: 1px !important;
      line-height: 1.1 !important;
    }
    table.page2-table .badge {
      padding: 0.5px 3px !important;
      font-size: 5.2pt !important;
    }
    table.page2-table .badge-submitted {
      font-size: 6.5pt !important;
      padding: 1px 5px !important;
    }
    table.page2-table .sub-ref {
      font-size: 5.6pt !important;
    }
    table.page2-table .sub-title-text {
      font-size: 5.6pt !important;
    }

    /* Footer */
    .page-footer {
      border-top: 1px solid #cbd5e1;
      padding-top: 4px;
      margin-top: 6px;
      display: flex;
      justify-content: space-between;
      font-size: 6.2pt;
      color: #64748b;
    }
  </style>
</head>
<body>

  <!-- ==================== PAGE 1 ==================== -->
  <div class="page">
    <!-- Header -->
    <table class="header-table">
      <tr>
        <td style="width: 60px; text-align: left;">
          ${niotLogoBase64 ? `<img src="${niotLogoBase64}" class="header-logo" alt="NIOT Logo" />` : ""}
        </td>
        <td class="header-center">
          <div class="gov-title">GOVERNMENT OF INDIA · MINISTRY OF EARTH SCIENCES</div>
          <div class="inst-title">NATIONAL INSTITUTE OF OCEAN TECHNOLOGY</div>
          <div class="event-title">Technothon Challenge 2026 — Deep Ocean Mission</div>
        </td>
        <td style="width: 60px; text-align: right;">
          ${techLogoBase64 ? `<img src="${techLogoBase64}" class="header-logo" alt="Technothon Logo" />` : ""}
        </td>
      </tr>
    </table>

    <!-- Banner -->
    <div class="dossier-banner">
      <div class="banner-left">
        <h2>TECHNOTHON 2026 — REGISTRATION &amp; SUBMISSIONS DOSSIER</h2>
        <p>Official Status Report: Registered Organizations &amp; Phase I Problem Statements</p>
      </div>
      <div class="banner-right">
        <div>Generated: ${escapeHtml(generatedStr)}</div>
        <div class="status-badge-verified"><span class="dot-green"></span>Status: Live Portal Data (Verified)</div>
      </div>
    </div>

    <!-- 4 Metric Cards -->
    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-val">${orgs.length}</div>
        <div class="metric-label">REGISTERED ORGS</div>
        <div class="metric-sub">${startups} Startups · ${academic} Academic · ${msme} MSME</div>
      </div>
      <div class="metric-card">
        <div class="metric-val">${subs.length}</div>
        <div class="metric-label">TOTAL SUBMISSIONS</div>
        <div class="metric-sub">Phase I Problem Proposals</div>
      </div>
      <div class="metric-card">
        <div class="metric-val">${ps1Subs.length} / ${ps2Subs.length}</div>
        <div class="metric-label">PS-1 VS PS-2</div>
        <div class="metric-sub">${ps1Subs.length} Riser · ${ps2Subs.length} Riserless</div>
      </div>
      <div class="metric-card">
        <div class="metric-val">${activeCount} / ${orgs.length}</div>
        <div class="metric-label">ACTIVE SUBMITTING ORGS</div>
        <div class="metric-sub">${activeCount} Submitted (${activePercent}%) · ${pendingCount} Pending</div>
      </div>
    </div>

    <!-- Section 1: Registered Organizations Details -->
    <div class="section-bar">
      <div class="section-title">
        <span class="accent-bar"></span>
        1. Registered Organizations Details
      </div>
      <div class="section-meta">${orgs.length} Total Organizations Registered</div>
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th style="width: 26px; text-align: center;">#</th>
          <th style="width: 27%;">ORGANIZATION NAME &amp; TYPE</th>
          <th style="width: 20%;">REPRESENTATIVE &amp; DESIGNATION</th>
          <th style="width: 23%;">CONTACT DETAILS</th>
          <th style="width: 15%;">LOCATION</th>
          <th style="width: 15%; text-align: center;">STATUS</th>
        </tr>
      </thead>
      <tbody>
        ${orgs
          .map((org, index) => {
            const orgSubs = orgSubmissions[org.id] || [];
            const subCount = orgSubs.length;
            const regDateFormatted = formatDate(org.created_at);
            const regDateParts = regDateFormatted.split(", ");

            return `<tr>
              <td style="text-align: center; font-weight: 700;">${index + 1}</td>
              <td>
                <div style="font-weight: 700; color: #0f172a; line-height: 1.25;">${escapeHtml(org.org_name)}</div>
                <div style="margin-top: 3px;">${formatOrgTypeBadge(org.org_type)}</div>
              </td>
              <td>
                <div style="font-weight: 700; color: #1e293b;">${escapeHtml(org.rep_name || "—")}</div>
                <div style="color: #64748b; font-size: 6.5pt; margin-top: 1px;">${escapeHtml(org.designation || "—")}</div>
              </td>
              <td>
                <div style="color: #0284c7; word-break: break-all;">${escapeHtml(org.email || "—")}</div>
                <div style="color: #475569; font-size: 6.5pt; margin-top: 1px;">${escapeHtml(org.mobile || "—")}</div>
              </td>
              <td>
                <div style="font-weight: 600; color: #1e293b;">${escapeHtml(org.city || "—")}</div>
                <div style="color: #64748b; font-size: 6.5pt;">${escapeHtml(org.state || "—")}</div>
              </td>
              <td style="text-align: center;">
                ${
                  subCount > 0
                    ? `<span class="badge badge-submitted">${subCount} SUBMITTED</span>`
                    : `<span class="badge badge-pending">PENDING</span>`
                }
                <div class="reg-date">Reg: ${escapeHtml(regDateParts[0])},<br/>${escapeHtml(regDateParts[1] || "")}</div>
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>

    <!-- Page 1 Footer -->
    <div class="page-footer">
      <div>National Institute of Ocean Technology (NIOT), Chennai · Deep Ocean Mission</div>
      <div>Page 1 of 2</div>
      <div>Confidential · Official Use Only</div>
    </div>
  </div>

  <div class="page-break"></div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page">
    <!-- Header -->
    <table class="header-table page2-header-table">
      <tr>
        <td style="width: 60px; text-align: left;">
          ${niotLogoBase64 ? `<img src="${niotLogoBase64}" class="header-logo page2-header-logo" alt="NIOT Logo" />` : ""}
        </td>
        <td class="header-center">
          <div class="gov-title">GOVERNMENT OF INDIA · MINISTRY OF EARTH SCIENCES</div>
          <div class="inst-title" style="font-size: 11.5pt; margin: 0;">NATIONAL INSTITUTE OF OCEAN TECHNOLOGY</div>
          <div class="event-title" style="font-size: 7.5pt;">Technothon 2026 — Problem Statement Submissions Dossier</div>
        </td>
        <td style="width: 60px; text-align: right;">
          ${techLogoBase64 ? `<img src="${techLogoBase64}" class="header-logo page2-header-logo" alt="Technothon Logo" />` : ""}
        </td>
      </tr>
    </table>

    <!-- Section 2: Organizations That Have Submitted Problem Statements -->
    <div class="section-bar page2-section-bar">
      <div class="section-title">
        <span class="accent-bar"></span>
        2. Organizations That Have Submitted Problem Statements
      </div>
      <div class="section-meta">${activeCount} Submitting Organizations (${subs.length} Total Proposals)</div>
    </div>

    <table class="data-table page2-table">
      <thead>
        <tr>
          <th style="width: 24px; text-align: center;">#</th>
          <th style="width: 26%;">SUBMITTING ORGANIZATION</th>
          <th style="width: 20%;">LEAD REPRESENTATIVE</th>
          <th style="width: 10%; text-align: center;">TOTAL PROPOSALS</th>
          <th style="width: 44%;">SUBMITTED PROBLEM STATEMENT PROPOSALS</th>
        </tr>
      </thead>
      <tbody>
        ${orgs
          .filter((o) => (orgSubmissions[o.id] || []).length > 0)
          .map((org, idx) => {
            const orgSubs = orgSubmissions[org.id] || [];
            return `<tr>
              <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
              <td>
                <div style="font-weight: 700; color: #0f172a;">${escapeHtml(org.org_name)}</div>
                <div style="color: #64748b; font-size: 5.8pt;">${escapeHtml(org.city || "")}${org.city && org.state ? ", " : ""}${escapeHtml(org.state || "")}</div>
                <div style="margin-top: 1px;">${formatOrgTypeBadge(org.org_type)}</div>
              </td>
              <td>
                <div style="font-weight: 700; color: #1e293b;">${escapeHtml(org.rep_name || "—")}</div>
                <div style="color: #0284c7; font-size: 5.8pt;">${escapeHtml(org.email || "—")}</div>
              </td>
              <td style="text-align: center; vertical-align: middle;">
                <span class="badge badge-submitted">${orgSubs.length}</span>
              </td>
              <td>
                ${orgSubs
                  .map((s) => {
                    const isPs1 = s.problem_statement === "ps1";
                    return `<div class="sub-item-line">
                      <span class="badge ${isPs1 ? "badge-ps1" : "badge-ps2"}">${isPs1 ? "PS1" : "PS2"}</span>
                      <span class="sub-ref">${escapeHtml(s.reference_no)}</span>
                      <span class="sub-title-text">${escapeHtml(s.proposal_title)}</span>
                    </div>`;
                  })
                  .join("")}
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>

    <!-- Section 3A: PS-1 Submissions -->
    <div class="section-bar page2-section-bar">
      <div class="section-title">
        <span class="accent-bar"></span>
        3A. Problem Statement 1 (PS-1) Submissions — Vertical Riser Transport
      </div>
      <div class="section-meta">${ps1Subs.length} Proposals Submitted</div>
    </div>

    <table class="data-table page2-table">
      <thead>
        <tr>
          <th style="width: 24px; text-align: center;">#</th>
          <th style="width: 17%;">REFERENCE NO</th>
          <th style="width: 45%;">PROPOSAL TITLE</th>
          <th style="width: 22%;">SUBMITTING ORGANIZATION</th>
          <th style="width: 16%;">LEAD APPLICANT</th>
        </tr>
      </thead>
      <tbody>
        ${ps1Subs
          .map((sub, idx) => {
            const org = orgMap[sub.organization_id];
            return `<tr>
              <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
              <td>
                <div style="font-weight: 700; color: #0f172a;">${escapeHtml(sub.reference_no)}</div>
                <div style="margin-top: 1px;"><span class="badge badge-ps1">PS-1</span></div>
              </td>
              <td>
                <div style="font-weight: 700; color: #0f172a; line-height: 1.2;">${escapeHtml(sub.proposal_title)}</div>
                <div style="font-size: 5.6pt; color: #16a34a; font-weight: 700; margin-top: 1px;">
                  Submitted: ${formatDate(sub.created_at)} · Status: ${escapeHtml((sub.status || "SUBMITTED").toUpperCase())}
                </div>
              </td>
              <td>
                <div style="font-weight: 700; color: #0f172a;">${escapeHtml(org?.org_name || "—")}</div>
                <div style="color: #64748b; font-size: 5.8pt;">${escapeHtml(org?.city || "")}${org?.city && org?.state ? ", " : ""}${escapeHtml(org?.state || "")}</div>
              </td>
              <td>
                <div style="font-weight: 700; color: #1e293b;">${escapeHtml(sub.lead_applicant_name || org?.rep_name || "—")}</div>
                <div style="color: #64748b; font-size: 5.8pt;">${formatOrgTypeSimple(org?.org_type)}</div>
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>

    <!-- Section 3B: PS-2 Submissions -->
    <div class="section-bar page2-section-bar">
      <div class="section-title">
        <span class="accent-bar"></span>
        3B. Problem Statement 2 (PS-2) Submissions — Riserless Mining System
      </div>
      <div class="section-meta">${ps2Subs.length} Proposals Submitted</div>
    </div>

    <table class="data-table page2-table">
      <thead>
        <tr>
          <th style="width: 26px; text-align: center;">#</th>
          <th style="width: 18%;">REFERENCE NO</th>
          <th style="width: 44%;">PROPOSAL TITLE</th>
          <th style="width: 22%;">SUBMITTING ORGANIZATION</th>
          <th style="width: 16%;">LEAD APPLICANT</th>
        </tr>
      </thead>
      <tbody>
        ${ps2Subs
          .map((sub, idx) => {
            const org = orgMap[sub.organization_id];
            return `<tr>
              <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
              <td>
                <div style="font-weight: 700; color: #0f172a;">${escapeHtml(sub.reference_no)}</div>
                <div style="margin-top: 2px;"><span class="badge badge-ps2">PS-2</span></div>
              </td>
              <td>
                <div style="font-weight: 700; color: #0f172a; line-height: 1.25;">${escapeHtml(sub.proposal_title)}</div>
                <div style="font-size: 6.5pt; color: #16a34a; font-weight: 700; margin-top: 2px;">
                  Submitted: ${formatDate(sub.created_at)} · Status: ${escapeHtml((sub.status || "SUBMITTED").toUpperCase())}
                </div>
              </td>
              <td>
                <div style="font-weight: 700; color: #0f172a;">${escapeHtml(org?.org_name || "—")}</div>
                <div style="color: #64748b; font-size: 6.5pt;">${escapeHtml(org?.city || "")}${org?.city && org?.state ? ", " : ""}${escapeHtml(org?.state || "")}</div>
              </td>
              <td>
                <div style="font-weight: 700; color: #1e293b;">${escapeHtml(sub.lead_applicant_name || org?.rep_name || "—")}</div>
                <div style="color: #64748b; font-size: 6.5pt;">${formatOrgTypeSimple(org?.org_type)}</div>
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>

    <!-- Page 2 Footer -->
    <div class="page-footer">
      <div>National Institute of Ocean Technology (NIOT), Chennai · Deep Ocean Mission</div>
      <div>Page 2 of 2</div>
      <div>Confidential · Official Use Only</div>
    </div>
  </div>

</body>
</html>`;
}

async function main() {
  console.log("Fetching participants and submissions from Supabase...");

  const [{ data: orgs, error: orgsErr }, { data: subs, error: subsErr }] = await Promise.all([
    supabase.from("organizations").select("*").order("created_at", { ascending: true }),
    supabase.from("phase1_submissions").select("*").order("created_at", { ascending: true }),
  ]);

  if (orgsErr) throw orgsErr;
  if (subsErr) throw subsErr;

  console.log(`Fetched ${orgs?.length || 0} organizations and ${subs?.length || 0} submissions.`);

  const html = buildDossierHtml(orgs || [], subs || []);

  const tempHtmlPath = path.join(__dirname, "..", "technothon-report-temp.html");
  const outputPdfPath = path.join(__dirname, "..", "technothon-participants-and-submissions.pdf");

  await fs.writeFile(tempHtmlPath, html, "utf-8");
  console.log(`Generated HTML at: ${tempHtmlPath}`);

  const browserPath = findBrowserBinary();
  if (!browserPath) {
    console.error("Could not locate Chrome or Edge executable.");
    process.exit(1);
  }

  console.log(`Using browser: ${browserPath}`);
  const args = [
    "--headless",
    "--disable-gpu",
    "--no-pdf-header-footer",
    `--print-to-pdf=${outputPdfPath}`,
    tempHtmlPath,
  ];

  await execFileAsync(browserPath, args);

  const stats = await fs.stat(outputPdfPath);
  console.log(`\nSuccess! PDF created exactly matching uploaded template:`);
  console.log(`File: ${outputPdfPath}`);
  console.log(`Size: ${(stats.size / 1024).toFixed(1)} KB`);

  await fs.unlink(tempHtmlPath).catch(() => {});
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error("Failed to generate PDF:", err);
    process.exit(1);
  });
}
