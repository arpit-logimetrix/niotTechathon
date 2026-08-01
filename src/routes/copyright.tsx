import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/policy-page";

export const Route = createFileRoute("/copyright")({
  head: () => ({
    meta: [
      { title: "Copyright Policy — Technothon 2026" },
      {
        name: "description",
        content:
          "Copyright, content ownership and reuse policy for the Technothon 2026 website, operated by NIOT.",
      },
    ],
  }),
  component: () => (
    <PolicyPage
      eyebrow="Legal"
      title="Copyright Policy"
      updated="07 July 2026"
      intro={
        <p>
          Material on this website is the property of the National Institute of Ocean Technology
          (NIOT) / Ministry of Earth Sciences, Government of India, unless otherwise stated. This
          page explains how the content may be used.
        </p>
      }
      sections={[
        {
          heading: "Content ownership",
          body: (
            <p>
              Text and design on this website are owned and maintained by NIOT. The photograph of
              the Matsya-6000 submersible is courtesy of NIOT / Ministry of Earth Sciences. Other
              illustrative deep-sea technology photographs are reused from Wikimedia Commons under
              their respective open licences (see “Imagery and open data” below). The NIOT emblem,
              the State Emblem of India and related insignia are protected and may not be reproduced
              without authorisation.
            </p>
          ),
        },
        {
          heading: "Reproduction of content",
          body: (
            <p>
              Textual material may be reproduced free of charge for non-commercial and educational
              purposes provided it is reproduced accurately, not used in a misleading context, and
              the source is acknowledged as “Technothon 2026, NIOT / Ministry of Earth Sciences.”
              Where any content is identified as owned by a third party, permission must be obtained
              from the copyright holder concerned.
            </p>
          ),
        },
        {
          heading: "Imagery and open data",
          body: (
            <p>
              Government imagery and datasets, where reused, are made available under the Government
              Open Data Licence — India (GODL-India), which requires attribution. Illustrative
              deep-sea imagery is reused from Wikimedia Commons: the deep-sea ROV survey and the
              instrument-deployment photographs are works of the U.S. National Oceanic and
              Atmospheric Administration (NOAA) in the public domain. The polymetallic-nodule
              photograph is © Hannes Grobe / AWI, licensed CC BY-SA 4.0. The specific licence terms
              of each asset take precedence.
            </p>
          ),
        },
        {
          heading: "Emblem usage",
          body: (
            <p>
              The State Emblem of India is used on this website in its official capacity as a
              Government of India initiative and is governed by the State Emblem of India
              (Prohibition of Improper Use) Act, 2005. It may not be copied or used elsewhere
              without authorisation.
            </p>
          ),
        },
      ]}
    />
  ),
});
