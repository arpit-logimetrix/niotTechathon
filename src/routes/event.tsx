import { createFileRoute, Link } from "@tanstack/react-router";
import { Calendar, Clock, MapPin, Radio, ArrowRight } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";
import { CURTAIN_RAISER as E } from "@/lib/event";
import { handleGlow } from "@/lib/utils";

export const Route = createFileRoute("/event")({
  head: () => ({
    meta: [
      { title: "Curtain Raiser Ceremony — Technothon 2026" },
      {
        name: "description",
        content:
          "Curtain Raiser Ceremony of the Deep Sea Mining Technothon 2026 — 17 July 2026, NIOT Chennai, with live virtual streaming.",
      },
      { property: "og:title", content: "Curtain Raiser Ceremony — Technothon 2026" },
      {
        property: "og:description",
        content: "Join the launch of India's deep-sea mining Technothon.",
      },
    ],
  }),
  component: EventPage,
});

const DETAILS = [
  {
    icon: Calendar,
    label: "Date",
    value: E.dateTentative ? `${E.dateLabel} (tentative)` : E.dateLabel,
  },
  { icon: Clock, label: "Time", value: E.timeLabel },
  { icon: MapPin, label: "Venue", value: E.venue },
  { icon: Radio, label: "Mode", value: E.mode },
];

function EventPage() {
  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow={E.kicker}
        title="You are cordially invited"
        lead={`The National Institute of Ocean Technology invites you to the Curtain Raiser Ceremony of the ${E.title}.`}
      />
      <DeepSection>
        <section className="relative mx-auto max-w-5xl px-4 py-16 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <Reveal>
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                {E.kicker}
              </div>
              <h2 className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                {E.title}
              </h2>
              <p className="mt-4 text-on-dark/75">
                A national technology challenge to inspire innovative solutions for the sustainable
                exploration of deep-ocean mineral resources — in support of India's Blue Economy and
                the Deep Ocean Mission.
              </p>
              <p className="mt-4 italic text-on-dark/60">&ldquo;{E.tagline}&rdquo;</p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {DETAILS.map((d) => (
                  <div key={d.label} className="glass-card flex items-start gap-3 p-4">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-accent/10 text-accent">
                      <d.icon className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-widest text-on-dark/55">
                        {d.label}
                      </div>
                      <div className="mt-0.5 text-sm font-medium">{d.value}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {E.streamUrl ? (
                  <a
                    href={E.streamUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseMove={handleGlow}
                    className="btn-glow inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground shadow-lg transition-transform hover:-translate-y-0.5"
                  >
                    Join the live stream <ArrowRight className="h-4 w-4" />
                  </a>
                ) : (
                  <Link
                    to="/register"
                    onMouseMove={handleGlow}
                    className="btn-glow inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground shadow-lg transition-transform hover:-translate-y-0.5"
                  >
                    Register your team <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  to="/theme"
                  className="inline-flex items-center gap-2 rounded-sm border border-on-dark/25 bg-on-dark/5 px-6 py-3 text-sm font-semibold text-on-dark backdrop-blur transition-colors hover:bg-on-dark/10"
                >
                  View the problem statements
                </Link>
              </div>
            </Reveal>

            {/* Official invitation pamphlet — client uploads
                public/images/curtain-raiser.png (a transparent placeholder ships
                so nothing breaks until then). */}
            <Reveal delay={120}>
              <figure className="overflow-hidden rounded-md border border-on-dark/15 bg-on-dark/5">
                <img
                  src="/images/curtain-raiser.png"
                  alt="Curtain Raiser Ceremony invitation — Deep Sea Mining Technothon 2026"
                  className="w-full object-contain"
                />
                <figcaption className="border-t border-on-dark/10 px-4 py-2 text-center text-xs text-on-dark/55">
                  Official invitation
                </figcaption>
              </figure>
            </Reveal>
          </div>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
