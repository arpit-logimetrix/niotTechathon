import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/policy-page";

export const Route = createFileRoute("/accessibility")({
  head: () => ({
    meta: [
      { title: "Accessibility Statement — Technothon 2026" },
      {
        name: "description",
        content:
          "Accessibility commitment and features of the Technothon 2026 website, aligned to GIGW and WCAG 2.1.",
      },
    ],
  }),
  component: () => (
    <PolicyPage
      eyebrow="Accessibility"
      title="Accessibility Statement"
      updated="07 July 2026"
      intro={
        <p>
          The Technothon 2026 website is committed to ensuring accessibility for all users,
          including persons with disabilities, in line with the Guidelines for Indian Government
          Websites (GIGW) and the Web Content Accessibility Guidelines (WCAG) 2.1 at Level AA.
        </p>
      }
      sections={[
        {
          heading: "Accessibility features",
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>A “Skip to main content” link at the top of every page.</li>
              <li>Adjustable text size (A- / A / A+) in the top identity bar.</li>
              <li>Keyboard-navigable menus, forms and controls with visible focus outlines.</li>
              <li>Descriptive alternative text on informative images.</li>
              <li>
                A “Reduce motion” option in the footer for users who prefer a calmer, static
                experience.
              </li>
              <li>Sufficient colour contrast for text against its background.</li>
              <li>Semantic headings and landmarks for assistive technologies.</li>
            </ul>
          ),
        },
        {
          heading: "Standards conformance",
          body: (
            <p>
              We are working towards full WCAG 2.1 Level AA conformance. Some third-party or media
              content may not yet be fully accessible. We are progressively addressing these. [A
              formal accessibility audit is recommended prior to public launch.]
            </p>
          ),
        },
        {
          heading: "Feedback and assistance",
          body: (
            <p>
              If you encounter any accessibility barrier on this website, or need any information in
              an alternative format, please contact us at technothon@niot.res.in and we will make
              reasonable efforts to provide the information or resolve the issue.
            </p>
          ),
        },
      ]}
    />
  ),
});
