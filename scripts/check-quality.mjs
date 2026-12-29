import assert from "node:assert/strict";
import {
  seriesCache,
  sample,
  sensitivity,
  output,
  validateStudy,
} from "../lib/simulator.ts";
import {
  afterStep,
  decisionBeforeSynthesis,
  repair,
} from "../lib/workflows.ts";
import { completion, metrics } from "../lib/quality.ts";
import { prepareAgent } from "../lib/agents.ts";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const root = mkdtempSync(path.join(tmpdir(), "atlas-agents-"));
for (const role of ["atlas-planner", "atlas-reviewer", "atlas-evidence"]) {
  assert.equal(prepareAgent(root, role), role);
  writeFileSync(path.join(root, ".agents", "agents", role + ".md"), "changed");
  assert.throws(() => prepareAgent(root, role));
}
const s = validateStudy({
  title: "Kiosk",
  outcome: "Time",
  unit: "s",
  driver: { name: "Basket", unit: "items", min: 1, max: 100 },
  start: 10,
  factors: [
    { name: "Entry", unit: "s/item", min: 1, max: 10 },
    { name: "Setup", unit: "s", min: 0, max: 50 },
  ],
  conditions: [
    { name: "Scan", values: [3, 15] },
    { name: "Menu", values: [6, 10] },
  ],
  formula: ["x", "a", "*", "b", "+"],
  assumption: "Hypothesis",
  limit: "No participants",
});
assert.deepEqual(output(s, 10), [45, 70]);
const test = sensitivity(s);
assert(
  test.consistent &&
    !test.negative &&
    test.changes.includes("Basket") &&
    test.changes.includes("Entry"),
);
const cache = seriesCache();
assert.equal(cache(s).reused, 0);
s.conditions[0].values[0] = 6;
const next = cache(s);
assert.equal(next.reused, 1);
assert.deepEqual(next.points, sample(s));
s.formula = ["x", "a", "*", "b", "-"];
assert.equal(cache(s).reused, 0);
assert(sensitivity(s).negative);
const checker = {
  kind: "checker",
  round: 1,
  result: "DEFECT: UNITS convert minutes to seconds\nCHECK: REVISE",
};
const t = {
  steps: [
    { kind: "maker", role: "Methodologist", result: "draft" },
    checker,
    { kind: "judge" },
  ],
  events: [],
  buildStudy: true,
};
assert.match(completion(t), /calibration/);
afterStep(t, checker);
assert.match(t.steps[2].task, /recompute/);
t.steps[2].result = "changed";
t.steps[3].result = checker.result;
afterStep(t, t.steps[3]);
assert.match(decisionBeforeSynthesis(t), /same issue/);
assert.equal(t.steps.length, 5);
assert.equal(metrics(t).retries, 1);
assert.equal(repair("DEFECT: SOURCE quote missing").code, "SOURCE");
console.log(
  "Passed kiosk regression, unchanged branch reuse, stale formula invalidation, repeated defects, agent profile integrity and metrics.",
);
import { priorPdf } from "../lib/fulltext.ts";
const paper = { id: "a", origin: "PDF", abstract: "Sample", title: "Test" };
const previous = {
  question: "Same",
  access: { private: true },
  sources: [paper],
  readings: { 1: { at: 5, passages: [{ section: "PDF", text: "Sample" }] } },
};
const current = {
  question: "Same",
  access: { private: true },
  sources: [{ id: "extra" }, paper],
};
const turns = [previous, current];
assert.equal(priorPdf(turns, current, paper).at, 5);
assert.equal(
  priorPdf(turns, current, { ...paper, abstract: "Different" }),
  undefined,
);
current.question = "Changed";
assert.equal(priorPdf(turns, current, paper), undefined);
current.question = "Same";
current.access = undefined;
assert.equal(priorPdf(turns, current, paper), undefined);
import { differences, pendingVersion, resolveVersion } from "../lib/version.ts";
const reference = structuredClone(s);
for (const mutate of [
  (v) => (v.outcome = "Total including payment"),
  (v) => (v.unit = "minutes"),
  (v) => (v.start = 8),
  (v) => (v.driver.min = 2),
  (v) => (v.driver.unit = "baskets"),
  (v) => (v.factors[0].max = 12),
  (v) => (v.conditions[0].values[0] = 4),
  (v) => v.conditions.reverse(),
  (v) => (v.formula[4] = "+"),
  (v) => (v.assumption = "Changed"),
  (v) => (v.limit = "Different"),
]) {
  const other = structuredClone(reference);
  mutate(other);
  assert(differences(reference, other).length > 0);
  for (const choice of ["keep", "approve"]) {
    const turn = {
      buildStudy: true,
      time: 100,
      status: "waiting",
      events: [{}],
      version: { base: reference, proposed: other },
    };
    assert(pendingVersion(turn));
    assert.throws(() => resolveVersion(turn, choice, 100, 0));
    assert.throws(() => resolveVersion(turn, choice, 101, 1));
    assert.throws(() => resolveVersion(turn, choice));
    assert.equal(turn.simulation, undefined);
    resolveVersion(turn, choice, 100, 1);
    assert.equal(turn.simulation, choice === "keep" ? reference : other);
    assert.equal(turn.status, "done");
    assert(!pendingVersion(turn));
    assert.throws(() => resolveVersion(turn, choice, 100, 1));
  }
}
assert.deepEqual(differences(reference, structuredClone(reference)), []);
console.log(
  "Passed definition drift, explicit decisions, stale, missing and repeated approvals.",
);
import { compareBaseline } from "../lib/simulator.ts";
const extension = structuredClone(reference);
extension.factors.push({ name: "Recovery", unit: "s", min: 0, max: 10 });
extension.conditions.forEach((c) => c.values.push(2));
extension.formula.push("c", "+");
assert.equal(compareBaseline(reference, extension).status, "match");
extension.formula.push(1, "+");
assert.equal(compareBaseline(reference, extension).status, "mismatch");
extension.outcome = "Including payment";
assert.equal(compareBaseline(reference, extension).status, "drift");

import { taskGroups } from "../lib/taskGroups.ts";
{
  const original = {
    id: "base",
    title: "Same",
    turns: [
      {
        time: 1,
        buildStudy: true,
        question: "Test",
        simulation: { title: "Model" },
      },
    ],
  };
  const revision = {
    id: "new",
    turns: [
      {
        time: 2,
        buildStudy: true,
        baseline: { idea: "Test", study: { title: "Model" } },
      },
    ],
  };
  const unrelated = {
    ...original,
    id: "other",
    turns: [{ time: 1, question: "Test" }],
  };
  const duplicate = { ...original, id: "duplicate" };
  assert.equal(
    taskGroups({ voyages: [revision, original, unrelated] }).groups.length,
    2,
  );
  assert.equal(
    taskGroups({ voyages: [revision, original, duplicate] }).groups.length,
    3,
  );
  assert.equal(taskGroups({ voyages: [revision] }).groups.length, 1);
  assert.equal(
    taskGroups({
      voyages: [
        original,
        revision,
        { id: "child", parentTask: "new", turns: [{ time: 3 }] },
      ],
      labs: [{ kind: "builder", parentTask: "child", id: "run" }],
    }).byId.get("base").length,
    4,
  );
  console.log(
    "Passed revision grouping, ambiguous originals, saved runs and missing parents.",
  );
}
