/**
 * The two official Technothon problem statements and their framing, from the
 * NIOT problem-statement brief. Single source of truth for the /theme page and
 * the registration form's problem-statement selector.
 */

export const CHALLENGE_OBJECTIVE =
  "Identify and support innovative technologies for the collection of polymetallic nodules from depths ranging between 4,500 and 6,000 m i.e., deep-ocean operating conditions.";

export const OBJECTIVE_POINTS = [
  "Technical feasibility",
  "Scalability",
  "Operational reliability",
  "Energy efficiency",
  "Environmental sustainability",
  "Indigenous innovation",
  "Commercialisation potential",
] as const;

export const OPERATING_CONDITIONS: Array<[string, string]> = [
  ["Water depth", "4,500 – 6,000 m"],
  ["Hydrostatic pressure", "450 – 600 bar"],
  ["Ambient temperature", "2 – 4 °C"],
  ["Seafloor", "Soft cohesive sediment with less than 2 kPa shear strength"],
  ["Target material", "Polymetallic nodules"],
  ["Nodule size", "20 – 150 mm"],
  ["Nodule density", "1.6 – 1.8 g/cm³"],
  ["Nodule abundance", "10 – 15 kg/m²"],
  ["Collection capacity", "1.5 – 3 million tonnes / year"],
  [
    "Environmental Requirement",
    "Minimise sediment disturbance, plume generation, and ecosystem disruption while facilitating habitat recovery",
  ],
];

export type ProblemStatement = {
  id: "ps1" | "ps2";
  number: string;
  short: string;
  title: string;
  background: string;
  scope: string[];
  /** Rendered small + italic under the scope list (client request). */
  note: string;
  /** Illustration image path (served from /public). */
  image: string;
  imageAlt: string;
};

/** Shown at the foot of both problem statements, in smaller italic text. */
export const PS_ENCOURAGEMENT = "Novel ideas beyond the above are encouraged.";

export const PROBLEM_STATEMENTS: ProblemStatement[] = [
  {
    id: "ps1",
    number: "I",
    short: "With Vertical Riser Transport",
    title:
      "Development of mining system with Innovative Impact less Nodule Collection System with Vertical Riser Transport",
    background:
      "The conventional deep-sea mining architecture employs a tracked seabed collector coupled with a vertical riser and lifting system that transports nodules hydraulically or mechanically to a surface support vessel. While technically mature compared to other concepts, significant challenges remain in Collector efficiency, Sediment management, Hydraulic transport efficiency, Energy consumption, Reliability, System weight, Deployment logistics and Environmental footprint.",
    scope: [
      "Collector vehicle",
      "Pick-up mechanism",
      "Hydraulic collection head",
      "Mechanical collection head",
      "Nodule separation",
      "Water management",
      "Sediment rejection",
      "Intelligent navigation",
      "Autonomous operation",
      "Riser interface",
      "Pumping concepts",
      "Hybrid transport systems",
      "Energy optimisation",
      "Condition monitoring",
      "Modular architecture",
    ],
    note: PS_ENCOURAGEMENT,
    image: "/images/ps/ps1-riser-system.jpg",
    imageAlt: "Illustration of a deep-sea mining system with a vertical riser pipe connecting a seabed collector to a surface support vessel",
  },
  {
    id: "ps2",
    number: "II",
    short: "Without Vertical Riser",
    title:
      "Development of mining system with Innovative Impact less Nodule Collection System without Vertical Riser",
    background:
      "The use of a vertical riser constitutes one of the largest technical and economic challenges in deep-sea mining due to Capital cost, Deployment complexity, Hydrodynamic loading, Vessel dependency, Pumping power and Operational risks. Emerging concepts seek to eliminate the riser entirely through alternative transportation or storage strategies. Participants are invited to develop breakthrough concepts capable of collecting and transporting polymetallic nodules without relying on a conventional riser system.",
    scope: [
      "Autonomous underwater transport systems",
      "Shuttle vehicles",
      "Mining crawlers with storage capability",
      "Autonomous carrier robots",
      "Swarm robotics",
      "Modular transport pods",
      "Seafloor buffering stations",
      "Lift capsules",
      "Buoyancy-assisted transport",
      "Underwater charging concepts",
      "Hybrid mining concepts",
      "Docking Systems",
      "Novel transportation mechanisms",
    ],
    note: PS_ENCOURAGEMENT,
    image: "/images/ps/ps2-autonomous-crawlers.jpg",
    imageAlt: "Illustration of autonomous underwater crawler vehicles collecting nodules without a vertical riser, operating in a shuttle cycle",
  },
];

export const COMMON_REQUIREMENTS: Array<{ group: string; items: string[] }> = [
  {
    group: "Mechanical design",
    items: [
      "Pressure-resistant systems",
      "Corrosion resistance",
      "Modular construction",
      "Reliability",
    ],
  },
  {
    group: "Electrical systems",
    items: ["Power architecture", "Redundancy", "Sensors", "Underwater connectors"],
  },
  {
    group: "Control systems",
    items: ["Autonomous navigation", "Position estimation", "Mission planning"],
  },
  {
    group: "Environmental Considerations",
    items: [
      "Sediment disturbance",
      "Plume mitigation",
      "Biodiversity protection",
      "Habitat recovery",
      "Noise reduction",
      "Energy efficiency",
    ],
  },
];

export const DELIVERABLES = {
  stageI: [
    "Concept note",
    "Technical description",
    "Novelty assessment",
    "Preliminary design",
    "Functional architecture",
    "System block diagram",
    "Preliminary performance assessment",
    "Estimated Technology Readiness Level (TRL)",
    "Development roadmap",
  ],
  stageII: [
    "Detailed Project Report (DPR)",
    "Engineering design",
    "Mathematical models",
    "System simulations",
    "Design calculations",
    "CAD models",
    "Risk assessment",
    "Failure mode analysis",
    "Environmental impact assessment",
    "Prototype development plan",
    "Cost estimation",
    "Technology development schedule",
  ],
} as const;
