import { Link } from "@tanstack/react-router";
import {
  Mail,
  MapPin,
  Phone,
  ExternalLink,
  Download,
  Youtube,
  Linkedin,
  X,
  Instagram,
  Facebook,
} from "lucide-react";
import { MotionToggle } from "@/components/motion-toggle";

// Contact phone — NIOT to provide. Rendered only when set, so the Contact
// block stays clean until the number arrives (client asked to add a phone).
const CONTACT_PHONE = "";

const EXPLORE = [
  { to: "/event", label: "Curtain Raiser Event" },
  { to: "/about", label: "About the Challenge" },
  { to: "/theme", label: "Problem Statements" },
  { to: "/timeline", label: "Timeline" },
  { to: "/guidelines", label: "Guidelines" },
  { to: "/prizes", label: "Awards" },
] as const;

const POLICIES = [
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/terms", label: "Terms of Use" },
  { to: "/accessibility", label: "Accessibility" },
  { to: "/copyright", label: "Copyright Policy" },
] as const;

// Downloadable resources. The PDF files are `public/` assets the client
// uploads (a missing file 404s gracefully). "Terms & Conditions" points at the
// existing /terms route.
const DOWNLOADS = [
  { href: "/downloads/poc-format.pdf", label: "PoC Format" },
  { href: "/downloads/dpr-format.pdf", label: "DPR Format" },
  { href: "/downloads/evaluation-criteria.pdf", label: "Evaluation Criteria" },
] as const;

const GOV_LINKS = [
  { href: "https://www.niot.res.in", label: "NIOT" },
  { href: "https://www.moes.gov.in", label: "Ministry of Earth Sciences" },
  { href: "https://www.india.gov.in", label: "India.gov.in" },
  { href: "https://www.data.gov.in", label: "Open Government Data" },
] as const;

// Ministry of Earth Sciences' own official accounts (supplied by the
// client), not Technothon/NIOT-specific ones — labelled accordingly below.
const SOCIAL_LINKS = [
  { href: "https://youtube.com/@moesgoi?si=U4ryTnncV-Uw2VLb", label: "YouTube", icon: Youtube },
  {
    href: "https://www.linkedin.com/company/ministry-earth-sciences/",
    label: "LinkedIn",
    icon: Linkedin,
  },
  { href: "https://x.com/moesgoi", label: "X (Twitter)", icon: X },
  {
    // Client reported this page "not opening" — stripped the igsh tracking
    // query (a common cause). NIOT to confirm the correct handle if still bad.
    href: "https://www.instagram.com/moesgoi/",
    label: "Instagram",
    icon: Instagram,
  },
  {
    href: "https://www.facebook.com/share/1CjdS75Cpu/?mibextid=wwXIfr",
    label: "Facebook",
    icon: Facebook,
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-on-dark/10 bg-[image:var(--gradient-deep)] text-on-dark">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 lg:grid-cols-6 lg:px-8">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Technothon 2026 logo"
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 rounded-full bg-on-dark/95 object-contain p-0.5"
            />
            <div>
              <div className="text-sm font-semibold">Technothon 2026</div>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm text-on-dark/70">
            A National innovation challenge organised by the National Institute of Ocean Technology
            (NIOT) under the Ministry of Earth Sciences, Government of India, to develop innovative
            solutions for critical deep-sea mining challenges.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
            {GOV_LINKS.map((g) => (
              <a
                key={g.href}
                href={g.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-on-dark/60 transition-colors hover:text-accent"
              >
                {g.label}
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>

          <div className="mt-5">
            <div className="text-xs font-semibold uppercase tracking-widest text-on-dark/60">
              Ministry of Earth Sciences on social media
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Ministry of Earth Sciences on ${s.label}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-on-dark/20 bg-on-dark/5 text-on-dark/70 transition-colors hover:border-accent/50 hover:bg-accent/10 hover:text-accent"
                >
                  <s.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-on-dark/60">
            Explore
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {EXPLORE.map((e) => (
              <li key={e.to}>
                <Link to={e.to} className="text-on-dark/80 hover:text-accent">
                  {e.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-on-dark/60">
            Policies
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {POLICIES.map((p) => (
              <li key={p.to}>
                <Link to={p.to} className="text-on-dark/80 hover:text-accent">
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-on-dark/60">
            Downloads
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {DOWNLOADS.map((d) => (
              <li key={d.href}>
                <a
                  href={d.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-on-dark/80 hover:text-accent"
                >
                  <Download className="h-3.5 w-3.5" /> {d.label}
                </a>
              </li>
            ))}
            <li>
              <Link
                to="/terms"
                className="inline-flex items-center gap-1.5 text-on-dark/80 hover:text-accent"
              >
                <Download className="h-3.5 w-3.5" /> Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-on-dark/60">
            Contact
          </div>
          <ul className="mt-4 space-y-3 text-sm text-on-dark/80">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> NIOT Campus, Pallikaranai,
              Chennai — 600100, Tamil Nadu, India
            </li>
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> technothon@niot.res.in
            </li>
            {CONTACT_PHONE && (
              <li className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {CONTACT_PHONE}
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-on-dark/10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-5 text-xs text-on-dark/60 lg:flex-row lg:items-center lg:px-8">
          <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-4 sm:gap-y-1">
            <span>© 2026 National Institute of Ocean Technology.</span>
            <span>Content owned &amp; maintained by NIOT.</span>
          </div>
          <MotionToggle />
        </div>
      </div>
    </footer>
  );
}
