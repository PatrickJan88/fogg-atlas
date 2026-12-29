export const modes = ["Autonomous", "Review plan", "Step by step"] as const;
export type Mode = (typeof modes)[number];
export const modeName = (m: Mode) =>
  m === "Review plan" ? "Ask me first" : m === "Autonomous" ? "Automatic" : m;
export const modeTips = [
  "Let the crew work until the answer is ready. Pause anytime.",
  "Check the plan and suggest changes before the crew starts.",
  "Ask before each search or agent action.",
];
import { roles, type Role } from "./roles";
export { roles, type Role };
export type Paper = {
  pmcid?: string;
  id: string;
  title: string;
  authors: string;
  year: string;
  venue: string;
  url: string;
  abstract: string;
  origin: string;
};
export type SearchLog = {
  query: string;
  index: string;
  at: number;
  error?: string;
  hits: string[];
};
export type SearchLane = {
  reserve?: { title: string; url: string }[];
  added?: string[];
  agent: string;
  logs: SearchLog[];
  papers: { n: number; paper: Paper }[];
  unique: number;
  usable: number;
  expanded: boolean;
};
export type Passage = {
  section: "Methods" | "Results" | "Discussion" | "Body" | "PDF";
  location: string;
  text: string;
};
export type Reading = {
  at: number;
  pmcid?: string;
  via?: string;
  doi?: string;
  passages: Passage[];
  issue?: string;
};
export type EvidenceCheck = {
  basis?: "Abstract" | Passage["section"];
  location?: string;
  context?: string;
  line: string;
  n: number;
  status: "supported" | "partial" | "unsupported" | "unverified";
  quote: string;
  reason: string;
};
export type Step = {
  difficulty?: "simple" | "routine" | "standard" | "complex" | "critical";
  deliverable?: string;
  kind?:
    | "delegation"
    | "worker"
    | "maker"
    | "checker"
    | "handoff"
    | "map"
    | "reduce"
    | "reply"
    | "board"
    | "audit"
    | "verify"
    | "judge";
  batch?: number;
  round?: number;
  role: Role | "Search" | "Head of PM";
  task: string;
  provider?: string;
  result?: string;
  completedAt?: number;
  model?: string;
  searchLabels?: string[];
  stance?: string;
};
export type ScoutResult = {
  model: string;
  time: number;
  query: string;
  scope: "web" | "x";
  text: string;
  links: string[];
};
export type Turn = {
  completion?: string;
  stalled?: boolean;
  language?: "en" | "zh-CN";
  buildStudy?: boolean;
  version?: import("./version").Revision;
  baseline?: {
    study: import("./simulator").Study;
    at: string;
    feedback: string;
    idea: string;
  };
  simulation?: import("./simulator").Study;
  assignments?: Record<string, string>;
  freeCrew?: boolean;
  routerFailed?: boolean;
  readings?: Record<number, Reading>;
  searches?: SearchLane[];
  queries?: string[];
  checkpoint?: string;
  evidenceChecks?: EvidenceCheck[];
  concerns?: string[];
  limitsAccepted?: boolean;
  access?: { scope: string; count: number; private: boolean };
  clarify?: { question: string; choices: string[] };
  revisionOf?: number;
  unchanged?: boolean;
  grok?: ScoutResult;
  events?: TaskEvent[];
  brief?: { query: string; specialists: Role[] };
  kimi?: { model: string; text: string; time: number };
  openrouter?: { model: string; text: string; time: number };
  deepseek?: { model: string; text: string; time: number };
  mistral?: { model: string; text: string; time: number };
  workflow?: Workflow;
  audit?: LocalModel;
  findings?: {
    role: string;
    note: string;
    at?: number;
    source?: string;
    records?: number[];
  }[];
  methods?: Workflow[];
  routeReason?: string;
  lightweight?: boolean;
  abstractOnly?: boolean;
  rubric?: string;
  screenFirst?: boolean;
  verifyDraft?: boolean;
  accepted?: boolean;
  question: string;
  mode: Mode;
  steps: Step[];
  sources: Paper[];
  status: "running" | "waiting" | "done" | "paused" | "error";
  message: string;
  time: number;
  external: boolean;
  reviewer: boolean;
  target: Role | "Auto";
  gem?: { paperId: string; why: string };
};
export type TaskEvent = {
  at: number;
  type: "start" | "result" | "control" | "system" | "review";
  step?: number;
  provider?: string;
  role?: string;
  detail?: string;
  guidance?: string;
  from?: number[];
  records?: number[];
  checks?: string[];
  review?: "kimi" | "deepseek" | "mistral" | "grok" | "openrouter";
};
export const vehicles = [
  "balloon",
  "rail",
  "steamer",
  "clipper",
  "omnibus",
  "riverboat",
] as const;
export type Vehicle = (typeof vehicles)[number];
export const fleet: Record<Vehicle, string> = {
  balloon: "Hot air balloon",
  rail: "Steam train",
  steamer: "Ocean steamer",
  clipper: "Clipper ship",
  omnibus: "Horse-drawn omnibus",
  riverboat: "Riverboat",
};
export const vehicleArt = (scene: number, ride: Vehicle = "balloon") =>
  ride === "balloon" ? "/balloon" + scene + ".png" : "/" + ride + ".png";
export type Voyage = {
  parentTask?: string;
  field?: import("./fields").Field;
  region?: string;
  vehicle?: Vehicle;
  factory?: number;
  id: string;
  title: string;
  scene: number;
  updated: number;
  turns: Turn[];
  notes: string;
  noteStamp?: NoteStamp;
  board?: Board;
};
export type State = {
  labs?: import("./labHistory").SavedLab[];
  voyages: Voyage[];
  found?: Paper[];
  library: Paper[];
  codex: boolean;
  agy: boolean;
};
export const localModels = ["qwen3:8b", "deepseek-r1:8b"] as const;
export type LocalModel = (typeof localModels)[number];
export const workflows = [
  "Orchestrator",
  "Maker-checker",
  "Map-reduce",
  "Handoff",
  "Shared board",
  "Debate",
] as const;
export type Workflow = (typeof workflows)[number];
import locations from "./stops.json";
export const stops = locations as [
  string,
  string,
  number,
  number,
  number,
  string,
  number,
][];
// Keep original scene IDs stable for existing voyages.
export const continents = [
  "Americas",
  "Europe",
  "Africa",
  "Asia",
  "Oceania",
] as const;
export const cities = [5, 60, 14, 61, 2, 8, 17, 62];
export const atNight = (scene: number) => cities.indexOf(scene) >= 4;
export function transport(_scene: number): Vehicle {
  return "balloon";
}
export function backdrop(scene: number, night = atNight(scene)) {
  if (scene === 17) return night ? "/stockholm.png" : "/city-17-day.png";
  if (night !== atNight(scene) && [14, 60, 61, 41, 62].includes(scene))
    return "/city-" + scene + (night ? "-night" : "-day") + ".png";
  return scene === 14
    ? "/paris.png"
    : scene === 41
      ? "/bangkok.png"
      : "/" + (night ? "night" : "land") + stops[scene][6] + ".png";
}
export const scenes = stops.map(
  ([name], i) =>
    [
      "Alpine Express",
      "Pacific Crossing",
      "Twilight Port",
      "Dragon River",
      "Porcelain Hills",
      "Sakura Bay",
      "Flamenco Sunset",
      "Cape Coast",
      "Harbour Lights",
      "Sugarloaf Bay",
    ][i] ?? name,
);
export const presets: [string, string, Role][] = [
  ["Find papers", "Find papers and summarise the evidence on ", "Librarian"],
  ["Find open questions", "Identify gaps in the research on ", "Critic"],
  ["Design a study", "Design a study to investigate ", "Methodologist"],
  ["Debate an idea", "Debate both sides using evidence on ", "Advocate"],
  [
    "Compare methods",
    "Compare research methods for studying ",
    "Methodologist",
  ],
  ["Compare theories", "Compare theories that explain ", "Theorist"],
  ["Check originality", "Check prior research for ideas similar to ", "Critic"],
  ["Review evidence", "Review conflicting evidence on ", "Librarian"],
];
export type NoteStamp = { at: number; source: string };
export type Assessment = {
  stamp?: NoteStamp;
  decision: "Review" | "Include" | "Exclude";
  finding: string;
  method: string;
};
export type Board = Record<string, Assessment>;
export const factories = [
  {
    name: "Compare methods",
    crew: ["Methodologist", "Critic"],
    task: "Compare the methods, samples and measures in these papers. Explain the trade-offs and what cannot be inferred.",
  },
  {
    name: "Review a paper",
    crew: ["Methodologist", "Critic"],
    task: "Simulate a peer review of the selected research. Independently assess the contribution, validity and limitations, then propose constructive revisions. Explicitly flag missing evidence.",
  },
  {
    name: "Explore theories",
    crew: ["Theorist", "Librarian"],
    task: "Compare theories to the supplied evidence. Identify competing explanations and unanswered questions.",
  },
  {
    name: "Debate a claim",
    crew: ["Advocate", "Critic"],
    task: "Debate the strength of the evidence for the central claim. Give both sides, then explain which points still require human judgment.",
  },
] as const;
export function outsideAgent(t: Turn, step?: Step) {
  if (
    !step ||
    step.kind === "audit" ||
    ["Director", "Head of PM", "Search"].includes(step.role)
  )
    return;
  const name = t.assignments?.[step.role];
  return name && name !== "Codex" && name !== "Gemini" ? name : undefined;
}
export function usesGemini(
  role: Step["role"],
  reviewer: boolean,
  factory?: number,
  assignments?: Turn["assignments"],
) {
  if (
    role !== "Director" &&
    role !== "Head of PM" &&
    role !== "Search" &&
    assignments?.[role]
  )
    return reviewer && assignments[role] === "Gemini";
  return (
    reviewer &&
    (role === "Head of PM" ||
      role === "Critic" ||
      (factory === 2 && role === "Librarian"))
  );
}
export function destination(q: string) {
  const contains = (s: string) =>
    (
      " " +
      q
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^\p{L}]+/gu, " ") +
      " "
    ).includes(
      " " + s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase() + " ",
    );
  const cities = stops
    .map(([name], i) => (contains(name) ? i : -1))
    .filter((i) => i >= 0);
  if (cities.length) return cities.length === 1 ? cities[0] : null;
  const countries = [...new Set(stops.map((s) => s[1]).filter(contains))];
  if (countries.length)
    return countries.length === 1
      ? stops.findIndex((s) => s[1] === countries[0])
      : null;
  const alias: Record<string, number> = {
    japanese: 5,
    spanish: 6,
    chinese: 3,
    swedish: 17,
    swiss: 0,
    usa: 10,
    uk: 2,
    korea: 29,
    german: 15,
    french: 14,
    brasil: 9,
    turkey: 35,
    uae: 36,
    indian: 33,
  };
  for (const [s, n] of Object.entries(alias)) if (contains(s)) return n;
  if (/日本|京都/.test(q)) return 5;
  if (/中国|中國|桂林/.test(q)) return 3;
  return null;
}
export function cargo(data: State) {
  const items = new Map<string, Paper>();
  for (const v of data.voyages)
    if (v.factory == null)
      for (const t of v.turns)
        if (t.status === "done")
          for (const s of t.sources)
            if (v.board?.[s.id]?.decision !== "Exclude" && !items.has(s.id))
              items.set(s.id, s);
  return [...items.values()];
}

export function roleName(role?: string) {
  return role === "Head of PM"
    ? "Project manager"
    : role === "Search"
      ? "Paper search"
      : (role ?? "Crew");
}
