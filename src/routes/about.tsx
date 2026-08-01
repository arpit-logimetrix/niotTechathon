import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About the Technothon 2026 — NIOT" },
      {
        name: "description",
        content: "About NIOT's Technothon 2026 on Innovation in Deep Sea Mining Technologies.",
      },
      { property: "og:title", content: "About — Technothon 2026" },
      {
        property: "og:description",
        content: "Learn about the Technothon 2026 organised by NIOT.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow="About the Challenge"
        title="A national platform for engineering the deep ocean"
        lead="Technothon 2026 is a single-edition national innovation competition organised by the National Institute of Ocean Technology (NIOT) under the Ministry of Earth Sciences, Government of India."
      />
      <DeepSection>
        <section className="relative mx-auto max-w-4xl px-4 py-16 lg:px-8">
          <div className="prose prose-invert max-w-none">
            <Reveal as="div">
              <h2 className="text-2xl font-bold text-foreground">Our mandate</h2>
              <p className="mt-4 text-muted-foreground">
                India's Deep Ocean Mission is a flagship programme aimed at exploring and
                sustainably utilising the resources of the deep sea in the Indian deep ocean and
                beyond. Technothon 2026 promotes development of innovative ideas from the country's
                brightest researchers and innovators to address the engineering, environmental, and
                operational problems that this mission entails.
              </p>
            </Reveal>
            <Reveal as="div" delay={80}>
              <h2 className="mt-10 text-2xl font-bold text-foreground">Who can participate</h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>· Industries and industrial partners</li>
                <li>· MSMEs and startups</li>
                <li>· Incubation centres</li>
                <li>· Faculty members and professors from academic / research institutions</li>
              </ul>
              <p className="mt-4 font-medium text-foreground">
                Students are not eligible to participate.
              </p>
            </Reveal>
            <Reveal as="div" delay={160}>
              <h2 className="mt-10 text-2xl font-bold text-foreground">Organiser</h2>
              <p className="mt-4 text-muted-foreground">
                The National Institute of Ocean Technology (NIOT), Chennai, is an autonomous R&D
                institute under the Ministry of Earth Sciences, Government of India, established to
                develop reliable indigenous technology to solve engineering problems associated with
                the harvesting of non-living and living resources in the Indian deep ocean.
              </p>
            </Reveal>
          </div>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
