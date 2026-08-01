/**
 * Curtain Raiser event details — single source of truth for the homepage
 * announcement banner and the /event page. Values marked TENTATIVE are to be
 * confirmed by NIOT.
 */
export const CURTAIN_RAISER = {
  kicker: "Launch Ceremony",
  title: "Deep Sea Mining Technothon 2026",
  dateLabel: "3 August 2026",
  // Client PDF: date revised to 3 August 2026; exact time to be confirmed per
  // NIOT's minute-to-minute programme (10:30 AM on the revised leaflet).
  dateTentative: false,
  timeLabel: "10:30 AM IST",
  venue: "Panikkar Hall, National Institute of Ocean Technology, Chennai",
  mode: "In person (NIOT Chennai) with live virtual streaming",
  tagline: "Innovating beneath the waves, empowering the nation above.",
  // Client to confirm the live-stream / registration URL for the ceremony.
  streamUrl: "" as string,
} as const;
