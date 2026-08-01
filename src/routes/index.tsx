import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Anchor,
  Compass,
  Trophy,
  ShieldCheck,
  Factory,
  Rocket,
  Lightbulb,
  GraduationCap,
  Ban,
  CalendarClock,
} from "lucide-react";
import { SiteLayout } from "@/components/site-layout";
import { Reveal } from "@/components/reveal";
import { PsExplorer } from "@/components/ps-explorer";
import { TiltCard } from "@/components/tilt-card";
import { CountUp } from "@/components/count-up";
import { Countdown } from "@/components/countdown";
import { Component as HorizonHero } from "@/components/ui/horizon-hero-section";
import { STAGES, PHASES } from "@/lib/stages";
import { CURTAIN_RAISER } from "@/lib/event";
import { IMPORTANT_DATES, MILESTONE_DATE_FORMAT } from "@/lib/milestones";
import { handleGlow, cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Technothon 2026 — Innovation in Deep Sea Mining Technologies" },
      {
        name: "description",
        content:
          "India's deep ocean mining Technothon. A national innovation challenge on Sustainable Deep Sea Mining, organised by NIOT under the Ministry of Earth Sciences.",
      },
      { property: "og:title", content: "Technothon 2026 — NIOT" },
      {
        property: "og:description",
        content: "Join India's national innovation challenge on Sustainable Deep Sea Mining.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Index,
});

function scrollToMission() {
  document.getElementById("mission")?.scrollIntoView({ behavior: "smooth" });
}

/** The four eligible groups of SOP §1, verbatim — see ELIGIBLE_PARTICIPANTS. */
const ELIGIBLE = [
  { icon: Factory, label: "Industries and Industrial Partners, MSMEs" },
  { icon: Rocket, label: "Start-ups" },
  { icon: Lightbulb, label: "Incubation Centres" },
  {
    icon: GraduationCap,
    label: "Faculty Members/Professors from Academic or Research Institutions",
  },
] as const;

function Index() {
  return (
    <SiteLayout>
      {/* Immersive scroll-driven dive into the deep ocean */}
      <HorizonHero onExplore={scrollToMission} />

      {/* Everything below the hero swims in ONE continuous water column
          (.home-deep) — no section ever "surfaces" to white, so the page
          reads as a single body of water from dive to footer. */}
      <div className="home-deep text-on-dark">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="aurora-blob right-[-6%] top-[2%] h-80 w-80 bg-secondary"
            style={{ opacity: 0.25 }}
          />
          <div
            className="aurora-blob left-[8%] top-[38%] h-72 w-72 bg-accent"
            style={{ animationDelay: "-8s", opacity: 0.18 }}
          />
          <div
            className="aurora-blob right-[14%] bottom-[4%] h-64 w-64 bg-secondary"
            style={{ animationDelay: "-13s", opacity: 0.2 }}
          />
        </div>

        {/* Curtain Raiser event announcement */}
        <section className="relative">
          <div className="mx-auto max-w-7xl px-4 pt-14 lg:px-8 lg:pt-16">
            <Reveal>
              <Link
                to="/event"
                className="glass-card group flex flex-col gap-4 p-5 transition hover:border-accent/50 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div className="flex items-start gap-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-accent/10 text-accent">
                    <CalendarClock className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-widest text-accent">
                        {CURTAIN_RAISER.kicker}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-accent">
                        <span className="h-1 w-1 animate-pulse rounded-full bg-accent" /> Upcoming
                      </span>
                    </div>
                    <div className="mt-1 font-display text-lg font-bold sm:text-xl">
                      {CURTAIN_RAISER.title}
                    </div>
                    <div className="mt-1 text-sm text-on-dark/70">
                      {CURTAIN_RAISER.dateLabel} · {CURTAIN_RAISER.timeLabel} · NIOT Chennai &amp;
                      virtual streaming
                    </div>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground sm:self-auto">
                  Event details{" "}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          </div>
        </section>

        {/* Mission control — countdown, stats and primary actions */}
        <section id="mission" className="relative scroll-mt-20">
          <div className="mx-auto max-w-7xl px-4 py-20 lg:px-8 lg:py-24">
            <div className="max-w-3xl">
              <Reveal className="inline-flex items-center gap-2 rounded-full border border-on-dark/20 bg-on-dark/10 px-3 py-1 text-xs font-medium uppercase tracking-widest backdrop-blur">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> Registrations
                open 3 August 2026
              </Reveal>
              <Reveal
                as="h2"
                delay={80}
                className="font-display mt-6 text-3xl font-bold tracking-tight sm:text-4xl"
              >
                A National Innovation Challenge to engineer sustainable deep sea mining
              </Reveal>
              <Reveal
                as="p"
                delay={160}
                className="mt-4 max-w-2xl text-lg leading-relaxed text-on-dark/85"
              >
                Design sustainable, ecologically conscious technologies for exploring and utilising
                India's deep-ocean resources.
              </Reveal>
              <Reveal delay={240} className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/register"
                  onMouseMove={handleGlow}
                  className="btn-glow group inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground shadow-lg transition-transform hover:-translate-y-0.5"
                >
                  Register your team{" "}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/guidelines"
                  className="inline-flex items-center gap-2 rounded-sm border border-on-dark/30 bg-on-dark/5 px-6 py-3 text-sm font-semibold text-on-dark backdrop-blur transition-colors hover:bg-on-dark/10"
                >
                  Read the guidelines
                </Link>
              </Reveal>

              <Reveal delay={320} className="mt-10 max-w-md">
                <Countdown />
              </Reveal>
            </div>

            <dl className="mt-16 grid max-w-3xl grid-cols-2 gap-6 border-t border-on-dark/15 pt-8 sm:grid-cols-3">
              {[
                ["2", "Problem statements"],
                ["2", "Award stages"],
                ["₹1.2 Cr", "Cash awards"],
              ].map(([n, l], i) => (
                <Reveal key={l} delay={i * 90}>
                  <dt className="text-2xl font-semibold text-accent sm:text-3xl">
                    <CountUp value={n} />
                  </dt>
                  <dd className="mt-1 text-xs uppercase tracking-widest text-on-dark/70">{l}</dd>
                </Reveal>
              ))}
            </dl>
          </div>
        </section>

        {/* Value props — dark glass cards floating in the same water column */}
        <section className="relative mx-auto max-w-7xl px-4 py-20 lg:px-8">
          <Reveal className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
              Why participate
            </div>
            <h2 className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Shape the future of India's deep ocean programme
            </h2>
            <p className="mt-4 text-on-dark/70">
              Technothon 2026 invites Industries, MSMEs, Startups, Incubation centres and Academic
              researchers to develop innovative engineering solutions for sustainable deep-sea
              mining and critical mineral exploration.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Anchor,
                title: "National platform",
                body: "Present your work to scientists at NIOT and the Ministry of Earth Sciences.",
              },
              {
                icon: Compass,
                title: "Real-world problem",
                body: "Address engineering challenges on India's Deep Ocean Mission.",
              },
              {
                icon: Trophy,
                title: "Awards up to ₹1.2 Cr",
                body: "A two-stage award structure  up to ₹50 lakh per team at Stage II.",
              },
              {
                icon: ShieldCheck,
                title: "Your IP stays yours",
                body: "IPR remains with participants. NIOT receives only an evaluation licence.",
              },
            ].map((f, i) => (
              <Reveal key={f.title} delay={i * 100} className="h-full">
                <TiltCard className="glass-card group flex h-full flex-col p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-accent/10 text-accent transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-on-dark/65">{f.body}</p>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Problem statements — interactive explorer teaser */}
        <section className="relative border-t border-on-dark/10">
          <div className="mx-auto max-w-7xl px-4 py-20 lg:px-8 lg:py-24">
            <Reveal className="max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                The challenge
              </div>
              <h2 className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Two problem statements, one deep frontier
              </h2>
              <p className="mt-4 text-on-dark/70">
                Collect polymetallic nodules from 4,500–6,000 m — with or without a vertical riser.
                Select a statement to explore what you'd be building.
              </p>
            </Reveal>
            <Reveal delay={120} className="mt-10">
              <PsExplorer compact />
            </Reveal>
          </div>
        </section>

        {/* Eligibility — mandatory per the SOP (students are NOT eligible) */}
        <section className="relative border-t border-on-dark/10">
          <div className="mx-auto max-w-7xl px-4 py-20 lg:px-8 lg:py-24">
            <Reveal className="max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                Who can participate
              </div>
              <h2 className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Built for industry & research
              </h2>
              <p className="mt-4 text-on-dark/70">
                Technothon 2026 is open to organisations and researchers with the capability to
                build and deploy deep-sea technology.
              </p>
            </Reveal>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {ELIGIBLE.map((e, i) => (
                <Reveal
                  key={e.label}
                  delay={i * 70}
                  className="glass-card flex items-center gap-3 p-5"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-accent/10 text-accent">
                    <e.icon className="h-5 w-5" />
                  </span>
                  <span className="text-sm font-semibold">{e.label}</span>
                </Reveal>
              ))}
            </div>

            <Reveal
              delay={200}
              className="mt-6 flex items-center gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm"
            >
              <Ban className="h-5 w-5 shrink-0 text-destructive" />
              <span>
                <span className="font-semibold">Students are not eligible.</span> Participation is
                restricted to the categories above, per the challenge SOP.
              </span>
            </Reveal>
          </div>
        </section>

        {/* Stages — the official SOP process flow */}
        <section className="relative border-t border-on-dark/10">
          <div className="mx-auto max-w-7xl px-4 py-20 lg:px-8 lg:py-24">
            <Reveal className="max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                The process
              </div>
              <h2 className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                How the challenge unfolds
              </h2>
              <p className="mt-4 text-on-dark/70">
                A two-stage journey from registration to milestone-wise fund release — each step a
                checkpoint on the descent.
              </p>
            </Reveal>

            <div className="mt-16 relative before:absolute before:inset-0 before:ml-6 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-[2px] before:bg-gradient-to-b before:from-transparent before:via-accent/40 before:to-transparent">
              <div className="space-y-10 md:space-y-4">
                {STAGES.map((s, i) => {
                  const phaseInfo = PHASES.find(p => p.id === s.phase);
                  // Match this stage to its IMPORTANT_DATES entry by the
                  // short date token (e.g. "03 Aug 2026") so we can display
                  // the official full label text alongside the date badge.
                  const importantDate = s.date
                    ? IMPORTANT_DATES.find((d) => {
                        const formatted = MILESTONE_DATE_FORMAT.format(d.date);
                        return formatted === s.date || formatted.startsWith(s.date.slice(0, 6));
                      })
                    : undefined;
                  
                  return (
                  <Reveal as="div" key={s.title} delay={i * 60} className="relative flex flex-col md:flex-row items-start md:items-center justify-between group md:py-4">
                    {/* Content */}
                    <div className={cn("w-full md:w-[calc(50%-3.5rem)] pl-14 md:pl-0 mt-2 md:mt-0", i % 2 === 0 ? "md:text-right" : "md:order-3")}>
                      <div className="glass-card relative overflow-hidden rounded-2xl p-5 md:p-6 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_10px_30px_-10px_oklch(var(--color-accent)/0.4)] hover:border-accent/60">
                        <div className="absolute inset-0 bg-gradient-to-br from-accent/0 to-accent/10 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                        
                        {/* Phase Badge */}
                        <div className={cn("mb-3 flex items-center", i % 2 === 0 ? "md:justify-end" : "justify-start")}>
                          <span className="inline-flex items-center rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-accent uppercase backdrop-blur-sm shadow-[0_0_10px_oklch(var(--color-accent)/0.2)]">
                            {phaseInfo?.label}
                          </span>
                        </div>

                        <h3 className="relative font-display text-lg font-bold tracking-tight text-on-dark sm:text-xl transition-colors duration-300 group-hover:text-accent">{s.title}</h3>

                        {/* Date: show the full official label + formatted badge */}
                        {importantDate ? (
                          <div className={cn("relative mt-2 space-y-1", i % 2 === 0 ? "md:text-right" : "")}>
                            <p className="text-xs leading-snug text-on-dark/60">
                              {importantDate.label}
                            </p>
                            <span className="inline-block rounded-sm bg-accent/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-accent">
                              {MILESTONE_DATE_FORMAT.format(importantDate.date)}
                            </span>
                          </div>
                        ) : s.date ? (
                          <div className={cn("relative mt-1.5 text-sm font-semibold text-accent/80")}>
                            {s.date}
                          </div>
                        ) : null}

                        <p className="relative mt-3 text-sm leading-relaxed text-on-dark/75">{s.body}</p>
                      </div>
                    </div>

                    {/* Marker */}
                    <div className="absolute left-0 md:left-1/2 md:-translate-x-1/2 flex h-12 w-12 items-center justify-center rounded-full border border-accent/30 bg-dark shadow-[0_0_10px_oklch(var(--color-accent)/0.15)] z-10 transition-all duration-500 group-hover:scale-110 group-hover:border-accent group-hover:shadow-[0_0_20px_oklch(var(--color-accent)/0.6)] md:order-2">
                      <div className="absolute inset-0 rounded-full border-[2px] border-accent/0 group-hover:border-accent/40 group-hover:animate-ping opacity-0 group-hover:opacity-100" />
                      <div className="absolute inset-1 rounded-full bg-accent/10 transition-colors duration-500 group-hover:bg-accent/30" />
                      <span className="relative font-display text-base font-bold text-accent transition-colors duration-300 group-hover:text-white">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>

                    {/* Spacer */}
                    <div className={cn("hidden md:block w-full md:w-[calc(50%-3.5rem)]", i % 2 === 0 ? "md:order-3" : "md:order-1")} />
                  </Reveal>
                )})}
              </div>
            </div>

            <Reveal delay={200} className="mt-12">
              <Link
                to="/timeline"
                className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
              >
                See the full timeline <ArrowRight className="h-4 w-4" />
              </Link>
            </Reveal>
          </div>
        </section>

        {/* Inside the mission — editorial photo band: Matsya-6000 (NIOT) lead +
            illustrative deep-sea ROV inset (Wikimedia Commons) */}
        <section className="relative border-t border-on-dark/10">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
            <Reveal>
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                Samudrayaan
              </div>
              <h2 className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                Into the <span className="accent-word">deep</span> — six kilometres down
              </h2>
              <p className="mt-5 text-on-dark/75">
                Under India's Deep Ocean Mission, NIOT is engineering the crewed submersible and the
                seabed machines that will explore the abyssal plains of the Central Indian Ocean —
                where polymetallic nodules rich in cobalt, nickel and rare earths rest under
                crushing pressure and perpetual dark.
              </p>
              <p className="mt-4 text-on-dark/75">
                Technothon 2026 opens that engineering frontier to you. Design the sensors, the
                sustainable collectors, the navigation and the life-support that make responsible
                deep-sea exploration possible.
              </p>
              <Reveal delay={120} className="mt-8 grid grid-cols-3 gap-4">
                {[
                  ["6,000 m", "Target depth"],
                  ["₹4,000 Cr", "Mission outlay"],
                  ["11,099 km", "Indian coastline"],
                ].map(([n, l]) => (
                  <div key={l} className="glass-card p-4">
                    <div className="font-display text-xl font-bold text-accent sm:text-2xl">
                      {n}
                    </div>
                    <div className="mt-1 text-[11px] uppercase tracking-widest text-on-dark/60">
                      {l}
                    </div>
                  </div>
                ))}
              </Reveal>
            </Reveal>

            <Reveal delay={100} className="relative">
              <div className="hover-lift overflow-hidden rounded-md border border-on-dark/15 shadow-[0_30px_80px_-30px_oklch(0.04_0.02_248/0.8)]">
                <img
                  src="/images/niot/matsya.jpg"
                  alt="Matsya-6000, India's crewed deep-ocean submersible, during a sea trial under the Deep Ocean Mission"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </Reveal>
          </div>
        </section>

        {/* Moments — a strip of illustrative deep-sea imagery (Wikimedia Commons) */}
        <section className="relative border-t border-on-dark/10">
          <div className="mx-auto max-w-7xl px-4 py-20 lg:px-8">
            <Reveal className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                  From the field
                </div>
                <h2 className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                  The technology you'll build on
                </h2>
              </div>
              <p className="max-w-sm text-sm text-on-dark/60">
                Illustrative deep-ocean exploration imagery (Wikimedia Commons / NOAA).
              </p>
            </Reveal>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { src: "rov-coral.jpg", caption: "Deep-sea ROV survey" },
                { src: "instrument-deployment.jpg", caption: "Instrument deployment at sea" },
                { src: "polymetallic-nodules.jpg", caption: "Polymetallic nodules" },
              ].map((m, i) => (
                <Reveal
                  key={m.src}
                  delay={i * 90}
                  className="hover-lift group relative overflow-hidden rounded-md border border-on-dark/15"
                >
                  <img
                    src={`/images/niot/${m.src}`}
                    alt={m.caption}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-[image:linear-gradient(180deg,transparent_50%,oklch(0.04_0.02_248/0.85))]" />
                  <div className="absolute bottom-0 left-0 p-4 text-xs font-semibold uppercase tracking-widest text-on-dark">
                    {m.caption}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Organisers — real institutional marks */}
        <section className="relative border-t border-on-dark/10">
          <Reveal className="mx-auto max-w-7xl px-4 py-16 text-center lg:px-8">
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-on-dark/50">
              An initiative of
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
              <div className="flex items-center gap-3">
                <img
                  src="/images/niot/niot-logo.png"
                  alt="National Institute of Ocean Technology"
                  loading="lazy"
                  className="h-16 w-16 rounded-full bg-on-dark/95 object-contain p-1"
                />
                <div className="text-left">
                  <div className="text-sm font-semibold">
                    National Institute of Ocean Technology
                  </div>
                  <div className="text-xs text-on-dark/55">
                    An autonomous R&D institute under MoES
                  </div>
                </div>
              </div>
              <div className="hidden h-10 w-px bg-on-dark/15 sm:block" />
              <div className="flex items-center gap-3">
                <img
                  src="/emblem.png"
                  alt="Ministry of Earth Sciences"
                  loading="lazy"
                  className="h-16 w-auto object-contain"
                />
                <div className="text-left">
                  <div className="text-sm font-semibold">Ministry of Earth Sciences</div>
                  <div className="text-xs text-on-dark/55">Government of India</div>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* CTA band — same water, just a hairline divider */}
        <section className="relative border-t border-on-dark/10">
          <Reveal className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 lg:flex-row lg:items-center lg:px-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Ready to submit your idea?</h2>
              <p className="mt-2 text-sm text-on-dark/65">
                Team registration takes about 10 minutes. You can edit your submission until the
                deadline.
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                to="/timeline"
                className="inline-flex items-center rounded-sm border border-on-dark/25 bg-on-dark/5 px-5 py-3 text-sm font-semibold text-on-dark backdrop-blur transition-colors hover:bg-on-dark/10"
              >
                View timeline
              </Link>
              <Link
                to="/register"
                onMouseMove={handleGlow}
                className="btn-glow group inline-flex items-center gap-2 rounded-sm bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent/90"
              >
                Start registration{" "}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </Reveal>
        </section>
      </div>
    </SiteLayout>
  );
}
