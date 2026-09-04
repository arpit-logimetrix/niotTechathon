import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHeader } from "@/components/site-layout";
import { DeepSection } from "@/components/deep-section";
import { Reveal } from "@/components/reveal";
import { ELIGIBLE_PARTICIPANTS } from "@/lib/stages";

export const Route = createFileRoute("/guidelines")({
  head: () => ({
    meta: [
      { title: "Guidelines — Technothon 2026" },
      {
        name: "description",
        content:
          "Eligibility, the two-stage evaluation, submission requirements, evaluation criteria, award release, agreement, milestones and IPR terms for the Technothon 2026, per the official SOP.",
      },
      { property: "og:title", content: "Guidelines — Technothon 2026" },
      {
        property: "og:description",
        content: "Eligibility, submissions, evaluation, awards and IPR.",
      },
    ],
  }),
  component: GuidelinesPage,
});

const STAGE_I = [
  "Proof of Concept (PoC)",
  "Concept brief",
  "Innovation / novelty write-up (in line with the problem statement)",
  "Schematic representation",
  "Engineering feasibility",
  "Scalability",
];

const STAGE_II = [
  "Detailed introduction of concept / novelty",
  "Detailed description of innovation",
  "Methodology / flow chart",
  "Simulations / analysis / analytical calculation",
  "2D or 3D drawings",
  "Lab-scale demonstration",
  "Estimated timeline",
  "Technology Readiness Level (TRL)",
  "A presentation of the DPR to the committee",
];

const STAGE_I_CRITERIA = [
  ["Concept briefing", "20%"],
  ["Innovation / novelty (write-up of at least 500 words)", "25%"],
  ["Schematic representation (line diagrams / drawings / animation)", "10–15%"],
  ["Feasibility (engineering feasibility)", "30%"],
  ["Scalability (as per the problem statement)", "5–10%"],
];

const STAGE_II_DIMENSIONS = [
  "Technical merit",
  "Feasibility",
  "Innovation",
  "Scalability",
  "Implementation strategy",
  "Commercial potential",
  "Relevance to the Technothon objectives",
];

function GuidelinesPage() {
  return (
    <SiteLayout>
      <PageHeader
        flush
        eyebrow="Guidelines"
        title="Rules of participation"
        lead="Read carefully before you register. All rules follow the official challenge SOP. Submissions that don't conform will be disqualified without review."
      />
      <DeepSection>
        <section className="relative mx-auto max-w-4xl px-4 py-16 lg:px-8">
          <div className="space-y-10">
            <Reveal>
              <Block title="Eligibility">
                <p>Participation is open only to:</p>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {ELIGIBLE_PARTICIPANTS.map((e) => (
                    <li key={e} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                      {e}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 font-medium text-foreground">
                  Students, either as individuals or as independent teams, are not eligible to
                  participate.
                </p>
              </Block>
            </Reveal>

            <Reveal delay={60}>
              <Block title="Participation in multiple problem statements">
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>The challenge comprises two distinct, independent problem statements.</li>
                  <li>You may submit a proposal for either one or both.</li>
                  <li>A separate submission is required for each problem statement.</li>
                  <li>
                    Each submission is evaluated independently. Participation in one neither
                    influences nor prejudices the other.
                  </li>
                  <li>
                    A participant may qualify for Stage I and/or Stage II in one or both problem
                    statements.
                  </li>
                </ul>
              </Block>
            </Reveal>

            <Reveal delay={100}>
              <Block title="Stage I — Proof of Concept (PoC)">
                <p>
                  Participants submit and demonstrate a Proof of Concept addressing the problem
                  statement. Your Stage-I submission should include:
                </p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5">
                  {STAGE_I.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <p className="mt-3">
                  Based on the evaluation, the top 10 teams per problem statement are shortlisted
                  for a PoC presentation (not more than one hour, in hybrid mode — date and time
                  will be intimated to the selected teams). A maximum of four (4) teams are then
                  selected as Stage-I awardees, each with a provisional award of ₹5,00,000.
                </p>
              </Block>
            </Reveal>

            <Reveal delay={140}>
              <Block title="Stage I — Evaluation criteria">
                <div className="overflow-hidden rounded-sm border border-on-dark/10">
                  {STAGE_I_CRITERIA.map(([c, w], idx) => (
                    <div
                      key={c}
                      className={
                        "flex items-center justify-between gap-4 px-4 py-3 text-sm " +
                        (idx % 2 ? "bg-on-dark/[0.03]" : "")
                      }
                    >
                      <span className="text-foreground">{c}</span>
                      <span className="shrink-0 font-semibold text-accent">{w}</span>
                    </div>
                  ))}
                </div>
              </Block>
            </Reveal>

            <Reveal delay={180}>
              <Block title="Stage II — Detailed Project Report (DPR)">
                <p>
                  Only Stage-I awardees participate in Stage II. Each prepares a comprehensive DPR
                  in the prescribed format covering:
                </p>
                <ul className="mt-2 grid list-disc gap-x-6 gap-y-1.5 pl-5 sm:grid-cols-2">
                  {STAGE_II.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <p className="mt-4 font-medium text-foreground">The DPR is evaluated for:</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {STAGE_II_DIMENSIONS.map((d) => (
                    <li
                      key={d}
                      className="rounded-full border border-on-dark/15 bg-on-dark/5 px-3 py-1 text-xs"
                    >
                      {d}
                    </li>
                  ))}
                </ul>
                <p className="mt-4">
                  Based on this evaluation, up to two (2) teams are selected for the Stage-II award
                  of ₹50,00,000 each.
                </p>
              </Block>
            </Reveal>

            <Reveal delay={220}>
              <Block title="Release of the Stage I award">
                <p>
                  The ₹5,00,000 Stage-I award is provisional. It is released only after successful
                  submission of the Stage-II DPR by the awardee, irrespective of whether the team is
                  selected for the Stage-II award.
                </p>
                <p className="mt-3">
                  Selection in Stage I does not entitle a participant to immediate disbursement.
                  Failure to submit the DPR, an incomplete DPR, or submission beyond the timeline
                  without prior approval may result in forfeiture of the Stage-I award.
                </p>
              </Block>
            </Reveal>

            <Reveal delay={260}>
              <Block title="Agreement with Stage II awardees">
                <p>
                  Stage-II awardees must execute a formal agreement with the Organising Authority
                  before release of the Stage-II award and commencement of project activities. The
                  agreement defines the scope of work, deliverables, milestones, timelines, payment
                  schedule, monitoring and review, IPR, confidentiality, ownership and licensing of
                  outputs, and termination provisions.
                </p>
                <p className="mt-3">
                  Failure or refusal to execute the agreement within the stipulated time may result
                  in cancellation of the Stage-II award and selection of an alternate team.
                </p>
              </Block>
            </Reveal>

            <Reveal delay={300}>
              <Block title="Milestone-based release of the Stage II award">
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    The Stage-II award is released in instalments against predefined project
                    milestones and acceptance of the corresponding deliverables.
                  </li>
                  <li>
                    Milestones, deliverables, timelines and the fund-release schedule are finalised
                    after DPR evaluation and form part of the agreement.
                  </li>
                  <li>
                    The Organising Authority may seek additional demonstrations, presentations, site
                    visits, inspections or documentation before approving any milestone.
                  </li>
                  <li>
                    Funds may be withheld, deferred, reduced or terminated for unsatisfactory
                    progress or non-compliance. Misused or unutilised funds are liable for recovery.
                  </li>
                </ul>
              </Block>
            </Reveal>

            <Reveal delay={340}>
              <Block title="Intellectual property (IPR)">
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    IPR in the PoC, DPR, underlying technologies, methodologies, designs, software
                    and innovations remains vested with the participant(s) and their institute,
                    unless otherwise agreed in writing.
                  </li>
                  <li>
                    By submitting, the participant grants the Organising Authority a non-exclusive,
                    royalty-free, non-transferable licence solely for evaluation, validation,
                    documentation and internal governmental / organisational review.
                  </li>
                  <li>
                    The Organising Authority maintains confidentiality and will not disclose,
                    reproduce, publish or commercially exploit submissions without the participant's
                    prior written consent, except where required by law or a competent authority.
                  </li>
                  <li>
                    Participants are responsible for ensuring their submissions do not infringe any
                    third party's IPR.
                  </li>
                </ul>
              </Block>
            </Reveal>

            <Reveal delay={380}>
              <Block title="Terms and conditions">
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    Selection of the submitted Proofs of Concept shall be based on the evaluation
                    and recommendation of the duly constituted Committee. A proposal will be
                    considered for selection only if it satisfactorily addresses the requirements of
                    the relevant problem statement and meets the prescribed evaluation criteria. If
                    none of the proposals are found to meet the requirements of the problem
                    statement, NIOT shall act in accordance with the recommendations and directions
                    of the Committee. The decision of the Committee shall be final and binding.
                  </li>
                  <li>
                    The decision of the Evaluation Committee / Jury at all stages is final and
                    binding.
                  </li>
                  <li>
                    The Organising Authority may modify the evaluation process, timelines, award
                    structure, or terms and conditions if considered necessary, without assigning
                    any reason.
                  </li>
                  <li>
                    Release of all awards is subject to compliance with the terms and conditions and
                    completion of all required documentation and formalities.
                  </li>
                  <li>
                    In case of any discrepancies, the judgement of NIOT Chennai shall be considered
                    as final. Concerned judicial body may be mentioned.
                  </li>
                  <li>
                    Each organization shall be entitled to nominate only one team for participation.
                  </li>
                </ul>
              </Block>
            </Reveal>
          </div>
        </section>
      </DeepSection>
    </SiteLayout>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass-card p-6">
      <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      <div className="mt-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </div>
  );
}
