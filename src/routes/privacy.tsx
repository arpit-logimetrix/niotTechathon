import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/policy-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Technothon 2026" },
      {
        name: "description",
        content:
          "How the Technothon 2026, run by NIOT, collects, uses and protects your personal data under the Digital Personal Data Protection Act, 2023.",
      },
    ],
  }),
  component: () => (
    <PolicyPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated="07 July 2026"
      intro={
        <p>
          This Privacy Policy explains how the National Institute of Ocean Technology (NIOT), an
          autonomous institute under the Ministry of Earth Sciences, Government of India, collects,
          uses, stores and protects the personal data you provide when you register for or interact
          with the Technothon 2026. It is issued in accordance with the Digital Personal Data
          Protection Act, 2023 (DPDP Act).
        </p>
      }
      sections={[
        {
          heading: "1. Data we collect",
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Team and participant details: team name, institution, category, and for each member
                — name and email address.
              </li>
              <li>Team leader contact details: name, email address and phone number.</li>
              <li>
                Submission content: proposal title, the innovation / novelty write-up, and the
                proposal document (PDF) you attach.
              </li>
              <li>Consent records and the timestamp of your submission.</li>
              <li>
                For organiser accounts: email address and authentication credentials (passwords are
                stored only as salted hashes by our authentication provider).
              </li>
            </ul>
          ),
        },
        {
          heading: "2. Purpose and lawful basis",
          body: (
            <p>
              Your personal data is collected and processed solely to administer your participation
              in the Technothon 2026 — including evaluating submissions, communicating with teams,
              and announcing results. Processing is based on the consent you provide at the point of
              registration (DPDP Act, s.6). You may withdraw consent at any time; withdrawal will
              result in your registration being removed and your team becoming ineligible.
            </p>
          ),
        },
        {
          heading: "3. Storage, retention and location",
          body: (
            <p>
              Data is stored on managed database infrastructure and is retained only for the
              duration of the challenge and its evaluation. Registration data will be deleted at the
              close of Stage 2 evaluation unless a longer period is required by law. Access is
              restricted to authorised members of the organising committee.
            </p>
          ),
        },
        {
          heading: "4. Sharing and disclosure",
          body: (
            <p>
              We do not sell or rent your personal data. It is not shared with third parties except
              (a) service providers who process data on our behalf under contract, (b) where
              required by law or a competent authority, or (c) with your explicit consent.
            </p>
          ),
        },
        {
          heading: "5. Your rights (Data Principal rights)",
          body: (
            <p>
              Under the DPDP Act you have the right to access, correct, update, and erase your
              personal data, to withdraw consent, and to grievance redressal. To exercise any of
              these rights, write to the organising committee at technothon@niot.res.in.
            </p>
          ),
        },
        {
          heading: "6. Security",
          body: (
            <p>
              We apply reasonable technical and organisational safeguards — including row-level
              database access controls, encrypted transport (HTTPS), and role-based administrator
              access — to protect your data against unauthorised access, alteration or disclosure.
            </p>
          ),
        },
        {
          heading: "7. Grievance officer",
          body: (
            <p>
              For any concern regarding the processing of your personal data, contact the Grievance
              Officer, Technothon Organising Committee, NIOT, Pallikaranai, Chennai — 600100, or
              email technothon@niot.res.in. [Placeholder — the named Grievance Officer and contact
              are to be confirmed by NIOT.]
            </p>
          ),
        },
        {
          heading: "8. Changes to this policy",
          body: (
            <p>
              This policy may be updated to reflect changes in law or practice. The current version
              and its last-updated date are always published on this page.
            </p>
          ),
        },
      ]}
    />
  ),
});
