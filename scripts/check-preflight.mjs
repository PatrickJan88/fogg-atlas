import assert from "node:assert/strict";
import { readTheme, themes, isDark, cityAt } from "../lib/appearance.ts";
import {
  clarify,
  needsMaterial,
  authorize,
  lookupPermission,
  blockSecrets,
  sensitive,
} from "../lib/preflight.ts";
assert(needsMaterial("Review my local PDF"));
assert(needsMaterial("Summarize my interview notes"));
assert(!needsMaterial("Summarize my interview notes: practice data"));
assert(!needsMaterial("Find public studies on reading."));
const presets = [["Find papers", "Find papers about "]];
assert.equal(readTheme(null), "Follow system");
assert.equal(readTheme("other"), "Follow system");
assert.deepEqual(themes, ["Follow system", "Light", "Dark"]);
assert.equal(readTheme("Sunrise & sunset"), "Follow system");
for (const dark of [true, false]) {
  const night = isDark(readTheme(null), dark);
  assert.equal(night, dark);
  assert(isDark(readTheme("Dark"), dark));
  assert(!isDark(readTheme("Light"), dark));
}
const cities = [5, 60, 14, 61, 2, 8, 17, 62];
let last;
for (let d = 1; d <= 366; d++) {
  const visited = new Set();
  for (let h = 0; h < 24; h += 3) {
    const start = new Date(2026, 0, d, h);
    const { scene, delay } = cityAt(cities, start);
    assert.notEqual(scene, last);
    assert.equal(
      start.getTime() + delay,
      new Date(2026, 0, d, h + 3).getTime(),
    );
    assert.equal(cityAt(cities, new Date(+start + delay - 1)).scene, scene);
    visited.add(scene);
    last = scene;
  }
  assert.deepEqual(visited, new Set(cities));
}
for (const [, prompt] of presets)
  assert(clarify(prompt, false, [prompt]).missingTopic);
assert(clarify("HCI", false, []).choices.length);
assert(clarify("Help me with research", false, []).missingTopic);
assert(!clarify("Do notifications affect attention?", false, []));
assert(!clarify("Compare the methods", true, []));
assert(!sensitive("Do students use their phones while reading?"));
assert(sensitive("Read my confidential notes."));
assert(sensitive("Person@example.com"));
assert.throws(() => blockSecrets("password = example_test_only"));
const d = { action: "start", notes: "", q: "" },
  v = { turns: [], notes: "" },
  t = {
    question: "Summarize this document",
    sources: [{ origin: "PDF", title: "Test", abstract: "Sample" }],
    steps: [],
    external: true,
  };
const ask = authorize(d, v, t);
assert.equal(ask.kind, "permission");
assert(!t.external);
const allowed = { ...d, permission: ask.token };
assert.throws(
  () => authorize(allowed, v, { ...t, question: "Compare these documents" }),
  /expired/,
);
assert.throws(() => authorize(allowed, v, t), /expired/);
const second = authorize(d, v, t);
assert(!authorize({ ...d, permission: second.token }, v, t));
v.turns.push(t);
assert(!authorize({ ...d, action: "resume" }, v, t));
v.notes = "More details";
assert.equal(authorize({ ...d, action: "resume" }, v, t).kind, "permission");
assert.equal(lookupPermission({ ...d, action: "zotero" }).kind, "permission");
assert.equal(
  lookupPermission({ ...d, action: "search", q: "person@example.com" }).kind,
  "permission",
);
console.log(
  "Passed system appearance, daily city shuffle, manual overrides, goal, private material, scoped permission and replay checks.",
);
