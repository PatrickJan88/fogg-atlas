// Run against the local server. No CLI calls and no external searches.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const stops = JSON.parse(readFileSync("lib/stops.json", "utf8"));
const regions = JSON.parse(readFileSync("lib/map.json", "utf8"));
assert.equal(regions.length, 5);
assert.ok(stops.length >= 60);
for (const [i, r] of regions.entries()) {
  assert.ok(r.paths[0].length > 100, r.name + " is missing geography");
  assert.ok(
    stops.some((s) => s[2] === i),
    r.name + " needs a destination",
  );
}
const hashes = stops.map((s, i) => {
  readFileSync("public/land" + s[6] + ".png");
  return createHash("sha256")
    .update(readFileSync("public/balloon" + i + ".png"))
    .digest("hex");
});
assert.equal(new Set(hashes).size, stops.length);
const origin = "http://127.0.0.1:" + (process.env.FOGG_TEST_PORT || "3440");
async function rpc(action, changes = {}) {
  const response = await fetch(origin + "/api", {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      "X-Fogg": "atlas",
    },
    body: JSON.stringify({ action, ...changes }),
  });
  const result = await response.json();
  assert.ok(response.ok, result.error);
  return result;
}
const denied = await fetch(origin + "/api", {
  method: "POST",
  headers: { Origin: "https://example.net", "X-Fogg": "atlas" },
  body: "{}",
});
assert.equal(denied.status, 403);
const meta = {
  id: "metadata",
  title: "A paper without evidence",
  authors: "",
  url: "https://doi.org/10.1000/example",
  year: "2020",
  venue: "",
  origin: "Zotero",
  abstract: "",
};
const gated = await rpc("start", {
  question: "what does this paper main idea?",
  sources: [meta],
  freeCrew: true,
  reviewer: true,
  external: true,
});
assert(gated.missing && !gated.id);
assert.deepEqual(gated.missing.consent.items, ["10.1000/example"]);
await assert.rejects(
  rpc("findText", {
    sources: [{ ...meta, title: "Other" }],
    permission: gated.missing.consent.token,
  }),
  /expired/,
);
const tmp = await rpc("start", {
  question: "Check local test settings",
  scene: 60,
  region: "Asia",
  vehicle: "balloon",
  mode: "Step by step",
  external: false,
});
const id = tmp.id;
assert.match(id, /^[a-f0-9-]{36}$/);
const latest = (data) => data.voyages.find((v) => v.id === id);
try {
  assert.equal(latest(tmp).turns[0].status, "waiting");
  assert.equal(latest(tmp).turns[0].events[0].type, "system");
  assert.equal(latest(tmp).vehicle, "balloon");
  assert.equal(latest(tmp).region, "Asia");
  assert.equal(latest(await rpc("pause", { id })).turns[0].status, "paused");
  await rpc("notes", { id, notes: "Local check" });
  const logged = latest(await rpc("state")).turns[0];
  assert.deepEqual(
    logged.events.map((e) => e.type),
    ["system", "control", "control"],
  );
  await assert.rejects(
    rpc("resume", { id, taskTime: logged.time, cursor: 1 }),
    /task changed/,
  );
  assert.equal(latest(await rpc("state")).turns[0].status, "paused");
  assert.equal(latest(await rpc("state")).notes, "Local check");
  assert.match(latest(await rpc("state")).noteStamp.source, /Researcher/);
  assert.ok(latest(await rpc("state")).noteStamp.at > 0);
  assert.equal(latest(await rpc("state")).vehicle, "balloon");
  for (const asset of [
    "rail",
    "steamer",
    "clipper",
    "omnibus",
    "city-14-night",
    "city-60-night",
    "city-61-night",
    "city-17-day",
    "stockholm",
    "city-62-day",
    "night5",
    "night2",
    "night8",
    "night12",
    "riverboat",
    "bangkok",
    "paris",
    "hub0",
    "hub1",
    "hub2",
    "hub3",
    "viaduct",
    "harbor",
    "club",
  ]) {
    assert.ok(readFileSync("public/" + asset + ".png").length > 100);
  }
} finally {
  assert.equal(latest(await rpc("delete", { id })), undefined);
}
for (let factory = 0; factory < 4; factory++) {
  const payload = {
    factory,
    question: "Local factory preflight",
    mode: "Step by step",
    scene: stops.length - 1,
    external: true,
    sources: [
      {
        id: "testlocal",
        origin: "PDF",
        title: "Temporary document",
        authors: "",
        year: "",
        url: "",
        abstract: "Sample text.",
        venue: "",
      },
    ],
  };
  const request = await rpc("start", payload);
  assert.equal(request.ask.kind, "permission");
  assert(!request.id);
  const grant = { ...payload, permission: request.ask.token };
  const job = await rpc("start", grant);
  try {
    await assert.rejects(rpc("start", grant), /expired/);
    const v = job.voyages.find((v) => v.id === job.id);
    assert.equal(v.scene, stops.length - 1);
    assert.equal(v.factory, factory);
    assert.equal(v.turns[0].external, false);
    assert.equal(v.turns[0].status, "waiting");
    assert.equal(v.turns[0].sources.length, 1);
  } finally {
    await rpc("delete", { id: job.id });
  }
}
console.log(
  "Passed local checks for the five regions, distinct balloons, vehicle assets and persistence, request origin, approvals, pause, notes, deletion and four workshops with search disabled.",
);

const portraits = [
  "person0",
  ...Array.from({ length: 12 }, (_, i) => "crew-" + (i + 1)),
];
assert.equal(
  new Set(
    portraits.map((n) =>
      createHash("sha256")
        .update(readFileSync("public/" + n + ".png"))
        .digest("hex"),
    ),
  ).size,
  13,
);
for (const provider of ["deepseek", "mistral", "kimi", "grok", "openrouter"]) {
  const post = async (request, source = origin) =>
    fetch(origin + "/api/reviews", {
      method: "POST",
      headers: {
        Origin: source,
        "Content-Type": "application/json",
        "X-Fogg": "atlas",
      },
      body: JSON.stringify({ provider, request }),
    });
  assert.equal(
    (await post({ action: "status" }, "https://example.net")).status,
    403,
  );
  const review = {
    action: "review",
    id: crypto.randomUUID(),
    time: 1,
    packet: "unapproved",
  };
  assert.equal((await post(review)).status, 400);
  assert.equal((await post({ ...review, consent: true })).status, 400);
  assert.equal((await post({ ...review, decision: "preview" })).status, 401);
  assert.equal(
    (await post({ ...review, decision: { consent: true } })).status,
    400,
  );
  if (provider === "grok") {
    const scout = {
      action: "scout",
      id: review.id,
      time: 1,
      scope: "web",
      query: "Public topic",
    };
    assert.equal((await post(scout)).status, 400);
    assert.equal((await post({ ...scout, consent: true })).status, 400);
    assert.equal(
      (await post({ ...scout, consent: true, packet: "private" })).status,
      400,
    );
  }
  assert.equal((await post({ action: "connect", key: "invalid" })).status, 400);
  assert.deepEqual(await (await post({ action: "status" })).json(), {
    connected: false,
  });
}
console.log("Passed local review origin, consent and authentication checks.");

const beforeLabs = (await rpc("state")).labs;
const run = {
  kind: "quick",
  setup: {
    question: "Synthetic CI test",
    metric: "time",
    mix: 50,
    source: "Test",
    options: ["A", "B", "C"].map((name) => ({ name, first: 5, second: 6 })),
  },
  at: new Date().toISOString(),
  note: "",
  choice: "Hold",
};
const savedRun = (await rpc("saveLab", { snapshot: run })).labs.find(
  (l) => l.at === run.at,
);
assert(savedRun);
assert.deepEqual(savedRun.setup, run.setup);
assert.equal(
  (await rpc("deleteLab", { id: savedRun.id })).labs.length,
  beforeLabs.length,
);
console.log("Saved and removed one synthetic lab run.");
