import assert from "node:assert/strict";
import {
  setupFor,
  validSetup,
  simulationRequest,
  evaluate,
  summary,
  receipt,
  experimentBrief,
} from "../lib/experiment.ts";
assert(simulationRequest("Simulate baseline vs audio vs vibration"));
assert(simulationRequest("I will create the experiment lab here"));
assert(
  simulationRequest(
    "I want to create an experiment lab for comparing two search interfaces",
  ),
);
assert(!simulationRequest("Find papers about simulations"));
const setup = setupFor("Simulate baseline vs audio vs vibration", "alerts");
assert.deepEqual(
  setup.options.map((o) => o.name),
  ["baseline", "audio", "vibration"],
);
assert.deepEqual(
  evaluate(setup, 0).map((o) => o.total),
  [3, 6, 12],
);
assert.deepEqual(
  evaluate(setup, 100).map((o) => o.total),
  [15, 10, 5],
);
assert.deepEqual(summary(setup).lowest, ["baseline"]);
assert.deepEqual(summary({ ...setup, mix: 80 }).lowest, ["vibration"]);
const timing = setupFor("Study form completion");
assert.equal(evaluate(timing)[0].total, 30);
assert.equal(summary({ ...timing, mix: 0 }).lowest[0], "Design C");
const same = {
  ...timing,
  options: timing.options.map((o) => ({ ...o, first: 12, second: 12 })),
};
assert.equal(summary(same).lowest.length, 3);
for (const x of [-1, 101, NaN, Infinity])
  assert.throws(() => evaluate({ ...setup, mix: x }));
assert(
  !validSetup({
    ...setup,
    options: [setup.options[0], ...setup.options.slice(0, 2)],
  }),
);
assert(!validSetup({ ...setup, source: " " }));
const run = {
  setup,
  choice: "Hold",
  note: "Check false alerts separately.",
  at: "2026-12-21T11:00:00Z",
};
assert.deepEqual(receipt(run), receipt(structuredClone(run)));
assert.equal(receipt(run).observedParticipants, 0);
assert.equal(receipt(run).sensitivity.length, 5);
for (const fact of [
  run.note,
  run.choice,
  run.at,
  setup.question,
  "No participants",
])
  assert(experimentBrief(run).includes(fact));
console.log(
  "Passed local experiment bounds, ties, mix reversals, provenance and crew briefing.",
);
import {
  benchmark,
  initialDesign,
  routeBrief,
  weather,
  walk,
  poseAt,
  atMetre,
  timingProposal,
  pedestrian,
  routeRecord,
  isMobility,
} from "../lib/routes.ts";
const d = initialDesign(),
  baseline = benchmark(d);
assert(isMobility("compare Glide and WeWALK"));
assert.deepEqual(benchmark(structuredClone(d)), baseline);
assert.deepEqual(
  benchmark({ ...d, n: 100 }).totals[0].slice(0, 30),
  baseline.totals[0],
);
// Zero overhead lead is an absent channel. It cannot report a successful cue.
assert.equal(baseline.rows[0].byType[1], d.counts[1]);
assert(Math.abs(baseline.rows[0].expected - 5.8) < 1e-8);
assert.deepEqual(baseline.totals[1], baseline.totals[2]);
assert.notDeepEqual(benchmark({ ...d, seed: 144 }).preview, baseline.preview);
assert.equal(new Set(baseline.preview.map((e) => e.m)).size, 17);
const extreme = benchmark({
  ...d,
  rates: [
    [100, 100, 100],
    [0, 0, 0],
    [0, 100, 0],
  ],
});
assert.deepEqual(
  extreme.rows.map((x) => [x.mean, x.delta, x.sd]),
  [
    [17, 0, 0],
    [0, -17, 0],
    [3, -14, 0],
  ],
);
assert.equal(benchmark({ ...d, counts: [0, 0, 0] }).rows[2].expected, 0);
for (const patch of [
  { counts: [1, 16, 2] },
  { rates: [[101, 0, 0], ...d.rates.slice(1)] },
  { n: 0 },
  { seed: NaN },
])
  assert.throws(() => benchmark({ ...d, ...patch }));
const rt = {
  design: d,
  decision: "Hold",
  feedback: "Revisit crowd assumptions",
  at: run.at,
};
assert.equal(routeRecord(rt).participants, 0);
assert(routeBrief(rt).includes(rt.feedback) && routeBrief(rt).length < 4000);
console.log(
  "Passed paired routes, reproducibility, nested samples, boundaries and human feedback.",
);
import {
  validateStudy,
  parseProposal,
  output,
  sample,
} from "../lib/simulator.ts";
import { interaction } from "../lib/studies/interaction.ts";
import { computing } from "../lib/studies/computing.ts";

for (const s of [interaction, computing]) {
  assert.deepEqual(validateStudy(s), s);
  assert.deepEqual(parseProposal(JSON.stringify(s)).study, s);
  assert.equal(sample(s).length, 101);
}
assert.deepEqual(output(interaction, 6), [18, 17.2, 17.3]);
assert.deepEqual(output(computing, 41), [338, 223, 241]);

for (const formula of [
  ["a", "b", "*"],
  ["x", "a", "b", "*"],
  ["x", "a", "+", "b", "/"],
  ["x", "a", "b", "eval", "+"],
  ["x", "a", "b", "*", "d", "+", "+"],
]) {
  assert.throws(() => validateStudy({ ...interaction, formula }));
}
assert.throws(() => parseProposal('{"script":"console.log(1)"}'));
assert.throws(() => validateStudy({ ...computing, start: 1e10 }));
assert.throws(() =>
  validateStudy({
    ...computing,
    conditions: [computing.conditions[1], computing.conditions[1]],
  }),
);
assert(
  parseProposal('{"unsupported":"Which measurable outcome?"}').unsupported,
);
console.log(
  "Passed two academic field models, bounded arithmetic and unsafe output rejection.",
);
import { studyGap } from "../lib/studyBrief.ts";
const scope = "Human–Computer Interaction";
assert.equal(studyGap("Create an experiment lab", scope).studyDetail, "Topic");
assert.equal(
  studyGap("Build a simulator for reading", scope).studyDetail,
  "Comparison",
);
assert.equal(
  studyGap("Compare audio vs vibration", scope).studyDetail,
  "Outcome",
);
assert.equal(
  studyGap("Compare audio vs vibration by missed cues", scope),
  undefined,
);
assert(simulationRequest("我想创建一个实验室，对比两种导航方式的漏检率"));
assert.equal(
  studyGap("我想创建一个实验室，对比两种导航方式的漏检率", scope),
  undefined,
);
assert(
  parseProposal(JSON.stringify({ ...interaction, outcome: "Trust score" }))
    .unsupported,
);
import { originalIdea, revisionPrefix } from "../lib/studyBrief.ts";
const idea = "Compare two interfaces by completion time.";
const updated =
  revisionPrefix +
  JSON.stringify({
    idea,
    study: computing,
    feedback: "Revisit the assumed rates",
  });
assert.equal(originalIdea(updated), idea);
assert.equal(studyGap(updated, scope), undefined);
assert.equal(
  studyGap(
    "创建一个实验室\n主题: 白杖\n比较条件: 白杖、WeWALK 与 Glide\n结果指标: 漏检提示",
    scope,
  ),
  undefined,
);

const emptyStreet = benchmark({ ...d, counts: [0, 0, 0] });
for (const j of emptyStreet.journeys) {
  assert(Math.abs(j.seconds - 80) < 1e-8);
  assert.equal(j.contacts.length, 0);
}
const identical = benchmark({
  ...d,
  lead: d.lead.map(() => d.lead[0]),
  delay: [0.8, 0.8, 0.8],
});
assert.deepEqual(identical.measures[0], identical.measures[2]);
assert.deepEqual(identical.journeys[0], identical.journeys[1]);
for (const mode of Object.keys(weather)) {
  const r = benchmark({ ...d, weather: mode });
  assert.deepEqual(r.preview, baseline.preview);
  for (const j of r.journeys) {
    assert(
      Math.abs(
        j.seconds - j.stopped - j.length / (d.pace * weather[mode].pace),
      ) < 1e-8,
    );
    assert.equal(poseAt(j, j.seconds).m, 100);
    assert.equal(poseAt(j, j.seconds).x, 0);
    assert.equal(
      new Set(j.contacts.map((c) => c.person)).size,
      j.contacts.length,
    );
    for (const [k, p] of j.points.entries()) {
      assert(Math.abs(p.x) < 1.9);
      if (k) assert(p.t > j.points[k - 1].t && p.m >= j.points[k - 1].m);
    }
    for (const e of r.preview.filter((e) => e.kind !== 2)) {
      assert(poseAt(j, atMetre(j, e.m)).x < -0.9);
    }
  }
}
const cross = {
  kind: 2,
  m: 15,
  phase: 12,
  vx: 1,
  vm: 0,
  missed: [true, true, true],
};
assert.equal(walk(d, [cross], 2).contacts.length, 1);
assert.deepEqual(pedestrian(cross, 12, []), { x: 0, m: 15 });
assert(pedestrian({ ...cross, vx: 0, vm: -1 }, 13, []).m < 15);
assert(pedestrian({ ...cross, vx: -1 }, 13, []).x < 0);
assert(
  walk(d, [{ ...cross, missed: [false, false, false] }], 2).contacts.length ===
    0,
);
const suggested = {
  lead: d.lead,
  delay: [0, 0.5, 1.3],
  reason: "Stress-test slower steering.",
};
assert.deepEqual(
  timingProposal(routeBrief(rt), "TIMING " + JSON.stringify(suggested)).timing
    .delay,
  suggested.delay,
);
assert.equal(
  timingProposal(
    routeBrief(rt),
    "TIMING " + JSON.stringify({ ...suggested, delay: [-1, 2, 3] }),
  ).timing,
  undefined,
);
assert(
  !timingProposal("Other question", "TIMING " + JSON.stringify(suggested)),
);
assert.equal(initialDesign("雨天白杖").weather, "Rain");
assert.equal(initialDesign("white cane in fog").weather, "Fog");
assert.equal(
  studyGap(
    "Test navigation\nLet the crew propose the remaining comparison and measure for review.",
    scope,
  ),
  undefined,
);
console.log(
  "Passed timed journeys, weather pairing, trajectory clearance, moving contacts, equal profiles, proposal validation and delegation.",
);

assert.equal(initialDesign("walk at 1.6 m/s").pace, 1.6);
for (const e of baseline.preview.filter((e) => e.kind === 2)) {
  const pos = pedestrian(e, 0, baseline.preview);
  assert(!pos || Math.hypot(pos.m, pos.x) >= 1.5);
}
const swapped=benchmark({...d,lead:[...d.lead].reverse(),delay:[...d.delay].reverse()});
assert.deepEqual(swapped.measures[0],baseline.measures[2]);
assert.deepEqual(swapped.measures[2],baseline.measures[0]);
assert.deepEqual(benchmark({...d,n:100}).measures[1].slice(0,30),baseline.measures[1]);
console.log("Passed profile swap and nested paired travel-time tests.");
