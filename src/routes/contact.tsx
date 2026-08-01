import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";
import { Mail, Phone, MapPin } from "lucide-react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Technothon 2026" },
      {
        name: "description",
        content: "Get in touch with the Technothon 2026 organising committee at NIOT.",
      },
      { property: "og:title", content: "Contact — Technothon 2026" },
      { property: "og:description", content: "Contact the organising committee." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow="Contact"
        title="Get in touch"
        lead="For queries about registration, submissions, or partnerships, reach out to the organising committee."
      />
      <DeepSection>
        <section className="relative mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-2 lg:px-8">
          <Reveal className="glass-card p-8">
            <h2 className="text-xl font-semibold text-foreground">Organising Committee</h2>
            <ul className="mt-6 space-y-4 text-sm text-muted-foreground">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-secondary" />
                <span>
                  National Institute of Ocean Technology,
                  <br />
                  Pallikaranai, Chennai — 600100,
                  <br />
                  Tamil Nadu, India
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-secondary" />
                <a href="mailto:technothon@niot.res.in" className="hover:text-foreground">
                  technothon@niot.res.in
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 text-secondary" />
                <span>+91 44 6678 3300</span>
              </li>
            </ul>
          </Reveal>
          <Reveal delay={100} className="glass-card p-8">
            <h2 className="text-xl font-semibold text-foreground">
              Privacy notice (DPDP Act, 2023)
            </h2>
            <p className="mt-4 text-sm text-muted-foreground">
              The personal data you provide during registration is collected solely for the purpose
              of processing your participation in the Technothon 2026. Data is stored in India, is
              not shared with third parties, and will be deleted at the end of Stage 2 evaluation.
              You may request access, correction, or deletion at any time by writing to{" "}
              <a
                className="text-accent underline hover:text-accent/80"
                href="mailto:technothon@niot.res.in"
              >
                technothon@niot.res.in
              </a>
              .
            </p>
          </Reveal>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
