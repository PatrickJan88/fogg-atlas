// Run from the app root. Never use live keys, real providers, or the user's task database.
process.env.NODE_ENV = "test";
const base = process.cwd();
const path = require("node:path"),
  fs = require("node:fs"),
  { EventEmitter } = require("node:events");
const ts = require(base + "/node_modules/typescript");
const { createRequire } = require("node:module");
const app = createRequire(base + "/package.json");
const root = fs.mkdtempSync(
  path.join(require("node:os").tmpdir(), "fogg-simulation-"),
);
process.chdir(root);
require.extensions[".ts"] = (m, f) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(f, "utf8"), {
      compilerOptions: {
        esModuleInterop: true,
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    f,
  );
const accounts = app("./lib/accounts.ts");
Object.assign(accounts, {
  codexUsage: async () => ({ credits: false, windows: [{ percent: 40 }] }),
  identity: async () => "Simulation",
  binary: (name) => "mock-" + name,
  matchesAccount: () => true,
  allowance: async () => 100,
  login: async () => {
    throw Error("Simulation only");
  },
  accounts: async () => ({
    codex: true,
    agy: "Simulation",
    matched: true,
    remaining: 100,
    local: [],
    connecting: [],
  }),
});
const sources = app("./lib/sources.ts");
const pilot = process.argv.includes("--pilot");
const passage = "The test measured time to resume reading after an alert.";
if (pilot) {
  app("./lib/fulltext.ts").openArticles = async (records) => {
    assert(records.some((r) => r.n === 1));
    return {
      1: {
        at: Date.now(),
        via: "Simulation",
        passages: [
          {
            section: "Results",
            location: "Practice Results, paragraph 1",
            text: passage,
          },
        ],
      },
    };
  };
}
const papers = [
  "Alerts during classroom reading",
  "Silent phones and task switching",
  "Interruptions in a laboratory reading task",
  "Learning with scheduled notification breaks",
].map((title, i) => ({
  title: "Example " + (i + 1) + " · " + title,
  id: "demo" + i,
  origin: "Simulation",
  abstract:
    "Fictional practice record. Students read a passage under different notification settings. The authors tracked time to return to reading. Long-term learning was not measured." +
    (pilot ? " Alert settings included sound." : ""),
  year: "2025",
  venue: "Simulation",
  authors: "Practice team",
  url: "",
}));
sources.search = async (q, signal, notify) => {
  notify?.("Crossref");
  return papers;
};
sources.zotero = async () => [];
let queries = 0;
sources.lookup = async (index, q) => {
  queries++;
  const a = q.includes("sound");
  return papers.slice(a ? 1 : 0, a ? 4 : 3).map((p, i) => ({
    ...p,
    title: pilot
      ? p.title + " reading attention"
      : p.title + " reading attention " + (a ? "sound" : "alert"),
    origin: index,
    id: p.id + (a ? "a" : "b"),
  }));
};

let missingQuote = false;
let flow = "Orchestrator",
  blocked = false,
  requests = 0,
  cli = 0,
  checks = 0,
  session = "";
const assert = require("node:assert/strict");
let expectedScope = "";
let scopedCalls = 0;
let promptBytes = 0;
const respond = (prompt) => {
  promptBytes += Buffer.byteLength(prompt);
  if (expectedScope && prompt.includes(expectedScope)) scopedCalls++;
  if (
    /sensor|传感器/i.test(prompt) &&
    prompt.includes("Compile one interactive what-if study")
  ) {
    assert(prompt.includes("Keep the three conditions"));
    assert(prompt.includes("Simplified Chinese"));
    assert(prompt.includes("Trust needs participant feedback"));
    assert(prompt.includes("Only model missed cues"));
    return JSON.stringify({
      title: "Street cues",
      outcome: "Expected misses",
      unit: "events",
      driver: { name: "Obstacles", unit: "per walk", min: 0, max: 30 },
      start: 10,
      factors: [{ name: "Assumed miss rate", unit: "%", min: 0, max: 100 }],
      conditions: [
        "Traditional white cane",
        "White cane with sensor",
        "White cane with computer vision",
      ].map((name) => ({ name, values: [20] })),
      formula: ["x", "a", "*", 100, "/"],
      assumption: "Equal hypothetical rates.",
      limit: "Trust and stigma require participant input.",
    });
  }
  if (/sensor|传感器/i.test(prompt) && prompt.includes("Role: Critic.")) {
    assert(prompt.includes("Challenge the baseline"));
    return "Trust needs participant feedback. The rates have no empirical calibration.";
  }
  if (prompt.includes("Compile one interactive what-if study")) {
    assert(prompt.includes("Check the baseline"));
    return JSON.stringify(app("./lib/studies/computing.ts").computing);
  }
  if (prompt.includes("staffing proposal")) {
    const fixed = prompt.match(/Keep these assigned roles: (\[[^\]]+\])/);
    const roles = fixed
      ? JSON.parse(fixed[1])
      : flow === "Debate"
        ? ["Advocate", "Critic"]
        : flow === "Handoff"
          ? ["Librarian"]
          : ["Librarian", "Critic"];
    return JSON.stringify({
      workflow: flow,
      query: "sound attention",
      alternate: "sound reading",
      assignments: roles.map((role) => ({
        ...(/sensor|传感器/i.test(prompt)
          ? { difficulty: role === "Critic" ? "critical" : "routine" }
          : {}),
        role,
        task: "Check how reading was measured.",
      })),
      criteria: "Separate interruption from comprehension.",
    });
  }
  if (prompt.includes("Plan only."))
    return JSON.stringify({
      workflow: flow,
      title: "Phone notifications and focus",
      query: "alert attention",
      alternate: "alert reading",
      specialists: ["Librarian", "Critic"],
      focus: "Look for studies on phone alerts during reading",
    });
  if (prompt.includes("independent citation reviewer"))
    return JSON.stringify({
      checks: [1, 2].map((n) => ({
        id: 2,
        n,
        quote:
          pilot && n === 1
            ? passage
            : missingQuote && n === 2
              ? "This quote is fabricated."
              : "The authors tracked time to return to reading.",
        status: "supported",
        reason: "The passage reports return time.",
      })),
      uncited: [],
    });
  if (prompt.includes("Screen the supplied papers from your own search")) {
    const adv = prompt.includes("Role: Advocate");
    if (
      prompt.includes("Look for studies on phone alerts during reading") ||
      prompt.includes(adv ? "sound attention" : "alert attention") ||
      prompt.includes(
        adv ? "reading attention sound" : "reading attention alert",
      )
    )
      throw Error("leaked arm");
    return adv
      ? "Evidence [1]. POSITION: supports"
      : "Finding [4]. POSITION: opposes";
  }
  if (prompt.includes("Role: Director."))
    return "### What the examples suggest\nThese practice studies tracked how quickly students resumed reading [1, 2].\n\n### What you can check\nCheck whether the studies measured comprehension. Would you prefer to investigate reading speed or understanding next?\n\n*Practice data only. These are fictional studies.*";

  if (prompt.includes("NEXT:"))
    return (
      "Evidence on reading [1].\nNEXT: " +
      (prompt.includes("Role: Librarian.") ? "Methodologist" : "Critic")
    );
  if (prompt.includes("CHECK: PASS"))
    return (
      "Check the outcome [1].\nCHECK: " + (++checks === 1 ? "REVISE" : "PASS")
    );
  if (prompt.includes("Role: Critic"))
    return "Returning to the text is not the same as understanding it. Look for a comprehension test [1].";
  if (prompt.includes("Role: Advocate"))
    return "Time to resume reading directly measures interruption [2].";
  if (prompt.includes("Role: Librarian"))
    return prompt.includes("Screen your assigned")
      ? "Check reading time in the assigned sample."
      : "The sample records report time to return to reading [1, 2].";
  return "Look for a separate measure of understanding [1].";
};
require("node:child_process").spawn = (exe, args) => {
  if (!["mock-agy", "mock-codex"].includes(exe))
    throw Error("No external commands.");
  const child = new EventEmitter();
  for (const k of ["stdin", "stdout", "stderr"]) child[k] = new EventEmitter();
  child.kill = () => {};
  child.stdin.end = (input) => {
    const google = exe === "mock-agy",
      p = google ? JSON.parse(input).message.content : input,
      a = respond(p);
    cli++;
    setTimeout(() => {
      child.stdout.emit(
        "data",
        JSON.stringify(
          google
            ? { event: "result", result: { status: "SUCCESS", response: a } }
            : {
                type: "item.completed",
                item: { type: "agent_message", text: a },
              },
        ) + "\n",
      );
      child.emit("close", 0);
    }, 5);
  };
  return child;
};

const fakeKey = require("node:crypto").randomBytes(24).toString("hex");
const models = [
  "sim/one:free",
  "sim/two:free",
  "sim/three:free",
  "sim/four:free",
].map((id, i) => ({
  id,
  context_length: 120000 + i * 20000,
  pricing: { prompt: "0", completion: "0" },
  architecture: { output_modalities: ["text"] },
  supported_parameters: i ? [] : ["reasoning"],
}));
const violations = [];
global.fetch = async (url, options = {}) => {
  if (url === "https://openrouter.ai/api/v1/models")
    return Response.json({
      data: [
        { id: "openrouter/free" },
        ...models,
        {
          ...models[0],
          id: "sim/paid",
          pricing: { prompt: "1", completion: "2" },
        },
      ],
    });
  if (url === "https://openrouter.ai/api/v1/key")
    return Response.json({ data: {} });
  if (url !== "https://openrouter.ai/api/v1/chat/completions") {
    violations.push("Unexpected network attempt");
    throw Error("Offline test");
  }
  const body = JSON.parse(options.body);
  if (
    !models.some((m) => m.id === body.model) ||
    body.models ||
    body.tools ||
    body.plugins ||
    options.headers.Authorization !== "Bearer " + fakeKey
  )
    violations.push("Unsafe request");
  requests++;
  if (blocked)
    return new Response("", {
      status: 429,
      headers: { "retry-after": "3600" },
    });
  return Response.json({
    model: body.model,
    choices: [
      {
        message: { content: respond(body.messages[0].content) },
        finish_reason: "stop",
      },
    ],
    usage: { total_tokens: 50 },
  });
};
const { NextRequest } = app("next/server");
const router = app("./app/api/reviews/route.ts");
const headers = () => ({
  host: "127.0.0.1:3442",
  origin: baseURL,
  "x-fogg": "atlas",
  "content-type": "application/json",
  cookie: session,
});
async function connection(action) {
  const res = await router.POST(
    new NextRequest(baseURL + "/api/reviews", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        provider: "openrouter",
        request: action === "connect" ? { action, key: fakeKey } : { action },
      }),
    }),
  );
  assert(res.ok);
  if (action === "connect") {
    const cookie = res.headers.get("set-cookie");
    assert.match(cookie, /Path=\/api;/i);
    session = cookie.split(";")[0];
  }
  return res.json();
}
const route = app("./app/api/route.ts");
const baseURL = "http://127.0.0.1:3442";

async function raw(action, changes = {}) {
  const res = await route.POST(
    new Request(baseURL + "/api", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ action, ...changes }),
    }),
  );
  const data = await res.json();
  assert(res.ok, data.error);
  return data;
}
async function rpc(action, changes = {}) {
  const data = await raw(action, changes);
  if (data.ask?.kind === "permission")
    return raw(action, { ...changes, permission: data.ask.token });
  assert(!data.ask, JSON.stringify(data.ask));
  return data;
}
async function finish(id) {
  for (let i = 0; i < 100; i++) {
    const row = (await rpc("state")).voyages.find((v) => v.id === id);
    const t = row.turns.at(-1);
    if (t.status === "running") {
      await new Promise((r) => setTimeout(r, 10));
      continue;
    }
    if (t.status === "error") throw Error(t.message);
    return t;
  }
  throw Error("pending");
}
const common = {
  reviewer: true,
  freeCrew: true,
  external: false,
  sources: papers.slice(0, 2),
};
const cases = [
  [
    "Orchestrator",
    "Investigate phone notifications and reading attention.",
    "Review plan",
  ],
  [
    "Maker-checker",
    "Peer review the evidence on phone alerts and reading.",
    "Autonomous",
  ],
  [
    "Map-reduce",
    "Screen the supplied papers on reading and alert fatigue.",
    "Autonomous",
  ],
  [
    "Handoff",
    "Triage the studies of attention and hand off to a methods expert.",
    "Step by step",
  ],
  [
    "Shared board",
    "Track conflicting results on reading attention in a shared board.",
    "Autonomous",
  ],
  ["Debate", "Debate whether alerts affect reading attention.", "Review plan"],
];
async function runCase([name, question, mode], opts = {}) {
  flow = name;
  checks = 0;
  const remote =
    flow === "Debate" && opts.factory === undefined && opts.external !== false;
  const params = {
    ...common,
    question,
    mode,
    ...(flow === "Map-reduce" ? { sources: papers } : {}),
    ...(remote ? { external: true, sources: [] } : {}),
    ...opts,
  };
  const before = [requests, cli, queries];
  const a = await raw("start", params);
  assert.equal(a.ask?.kind, "permission");
  assert(a.ask.items.some((x) => x.includes("OpenRouter")));
  assert.deepEqual([requests, cli, queries], before);
  const { id } = await raw("start", { ...params, permission: a.ask.token });
  let t = await finish(id),
    stops = 0;
  if (mode === "Review plan" || mode === "Step by step") {
    assert.equal(t.status, "waiting");
    assert.equal(requests, before[0]);
    assert.equal(queries, before[2]);
  }
  if (mode === "Step by step") {
    stops++;
    assert.equal(cli, before[1]);
    await raw("pause", { id });
    t = await finish(id);
    assert.equal(t.status, "paused");
    await rpc("resume", {
      id,
      notes: "Keep the lab and classroom tasks separate.",
    });
    t = await finish(id);
    assert(t.events.some((e) => e.guidance?.includes("lab and classroom")));
  }
  while (t.status === "waiting" && stops < 20) {
    stops++;
    if (t.checkpoint) await assert.rejects(raw("resume", { id }), /Choose/);
    await rpc("resume", {
      id,
      notes: t.checkpoint ? "Keep both interpretations separate." : "",
    });
    t = await finish(id);
  }
  assert.equal(t.status, "done");
  assert.equal(t.workflow, name);
  assert.equal(t.steps[0].provider, "Codex");
  assert.equal(t.steps.find((s) => s.kind === "delegation").provider, "Gemini");
  assert.equal(t.steps.find((s) => s.kind === "judge").provider, "Codex");
  assert(
    t.steps.some(
      (s) => s.kind === "verify" && s.provider === "Gemini" && s.result,
    ),
  );
  assert.equal(
    t.evidenceChecks.filter((x) => x.status === "supported").length,
    2,
  );
  if (opts.factory != null) assert(!t.external);
  const workers = t.steps.filter((s) => s.provider === "OpenRouter");
  assert(
    workers.length > 0 &&
      workers.every(
        (s) => s.result && s.model.endsWith(":free") && s.completedAt,
      ),
  );
  assert.equal(workers.length, requests - before[0]);
  assert(!JSON.stringify(t).includes(fakeKey));
  assert(t.events.every((e) => e.at));
  if (flow === "Maker-checker")
    assert.equal(
      t.steps.filter(
        (s) => s.kind === "checker" && s.provider === "Gemini" && s.result,
      ).length,
      2,
    );
  if (flow === "Handoff")
    assert.equal(workers.filter((s) => s.kind === "handoff").length, 3);
  if (flow === "Map-reduce")
    assert.equal(workers.filter((s) => s.kind === "map").length, 2);
  if (flow === "Shared board")
    assert(
      t.findings.length >= 2 &&
        t.findings.every((x) => x.source && x.at && x.records.length),
    );
  if (flow === "Debate") {
    assert.equal(workers.filter((s) => s.kind === "reply").length, 2);
    if (remote) {
      assert.equal(t.searches.length, 2);
      assert.equal(queries - before[2], 12);
      assert(stops >= 2);
    }
  }
  assert(!t.accepted);
  const accepted = await rpc("accept", { id, taskTime: t.time });
  assert(accepted.voyages.find((v) => v.id === id).turns.at(-1).accepted);
  console.log(
    opts.factory != null ? "Club " + opts.factory : "Explore",
    t.methods?.join(" + ") ?? flow,
    mode,
    workers.length,
    "requests",
    new Set(workers.map((s) => s.model)).size,
    "models",
    stops,
    "stops",
    t.steps.at(-1).provider,
    "verified",
  );
  return { id, t };
}
(async () => {
  await assert.rejects(
    raw("start", { ...common, question: cases[0][1] }),
    /Connect OpenRouter/,
  );
  assert((await connection("connect")).connected);
  assert((await connection("status")).connected);
  const initial = await connection("status");
  assert.equal(initial.usage.requests, 50);
  if (!pilot && !process.argv.includes("--personas")) {
    for (const librarian of ["Codex", "Gemini"]) {
      const params = {
        ...common,
        freeCrew: false,
        mode: "Autonomous",
        question: cases[0][1],
        assignments: {
          Librarian: librarian,
          Critic: "Codex",
          Theorist: "Codex",
          Methodologist: "Codex",
          Advocate: "Codex",
        },
      };
      const first = await raw("start", params);
      const job = first.ask
        ? await raw("start", { ...params, permission: first.ask.token })
        : first;
      const t = await finish(job.id);
      assert.equal(
        t.steps.find((s) => s.role === "Librarian")?.provider,
        librarian,
      );
      assert.equal(t.steps.find((s) => s.role === "Critic")?.provider, "Codex");
      assert.equal(
        t.steps.find((s) => s.role === "Head of PM")?.provider,
        "Gemini",
      );
      assert.equal(requests, 0);
    }
    const previousFetch = global.fetch,
      previousSession = session;
    const cloud = app("./lib/cloud-review.ts");
    for (const provider of ["mistral", "grok", "custom"]) {
      let charges = 0;
      const model = provider === "grok" ? "grok-4.7" : "mistral-small-latest";
      global.fetch = async (url, options) => {
        if (url.includes("/models"))
          return Response.json(
            provider === "grok" ? { id: model } : { data: [{ id: model }] },
          );
        assert(url.endsWith("/chat/completions"));
        assert.equal(options.redirect, "error");
        charges++;
        return Response.json({
          choices: [{ message: { content: "Synthetic specialist answer." } }],
        });
      };
      let name;
      if (provider === "custom") {
        const slot = cloud.customSlot(
          "https://example.invalid/v1",
          "testModel",
          fakeKey,
        );
        session = slot.cookie + "=" + slot.token;
        name = slot.label;
      } else {
        session =
          "fogg_review_" +
          provider +
          "=" +
          (await cloud.connect(provider, "", fakeKey));
        name = provider === "grok" ? "Grok" : "Mistral";
      }
      const params = {
        ...common,
        freeCrew: false,
        mode: "Autonomous",
        question: cases[0][1],
        assignments: { Librarian: name, Critic: name },
      };
      const { id } = await rpc("start", params);
      let turn = await finish(id);
      assert.equal(turn.status, "waiting");
      assert.equal(charges, 0);
      const pending = await raw("resume", { id });
      assert.equal(pending.ask.title, "Approve one paid request?");
      assert.equal(charges, 0);
      await raw("resume", { id, permission: pending.ask.token });
      turn = await finish(id);
      assert.equal(charges, 1);
      assert.equal(turn.status, "waiting");
      assert(turn.steps.some((s) => s.provider === name && s.result));
      await assert.rejects(
        raw("resume", { id, permission: pending.ask.token }),
      );
      await rpc("solo", { id });
      await finish(id);
      assert.equal(charges, 1);
      console.log(name, "approval and Codex fallback passed");
    }
    global.fetch = previousFetch;
    session = previousSession;
    console.log("Role overrides passed for Codex and Gemini.");
  }
  if (pilot) {
    const arm = process.argv[process.argv.indexOf("--pilot") + 1] ?? "C";
    assert(["A", "B", "C"].includes(arm));
    const reviewer = arm !== "A",
      freeCrew = arm === "C";
    missingQuote = true;
    const params = {
      ...common,
      reviewer,
      freeCrew,
      external: true,
      sources: [],
      mode: "Review plan",
      question:
        "Do phone notifications interrupt reading, and is that evidence of lower comprehension?",
    };
    flow = "Debate";
    const permission = await raw("start", params);
    if (freeCrew) assert.equal(permission.ask.kind, "permission");
    assert.equal(
      !!permission.ask?.items.some((x) => x.includes("OpenRouter")),
      freeCrew,
    );
    if (permission.ask) assert.equal(requests + queries + cli, 0);
    const { id } = permission.ask
      ? await raw("start", {
          ...params,
          permission: permission.ask.token,
        })
      : permission;
    let turn = await finish(id);
    assert.equal(turn.status, "waiting");
    assert.equal(requests + queries, 0);
    let stops = 0;
    while (turn.status === "waiting" && stops < 6) {
      stops++;
      if (turn.checkpoint)
        await assert.rejects(raw("resume", { id }), /Choose/);
      await rpc("resume", {
        id,
        notes: turn.checkpoint
          ? "Keep interruption separate from comprehension."
          : "",
      });
      turn = await finish(id);
    }
    assert.equal(turn.status, "done");
    assert.equal(stops, reviewer ? 2 : 1);
    assert.equal(turn.searches.length, reviewer ? 2 : 1);
    // Three records in each search, two shared by title. Only the second search has #4.
    assert.equal(turn.sources.length, reviewer ? 4 : 3);
    assert.equal(
      turn.sources.some((s) => s.title.startsWith("Example 4 ")),
      reviewer,
    );
    assert.equal(
      new Set(turn.sources.map((s) => s.title)).size,
      turn.sources.length,
    );
    assert.equal(
      turn.steps.find((s) => s.kind === "delegation")?.provider,
      reviewer ? "Gemini" : undefined,
    );
    assert.equal(turn.steps.find((s) => s.kind === "judge").provider, "Codex");
    assert.equal(
      turn.steps.find((s) => s.kind === "verify").provider,
      reviewer ? "Gemini" : "Codex",
    );
    const workers = turn.steps.filter((s) => s.provider === "OpenRouter");
    assert(workers.every((s) => s.model.endsWith(":free") && s.result));
    assert.equal(workers.length, requests);
    // The primary critic checks confounds on an included plan. Only the
    // opening advocate and two replies can use approved free endpoints.
    const critique = turn.steps.find(
      (s) => s.kind === "worker" && s.role === "Critic",
    );
    assert.equal(critique.difficulty, "complex");
    assert.equal(critique.provider, reviewer ? "Gemini" : "Codex");
    assert.equal(requests, freeCrew ? 3 : 0);
    if (freeCrew)
      assert.deepEqual(
        workers.map((s) => s.kind),
        ["worker", "reply", "reply"],
      );
    assert.equal(turn.steps.filter((s) => s.kind === "reply").length, 2);
    if (!reviewer)
      assert(turn.steps.every((s) => !s.provider || s.provider === "Codex"));
    assert.deepEqual(violations, []);
    const checks = turn.evidenceChecks.map(({ n, status, basis }) => ({
      n,
      status,
      basis,
    }));
    assert.equal(checks.find((c) => c.n === 1).basis, "Results");
    assert.equal(checks.find((c) => c.n === 1).status, "supported");
    assert.equal(checks.find((c) => c.n === 2).status, "unverified");
    assert(!turn.accepted);
    const review = await raw("accept", { id, taskTime: turn.time });
    assert(review.ask);
    const flagged = turn.evidenceChecks.find((c) => c.status !== "supported");
    assert(review.ask.items.includes(flagged.reason));
    assert(
      review.ask.items.some((x) =>
        x.includes(turn.sources[flagged.n - 1].title),
      ),
    );
    console.log(
      JSON.stringify(
        {
          simulation: true,
          arm,
          question: params.question,
          workflow: turn.workflow,
          stops,
          queries,
          records: turn.sources.length,
          requests,
          cli,
          steps: turn.steps.map((s) => [s.kind, s.provider, s.role]),
          checks,
          review: review.ask.title,
          accepted: !!turn.accepted,
        },
        null,
        2,
      ),
    );
    return;
  }
  if (process.argv.includes("--personas")) {
    const { criteria, fields, fieldFor } = app("./lib/fields.ts");
    assert.deepEqual(fields, [
      "Human–Computer Interaction",
      "Computer Science",
    ]);
    assert.equal(fieldFor("Industry"), fields[0]);
    assert.equal(fieldFor("Education"), fields[0]);
    for (const [field, flowName, question, mode] of [
      [
        "Human–Computer Interaction",
        "Orchestrator",
        "What evidence would help me design a less distracting reading app?",
        "Review plan",
      ],
      [
        "Human–Computer Interaction",
        "Maker-checker",
        "Peer review my study plan for testing captions with deaf video viewers.",
        "Autonomous",
      ],
      [
        "Human–Computer Interaction",
        "Map-reduce",
        "Screen the studies about screen reader navigation.",
        "Autonomous",
      ],
      [
        "Human–Computer Interaction",
        "Handoff",
        "Triage the studies of gaze input and hand off to a methods expert.",
        "Step by step",
      ],
      [
        "Human–Computer Interaction",
        "Shared board",
        "Track conflicting results on notification timing in a shared board.",
        "Autonomous",
      ],
      [
        "Human–Computer Interaction",
        "Debate",
        "Debate whether alerts affect reading attention.",
        "Review plan",
      ],
      [
        "Computer Science",
        "Debate",
        "Debate whether caching improves tail latency.",
        "Review plan",
      ],
      [
        "Computer Science",
        "Map-reduce",
        "Screen the supplied papers on retrieval benchmarks.",
        "Autonomous",
      ],
      [
        "Computer Science",
        "Maker-checker",
        "Peer review this retrieval benchmark protocol.",
        "Review plan",
      ],
      [
        "Computer Science",
        "Orchestrator",
        "Compare indexing approaches for vector retrieval.",
        "Review plan",
      ],
    ]) {
      expectedScope = criteria[field];
      scopedCalls = 0;
      const result = await runCase([flowName, question, mode], { field });
      const saved = (await rpc("state")).voyages.find(
        (x) => x.id === result.id,
      );
      assert.equal(saved.field, field);
      assert(scopedCalls >= 3, "Missing discipline guidance in crew prompts");
      console.log("Simulated scope:", field, scopedCalls, "scoped model calls");
    }
    assert.deepEqual(violations, []);
    return;
  }
  // Same synthetic input and stub models. Compare scheduler work, not answer quality.
  const routes = app("./lib/routing.ts"),
    direct = routes.directAbstract;
  const summaryCase = {
    ...common,
    sources: papers.slice(0, 1),
    question: "Summarize this abstract.",
    freeCrew: false,
  };
  const counts = [];
  for (const compact of [false, true]) {
    routes.directAbstract = compact ? direct : () => false;
    const before = [cli, promptBytes, requests, queries];
    const gate = await raw("start", summaryCase);
    assert.equal(gate.ask.kind, "permission");
    assert.equal(cli, before[0]);
    const result = await raw("start", {
      ...summaryCase,
      permission: gate.ask.token,
    });
    const task = await finish(result.id);
    assert.equal(task.status, "done");
    assert(
      !task.accepted &&
        task.steps.some((s) => s.kind === "verify" && s.provider === "Gemini"),
    );
    assert.equal(requests, before[2]);
    assert.equal(queries, before[3]);
    counts.push({ calls: cli - before[0], bytes: promptBytes - before[1] });
  }
  assert.equal(counts[1].calls, 2);
  assert(
    counts[0].calls > counts[1].calls && counts[0].bytes > counts[1].bytes,
  );
  console.log(
    "Single abstract · full then direct · simulated CLI calls and prompt bytes",
    counts,
  );
  const studyParams = {
    field: "Computer Science",
    question: "Compare two search algorithms by latency.",
    privateInput: true,
    external: false,
    reviewer: true,
    buildStudy: true,
    mode: "Review plan",
  };
  const studyCalls = cli;
  await assert.rejects(
    raw("start", { ...studyParams, mode: "Autonomous" }),
    /plan review/,
  );
  const studyAsk = await raw("start", studyParams);
  assert.equal(studyAsk.ask.kind, "permission");
  assert.equal(cli, studyCalls);
  const studyTask = await raw("start", {
    ...studyParams,
    permission: studyAsk.ask.token,
  });
  const waitingStudy = await finish(studyTask.id);
  assert.equal(waitingStudy.status, "waiting");
  assert.equal(cli, studyCalls + 2);
  assert(!waitingStudy.simulation);
  await rpc("resume", {
    id: studyTask.id,
    taskTime: waitingStudy.time,
    cursor: waitingStudy.events.length,
    notes: "Check the baseline",
  });
  const completedStudy = await finish(studyTask.id);
  assert(completedStudy.simulation && !completedStudy.accepted);
  assert.equal(completedStudy.simulation.title, "Search latency");
  console.log(
    "Passed private simulator request, two planners, human checkpoint, structured output and unaccepted result.",
  );
  await assert.rejects(raw("start", { ...studyParams, language: "fr" }));
  const startCalls = [cli, requests, queries];
  const mobility = {
    ...studyParams,
    language: "zh-CN",
    field: "Human–Computer Interaction",
    question: "Create an experiment lab for a white cane",
  };
  for (const [label, answer] of [
    [
      "Comparison",
      "Traditional white cane vs sensor-assisted cane vs computer vision cane",
    ],
    ["Outcome", "Missed cues. Study trust and stigma separately."],
  ]) {
    const r = await raw("start", mobility);
    assert.equal(r.ask.studyDetail, label);
    mobility.question += "\n" + label + ": " + answer;
  }
  const askMobility = await raw("start", mobility);
  assert.equal(askMobility.ask.kind, "permission");
  assert.deepEqual([cli, requests, queries], startCalls);
  const study = await raw("start", {
    ...mobility,
    permission: askMobility.ask.token,
  });
  const plan = await finish(study.id);
  assert.equal(plan.status, "waiting");
  const resumeMobility = (t, notes) =>
    rpc("resume", {
      id: study.id,
      taskTime: t.time,
      cursor: t.events.length,
      notes,
    });
  await resumeMobility(plan, "Keep the three conditions");
  const decision = await finish(study.id);
  assert.match(decision.checkpoint, /needs your judgment/);
  assert(!decision.simulation);
  const heldCalls = cli;
  await assert.rejects(resumeMobility(decision, ""), /Choose an option/);
  assert.equal(cli, heldCalls);
  await resumeMobility(decision, "Only model missed cues");
  const finished = await finish(study.id);
  assert.equal(finished.status, "done");
  assert(!finished.accepted);
  assert.deepEqual(
    app("./lib/simulator.ts").output(finished.simulation, 10),
    [2, 2, 2],
  );
  assert.equal(finished.steps.at(-1).difficulty, "critical");
  assert.deepEqual([requests, queries], startCalls.slice(1));
  console.log(
    "Passed mobility simulation with two clarifications, human plan and critical review, equal hypothetical rates, no automatic acceptance.",
  );
  const beforeMissing = [requests, cli, queries];
  const emptyPaper = {
    ...papers[0],
    title: papers[0].title + " reading attention alert",
    abstract: "",
    origin: "Zotero",
  };
  const missing = await raw("start", {
    ...common,
    question: "what does this paper main idea?",
    sources: [emptyPaper],
  });
  assert(!missing.id && missing.missing.consent.token);
  assert.deepEqual([requests, cli, queries], beforeMissing);
  const grant = {
    sources: [emptyPaper],
    permission: missing.missing.consent.token,
  };
  const match = await raw("findText", grant);
  assert.equal(match.match?.title, emptyPaper.title);
  await assert.rejects(raw("findText", grant), /expired/);
  assert.equal(queries, beforeMissing[2] + 3);
  assert.equal(cli, beforeMissing[1]);
  const results = [];
  for (const test of cases) results.push(await runCase(test));
  for (const [factory, n] of [0, 1, 4, 5].entries())
    await runCase([cases[n][0], cases[n][1], "Review plan"], { factory });
  const hybrid = await runCase(
    [
      "Debate",
      "Screen the studies, debate notification effects, then peer review the recommendation.",
      "Autonomous",
    ],
    { external: false, sources: papers },
  );
  assert.deepEqual(hybrid.t.methods, ["Map-reduce", "Debate", "Maker-checker"]);
  const { id, t } = results[0];
  const before = requests;
  await rpc("revise", {
    id,
    question: "Explain what the reading task measured.",
    taskTime: t.time,
    mode: "Autonomous",
  });
  const revision = await finish(id);
  assert.equal(revision.status, "done");
  assert.equal(requests, before);
  assert.equal(revision.revisionOf, t.time);
  assert.equal(revision.external, false);
  if (revision.sources.length) {
    const guard = await raw("accept", { id, taskTime: revision.time });
    assert.equal(guard.ask?.kind, "permission");
    assert(guard.ask.items.some((x) => x.includes("no new evidence check")));
  }
  assert.equal((await connection("status")).usage.requests, 50 - requests);
  flow = "Orchestrator";
  blocked = true;
  const stopped = await rpc("start", { ...common, question: cases[0][1] });
  await assert.rejects(finish(stopped.id), /Stopped/);
  assert.equal(requests, before + 1);
  await rpc("resume", { id: stopped.id });
  await assert.rejects(finish(stopped.id), /stop|reset|allowance|limit|pause/i);
  assert.equal(requests, before + 1);
  await rpc("plans", { id: stopped.id });
  const resumed = await finish(stopped.id);
  assert.equal(resumed.status, "done");
  assert(resumed.reviewer && !resumed.freeCrew);
  assert.equal(
    resumed.steps.find((s) => s.kind === "verify")?.provider,
    "Gemini",
  );
  assert.equal(resumed.steps.filter((s) => s.kind === "delegation").length, 1);
  assert.equal(requests, before + 1);
  assert.deepEqual(violations, []);
  assert(!(await connection("disconnect")).connected);
  assert(!(await connection("status")).connected);
  const now = Date.now;
  Date.now = () => now() + 86401000;
  const prior = requests;
  await connection("connect");
  assert.equal((await connection("status")).usage.requests, 50);
  blocked = false;
  const { presets } = app("./lib/model.ts");
  for (const [label, prefix, target] of presets) {
    const empty = await raw("start", { ...common, question: prefix, target });
    assert.equal(empty.ask?.kind, "goal");
    const test = [
      target === "Advocate" ? "Debate" : "Orchestrator",
      prefix + "phone alerts while reading",
      "Autonomous",
    ];
    const { t } = await runCase(test, { external: false, target });
    assert(
      t.steps.some((x) => x.role === target && x.provider === "OpenRouter"),
      label,
    );
  }
  assert.equal(
    (await connection("status")).usage.requests,
    50 - (requests - prior),
  );
  // One invented quote must remain unverified even if the reviewer calls it supported.
  missingQuote = true;
  flow = "Orchestrator";
  const bad = await rpc("start", {
    ...common,
    external: true,
    question: cases[0][1],
  });
  const checked = await finish(bad.id);
  assert(!checked.external);
  assert.equal(
    checked.evidenceChecks.find((c) => c.n === 2).status,
    "unverified",
  );
  assert.equal(
    checked.evidenceChecks.find((c) => c.n === 1).status,
    "supported",
  );
  assert((await raw("accept", { id: bad.id })).ask);
  missingQuote = false;

  // Parallel map workers must not spend past the local quota.
  const routerModule = app("./lib/cloud-review.ts");
  const token = session.split("=")[1];
  const remaining = (await connection("status")).usage.requests;
  for (let i = 1; i < remaining; i++) {
    await routerModule.runFree(
      token,
      { role: "Critic", kind: "worker" },
      "Simulated excerpt",
      [],
      new AbortController().signal,
    );
  }
  assert.equal((await connection("status")).usage.requests, 1);
  flow = "Map-reduce";
  const atLimit = requests;
  const capped = await rpc("start", {
    ...common,
    question: cases[2][1],
    sources: papers,
  });
  await assert.rejects(finish(capped.id), /Stopped at the usage limit/);
  assert.equal(requests, atLimit + 1);
  assert.equal((await connection("status")).usage.requests, 0);
  assert.equal(requests - prior, 50);
  assert.deepEqual(violations, []);
  console.log(
    "Fabricated quote flagged. Parallel map workers stopped at 50/50.",
  );
  await connection("disconnect");
  Date.now = now;
  console.log("Eight shortcuts, empty-topic checks and next-day reset passed.");
  console.log(
    "Revision, shared meter, 429, retry lock, zero fallback, disconnect passed",
    requests,
    "synthetic requests.",
  );
})()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => {
    globalThis.foggDB?.db.close();
    process.chdir(base);
    fs.rmSync(root, { recursive: true, force: true });
  });
