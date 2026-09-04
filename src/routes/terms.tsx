import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/policy-page";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms and Conditions — Technothon 2026" },
      {
        name: "description",
        content:
          "Terms and conditions, evaluation policy, disclaimer and hyperlinking policy for the Technothon 2026 website, operated by NIOT.",
      },
    ],
  }),
  component: () => (
    <PolicyPage
      eyebrow="Legal"
      title="Terms and Conditions"
      updated="04 September 2026"
      intro={
        <p>
          These Terms and Conditions govern your access to and use of the Technothon 2026 website, operated
          by the National Institute of Ocean Technology (NIOT). By using this website you agree to
          these terms. If you do not agree, please do not use the site.
        </p>
      }
      sections={[
        {
          heading: "1. Use of the website",
          body: (
            <p>
              This website is provided to inform prospective participants about the Technothon
              Challenge and to accept team registrations. You agree to use it only for lawful
              purposes and not to disrupt, damage, or gain unauthorised access to the site or its
              underlying systems.
            </p>
          ),
        },
        {
          heading: "2. Eligibility and registration",
          body: (
            <p>
              Registration is subject to the eligibility criteria and rules set out on the
              Guidelines page. You are responsible for the accuracy of the information you submit.
              Submitting false information, or plagiarised or infringing content, may lead to
              disqualification.
            </p>
          ),
        },
        {
          heading: "3. One team per organisation",
          body: (
            <p>
              Each participating organisation may field one team through a single account. A team
              may enter one or both problem statements, submitting separately for each, but an
              organisation may not register more than one team.
            </p>
          ),
        },
        {
          heading: "4. Intellectual property in submissions",
          body: (
            <p>
              You and your team retain ownership of the intellectual property in your submission.
              NIOT reserves a non-exclusive, royalty-free right to reference submissions in official
              reports and publications relating to the challenge. Full IP terms are set out in the
              Guidelines.
            </p>
          ),
        },
        {
          heading: "5. Disclaimer",
          body: (
            <p>
              While every effort is made to keep the information on this website accurate and
              up-to-date, it is provided on an “as is” basis without warranty of any kind. NIOT and
              the Ministry of Earth Sciences do not accept liability for any loss or damage arising
              from the use of, or reliance on, the information or availability of this website. In
              the event of any conflict between website content and official challenge documents,
              the official documents prevail.
            </p>
          ),
        },
        {
          heading: "6. Hyperlinking policy",
          body: (
            <>
              <p>
                <span className="font-medium text-foreground">Links to external sites:</span> this
                website may link to third-party websites (for example NIOT, MoES and other
                Government of India portals). We have no control over, and are not responsible for,
                the content or privacy practices of those sites. Their inclusion does not imply
                endorsement.
              </p>
              <p>
                <span className="font-medium text-foreground">Links to this website:</span> you may
                link to pages of this website without prior permission, provided the link does not
                misrepresent the challenge or imply endorsement of your content or services. You may
                not frame our pages or present them within another site’s look and feel.
              </p>
            </>
          ),
        },
        {
          heading: "7. Decisions and disputes",
          body: (
            <p>
              In the event of any discrepancy, dispute or question of interpretation arising in
              connection with the challenge, the decision of the National Institute of Ocean
              Technology (NIOT), Chennai shall be final and binding on all participants. These terms
              are governed by the laws of India, and any disputes are subject to the exclusive
              jurisdiction of the courts at Chennai, Tamil Nadu.
            </p>
          ),
        },
        {
          heading: "8. Selection of Proofs of Concept",
          body: (
            <p>
              Selection of the submitted Proofs of Concept shall be based on the evaluation and
              recommendation of the duly constituted Committee. A proposal will be considered for
              selection only if it satisfactorily addresses the requirements of the relevant
              problem statement and meets the prescribed evaluation criteria. If none of the
              proposals are found to meet the requirements of the problem statement, NIOT shall
              act in accordance with the recommendations and directions of the Committee. The
              decision of the Committee shall be final and binding.
            </p>
          ),
        },
      ]}
    />
  ),
});
