import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Technothon 2026" },
      {
        name: "description",
        content:
          "Frequently asked questions about the Technothon 2026 on Sustainable Deep Sea Mining.",
      },
      { property: "og:title", content: "FAQ — Technothon 2026" },
      { property: "og:description", content: "Answers to common questions." },
    ],
  }),
  component: FaqPage,
});

const faqs = [
  {
    q: "Who can participate?",
    a: "Industries, industrial partners, MSMEs, startups, incubation centres, faculty members and professors from academic or research institutions.",
  },
  {
    q: "Can students participate?",
    a: "No. Students are not eligible to participate, as per the challenge SOP.",
  },
  {
    q: "Can I apply for both problem statements?",
    a: "Yes. The two problem statements are independent — you may enter one or both. A separate submission is required for each, and each is evaluated independently.",
  },
  {
    q: "How many Stage I winners are selected?",
    a: "Up to four teams are selected as Stage-I winners, each with a provisional ₹5 lakh award.",
  },
  {
    q: "How many Stage II winners are selected?",
    a: "Up to two teams are selected for the Stage-II award of ₹50 lakh each.",
  },
  {
    q: "When is the ₹5 lakh released?",
    a: "The Stage-I award is released only after successful submission of the Stage-II Detailed Project Report (DPR) — irrespective of whether the team is selected for Stage II.",
  },
  {
    q: "What happens if I don't submit the DPR?",
    a: "The Stage-I award is provisional and contingent on DPR submission. Failure to submit the DPR, an incomplete DPR, or submission beyond the timeline without prior approval may result in forfeiture of the Stage-I award.",
  },
  {
    q: "Who owns the Intellectual Property?",
    a: "IPR remains entirely with the participant. NIOT receives only an evaluation licence, treats submissions as confidential, and makes no commercial use without the participant's permission.",
  },
  {
    q: "Is Stage II money released in one installment?",
    a: "No. Award funds are released milestone-wise, against the agreed project milestones.",
  },
];

function FaqPage() {
  return (
    <SiteLayout>
      <PageHeader flush eyebrow="FAQ" title="Frequently asked questions" />
      <DeepSection>
        <section className="relative mx-auto max-w-3xl px-4 py-16 lg:px-8">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <Reveal key={i} as="div" delay={i * 60}>
                <AccordionItem value={`item-${i}`} className="border-on-dark/10">
                  <AccordionTrigger className="text-left text-base font-semibold hover:text-accent">
                    {f.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-on-dark/70">{f.a}</AccordionContent>
                </AccordionItem>
              </Reveal>
            ))}
          </Accordion>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}
