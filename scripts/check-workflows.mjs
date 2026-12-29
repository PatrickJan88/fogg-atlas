import assert from "node:assert/strict";
import {
  chooseFlow,
  schedule,
  afterStep,
  priorSteps,
  selectedEvidence,
} from "../lib/workflows.ts";
const examples = {
  Orchestrator: "Compare two designs",
  "Maker-checker": "Peer review my study",
  Handoff: "Triage the request",
  "Map-reduce": "Screen these papers",
  Debate: "Debate the strength of the evidence",
  "Shared board": "Track conflicting results",
};
function create(flow, audit) {
  const t = {
    steps: [{ role: "Director", result: "Plan" }],
    question: examples[flow],
    reviewer: true,
    target: "Auto",
    sources: [],
    audit,
  };
  t.workflow = chooseFlow(t);
  assert.equal(t.workflow, flow);
  schedule(t, ["Methodologist", "Critic"], {
    Methodologist: "Methods",
    Critic: "Evaluate",
  });
  assert.equal(t.steps.at(-1).kind, "judge");
  return t;
}
for (const flow of Object.keys(examples)) {
  const t = create(flow);
  assert.ok(!t.steps.some((s) => s.kind === "audit"));
  assert.ok(t.steps[1].task);
}
for (const buildStudy of [false, true]) {
  const t = { ...create("Orchestrator"), buildStudy, steps: [{ role: "Director" }] };
  schedule(t, ["Critic", "Methodologist"], { Methodologist: "Model", Critic: "Audit" });
  const reviewer = t.steps.find(s => s.role === "Critic");
  const author = t.steps.find(s => s.role === "Methodologist");
  if (buildStudy) {
    assert.ok(t.steps.indexOf(author) < t.steps.indexOf(reviewer));
    assert.match(reviewer.task, /Recalculate one example/);
  }
  assert.deepEqual(priorSteps(t, reviewer), []);
  author.result = "15 seconds + 3 seconds per item";
  author.provider = "Codex";
  author.completedAt = 123;
  assert.deepEqual(priorSteps(t, reviewer), buildStudy ?
    [["Methodologist", author.result, { at: 123, source: "Codex" }]] : []);
  reviewer.result = "45 seconds at 10 items";
  assert.deepEqual(priorSteps(t, author), []);
}
const maker = create("Maker-checker");
for (let j = 1; j <= 3; j++) {
  const m = maker.steps[j * 2 - 1],
    c = maker.steps[j * 2];
  assert.equal(m.kind, "maker");
  assert.equal(c.kind, "checker");
  m.result = "Draft " + j;
  assert.ok(priorSteps(maker, c).some((a) => a[1] === m.result));
  c.result = "CHECK: REVISE";
  afterStep(maker, c);
}
assert.equal(maker.steps.length, 8);
assert.match(maker.steps[6].result, /human review/);
const pass = create("Maker-checker");
pass.steps[2].result = "CHECK: PASS";
afterStep(pass, pass.steps[2]);
assert.equal(pass.steps.length, 4);
const chain = create("Handoff");
for (const [i, role] of ["Librarian", "Theorist", "Advocate"].entries()) {
  const s = chain.steps[i + 1];
  s.result = "NEXT: " + role;
  afterStep(chain, s);
}
assert.equal(chain.steps.filter((s) => s.kind === "handoff").length, 3);
assert.equal(chain.steps[2].role, "Librarian");
assert.equal(chain.steps.at(-2).role, "Critic");
const debate = create("Debate");
debate.steps[1].result = "case";
assert.equal(priorSteps(debate, debate.steps[2]).length, 1);
assert.equal(priorSteps(debate, debate.steps.at(-1)).length, 2);
const map = create("Map-reduce");
map.sources = Array.from({ length: 7 }, (_, i) => ({
  title: String(i),
  abstract: "sample",
}));
const batches = map.steps
  .filter((s) => s.kind === "map")
  .map((s) => selectedEvidence(map, s).map((e) => e.source));
assert.deepEqual(batches, [
  [1, 3, 5, 7],
  [2, 4, 6],
]);
const board = create("Shared board", "qwen3:8b");
board.steps[1].result = "Gap";
afterStep(board, board.steps[1]);
assert.equal(board.findings[0].note, "Gap");
assert.equal(board.steps.at(-2).kind, "audit");
console.log(
  "Passed workflow routing, partitioning, verdicts, handoffs, shared findings, debate isolation and optional review.",
);

import { assignCrew, needsApproval } from "../lib/workflows.ts";
const PM = {
  workflow: "Orchestrator",
  assignments: [
    { role: "Theorist", task: "Compare theories." },
    { role: "Critic", task: "Look for contradictory claims." },
  ],
  criteria: "Verify attribution.",
};
const pending = () => ({
  brief: { query: "interaction", specialists: ["Methodologist"] },
  reviewer: true,
  mode: "Review plan",
  steps: [
    { role: "Director", result: "Define scope." },
    { role: "Head of PM", kind: "delegation" },
  ],
  question: "Compare two designs",
  sources: [],
  target: "Auto",
  external: true,
  workflow: "Orchestrator",
});
const descriptions = {
  Theorist: "Theory.",
  Critic: "Challenge.",
  Methodologist: "Methods.",
};
const team = pending();
assert(!needsApproval(team, team.steps[0]));
assignCrew(team, descriptions, undefined, PM);
assert(needsApproval(team, team.steps[1]));
assert.deepEqual(
  team.steps.map((s) => s.role),
  ["Director", "Head of PM", "Search", "Theorist", "Critic", "Director"],
);
assert(team.steps[3].task.includes("Compare theories."));
assert(
  priorSteps(team, team.steps.at(-1)).some(([, v]) => v.includes(PM.criteria)),
);
team.mode = "Step by step";
assert(needsApproval(team, team.steps[0]));
team.mode = "Autonomous";
assert(!needsApproval(team, team.steps[1]));
const fallback = pending();
fallback.reviewer = false;
assignCrew(fallback, descriptions);
assert.equal(fallback.steps[1].provider, "Codex");
assert.equal(fallback.steps[3].role, "Methodologist");
assert(needsApproval(fallback, fallback.steps[1]));
const forced = pending();
assignCrew(forced, descriptions, 1, PM);
assert.equal(forced.workflow, "Maker-checker");
assert.equal(forced.steps[2].role, "Methodologist");
assert(!forced.steps.some((s) => s.role === "Search"));
const invalid = pending();
invalid.question = "Debate this claim";
assert.throws(() =>
  assignCrew(invalid, descriptions, undefined, {
    ...PM,
    assignments: PM.assignments.slice(0, 1),
  }),
);
assert.equal(invalid.steps.length, 2);
assert(!invalid.steps[1].result);
console.log(
  "Passed PM assignments, director criteria, approval gates, retry safety, workshop constraints and Codex fallback.",
);

import {
  citationWarnings,
  recordEvent,
  guidance,
  checkTask,
} from "../lib/activity.ts";
const transcript = {
  time: 1,
  sources: [
    { abstract: "full" },
    { abstract: "" },
    { abstract: "another batch" },
  ],
};
recordEvent(transcript, { type: "control", guidance: "Compare outcomes." });
recordEvent(transcript, {
  type: "control",
  guidance: "Keep locations unknown.",
});
assert.equal(
  guidance(transcript),
  "Compare outcomes.\nKeep locations unknown.",
);
assert.throws(() => checkTask(transcript, 2, 2), /task changed/);
assert.throws(() => checkTask(transcript, 1, 1), /task changed/);
checkTask(transcript, 1, 2);
assert.equal(citationWarnings(transcript, "claim [1]", [1, 2]).length, 0);
const checks = citationWarnings(
  transcript,
  "claim [1, 2, 3] and [4] [4]",
  [1, 2],
);
assert.equal(checks.length, 3);
assert.match(checks[0], /metadata/);
assert.match(checks[1], /outside/);
console.log(
  "Passed task history, guidance, stale approval and source number checks.",
);
import { adaptPlan, methodLabel } from "../lib/workflows.ts";
import { simpleEdit, useSmall, lightModel } from "../lib/routing.ts";
const hybrid = pending();
hybrid.question =
  "Debate this claim and then peer review the recommendation against a checklist.";
hybrid.brief.specialists = ["Advocate", "Critic"];
assignCrew(hybrid, descriptions, undefined, {
  ...PM,
  workflow: "Debate",
  assignments: [
    { role: "Advocate", task: "Argue the case." },
    PM.assignments[1],
  ],
});
assert.equal(methodLabel(hybrid), "Debate → Draft and check");
hybrid.sources = map.sources;
adaptPlan(hybrid);
adaptPlan(hybrid);
assert.equal(methodLabel(hybrid), "Screen papers → Debate → Draft and check");
assert.equal(hybrid.steps.filter((s) => s.kind === "map").length, 2);
assert.equal(hybrid.steps.filter((s) => s.kind === "maker").length, 1);
const [a, b] = hybrid.steps.filter((s) => s.kind === "worker");
const [ra, rb] = hybrid.steps.filter((s) => s.kind === "reply");
hybrid.steps.find((s) => s.kind === "reduce").result = "Merged";
a.result = "yes";
assert(!priorSteps(hybrid, b).some((s) => s[1] === "yes"));
assert(priorSteps(hybrid, b).some((s) => s[1] === "Merged"));
b.result = "no";
ra.result = "rebuttal";
assert.deepEqual(
  priorSteps(hybrid, rb)
    .slice(-2)
    .map((s) => s[1]),
  ["yes", "no"],
);
rb.result = "reply";
assert(priorSteps(hybrid, hybrid.steps.at(-1)).some((s) => s[1] === "reply"));
const board2 = create("Shared board");
board2.sources = map.sources;
const note = board2.steps[1];
note.provider = "Codex";
note.result = "Contradictory samples [1, 2] and [3], verify [99]";
afterStep(board2, note);
assert.deepEqual(board2.findings[0].records, [1, 2, 3]);
assert.equal(board2.findings[0].at, note.completedAt);
assert.match(board2.findings[0].source, /Codex/);
const edit = {
  ...pending(),
  question: "Rewrite this sentence: We tested our prototype twice.",
};
assert(simpleEdit({ turns: [edit] }, edit));
for (const q of [
  "Debate the evidence",
  "Rewrite and verify citations: My first draft.",
  "Peer review my study",
  "Compare two designs",
])
  assert(!simpleEdit({ turns: [edit] }, { ...edit, question: q }));
assert(!simpleEdit({ turns: [edit] }, { ...edit, sources: map.sources }));
assert(!simpleEdit({ turns: [edit, edit] }, edit));
assert(!useSmall(hybrid, rb));
assert(!useSmall(hybrid, hybrid.steps.at(-1)));
assert(
  useSmall(
    hybrid,
    hybrid.steps.find((s) => s.kind === "map"),
  ),
);
assert.equal(
  lightModel({ models: [{ slug: "gpt-6-luna", visibility: "hide" }] }),
  undefined,
);
assert.equal(
  lightModel({ models: [{ slug: "gpt-6-luna", visibility: "list" }] }),
  "gpt-6-luna",
);
console.log(
  "Passed mixed plans, post-search updates, debate isolation and replies, note provenance and lightweight routing.",
);
import { difficulty, freeSpecialist } from "../lib/workflows.ts";
import { directAbstract } from "../lib/routing.ts";
const billed = { ...pending(), freeCrew: true };
assignCrew(billed, descriptions, undefined, {
  ...PM,
  assignments: [
    {
      role: "Librarian",
      task: "Extract the sample sizes.",
      difficulty: "routine",
      deliverable: "One count per source.",
    },
    {
      role: "Critic",
      task: "Judge causal inference.",
      difficulty: "complex",
      deliverable: "A list of confounders.",
    },
  ],
});
const extract = billed.steps.find((x) => x.role === "Librarian"),
  validity = billed.steps.find((x) => x.role === "Critic");
assert.equal(difficulty(extract), "routine");
assert(freeSpecialist(billed, extract));
assert(!freeSpecialist(billed, validity));
assert(!freeSpecialist(billed, { ...validity, difficulty: "routine" }));
assert(!freeSpecialist(billed, { ...extract, kind: "checker" }));
assert(!freeSpecialist({ ...billed, freeCrew: false }, extract));
assert(extract.task.includes("One count per source."));
const compact = JSON.stringify(priorSteps(billed, extract));
assert(compact.includes(PM.criteria) && !compact.includes("confounders"));
assert(
  JSON.stringify(priorSteps(billed, billed.steps.at(-1))).includes(
    "confounders",
  ),
);
const paper = {
  origin: "Zotero",
  abstract: "Text for a single reference. ".repeat(5),
};
const request = {
  ...pending(),
  question: "Summarize this abstract.",
  external: false,
  sources: [paper],
};
assert(directAbstract({ turns: [] }, request));
for (const changes of [
  { external: true },
  { question: "Summarize this abstract and evaluate it." },
  { sources: [paper, paper] },
  { sources: [{ ...paper, origin: "PDF" }] },
  { audit: "qwen" },
  { target: "Critic" },
])
  assert(!directAbstract({ turns: [] }, { ...request, ...changes }));
console.log(
  "Passed task-level difficulty, minimum context and single abstract scope.",
);
import {
  levels,
  assignmentLevel,
  decisionBeforeSynthesis,
} from "../lib/workflows.ts";
for (const level of levels) {
  const step = { ...extract, difficulty: level };
  assert.equal(difficulty(step), level);
  assert.equal(
    freeSpecialist(billed, step),
    ["simple", "routine", "standard"].includes(level),
  );
}
assert.equal(
  assignmentLevel(
    { ...billed, lightweight: true, events: [] },
    { kind: "judge", role: "Director", task: "Edit" },
  ),
  "simple",
);
assert.equal(
  difficulty({ ...extract, task: "Assess participant risk" }),
  "critical",
);
assert.equal(difficulty({ ...extract, kind: "verify" }), "complex");
assert.equal(
  decisionBeforeSynthesis({
    question: "",
    steps: [
      { kind: "checker", round: 3, result: "CHECK: PASS", task: "check" },
      { kind: "judge", task: "summarise" },
    ],
  }),
  undefined,
);
assert.match(
  decisionBeforeSynthesis({
    question: "",
    steps: [
      { kind: "checker", round: 3, result: "CHECK: REVISE", task: "check" },
      { kind: "judge", task: "summarise" },
    ],
  }),
  /Three checks/,
);
