import assert from "node:assert/strict";
import { testFree, runFree, connect, disconnect } from "../lib/cloud-review.ts";
import { schedule, freeSpecialist } from "../lib/workflows.ts";
assert.equal(process.env.NODE_ENV, "test");
const models = ["vendor/first:free", "vendor/second:free"].map((id, i) => ({
  id,
  context_length: 100000 + i * 20000,
  pricing: { prompt: "0", completion: "0" },
  architecture: { output_modalities: ["text"] },
  supported_parameters: i ? [] : ["reasoning"],
}));
const sent = [],
  queue = [];
let free = true,
  limit = false,
  calls = 0;
global.fetch = async (url, options) => {
  if (url.endsWith("/models"))
    return Response.json({
      data: [
        { id: "openrouter/free" },
        { ...models[0], id: "vendor/paid" },
        { ...models[1], pricing: { prompt: "1", completion: "0" } },
        ...(free ? models : []),
      ],
    });
  if (url.endsWith("/key")) return Response.json({ data: {} });
  calls++;
  const body = JSON.parse(options.body);
  sent.push(body);
  assert.deepEqual(body.provider.max_price, {
    prompt: 0,
    completion: 0,
    request: 0,
  });
  assert.match(body.model, /:free$/);
  if (queue.length) return queue.shift()();
  assert(!body.models && !body.tools);
  return limit
    ? new Response("", { status: 429, headers: { "retry-after": "90" } })
    : Response.json({
        model: body.model,
        choices: [{ message: { content: "review" } }],
      });
};
const token = await connect("openrouter", "", "x".repeat(48)),
  signal = new AbortController().signal;
for (const workflow of [
  "Orchestrator",
  "Maker-checker",
  "Map-reduce",
  "Handoff",
  "Shared board",
  "Debate",
]) {
  const t = {
    steps: [],
    freeCrew: true,
    reviewer: true,
    workflow,
    sources: [],
    question: "Compare two studies",
  };
  schedule(t, ["Methodologist", "Critic"], {
    Methodologist: "Methods",
    Critic: "Evaluate",
  });
  const workers = t.steps.filter((s) => freeSpecialist(t, s));
  assert(workers.length, workflow);
  for (const s of workers) {
    assert(!["judge", "verify", "audit"].includes(s.kind));
    assert(!freeSpecialist({ ...t, freeCrew: false }, s));
    assert.equal(await runFree(token, s, "short", t.steps, signal), "review");
  }
  if (workers.length > 1) assert.notEqual(workers[0].model, workers[1].model);
}
for (const [difficulty, cap] of [
  ["simple", 600],
  ["routine", 1000],
  ["standard", 1500],
]) {
  const assignment = {
    role: "Librarian",
    kind: "worker",
    task: "Classify",
    difficulty,
  };
  await runFree(token, assignment, "short", [], signal);
  assert.equal(sent.at(-1).max_tokens, cap);
}
const attempt = () => runFree(token, {}, "short", [], signal);
const fail = (status) => () => new Response(null, { status });
const reply =
  (content, finish_reason = "stop") =>
  () =>
    Response.json({ choices: [{ message: { content }, finish_reason }] });
for (const failed of [
  fail(503),
  fail(502),
  reply("cut", "length"),
  reply(""),
  () => {
    throw Error("Offline");
  },
]) {
  const previous = calls;
  const notices = [];
  queue.push(failed);
  assert.equal(
    await runFree(token, {}, "short", [], signal, (x) => notices.push(x)),
    "review",
  );
  assert.equal(calls, previous + 2);
  assert.notEqual(sent.at(-1).model, sent.at(-2).model);
  assert.equal(notices.length, 1);
}
queue.push(reply(""), reply("", "length"));
await assert.rejects(attempt, /cut short/);
for (const failed of [fail(401), fail(403), reply("", "content_filter")]) {
  const previous = calls;
  queue.push(failed);
  await assert.rejects(attempt, /denied|filtered/);
  assert.equal(calls, previous + 1);
}
queue.push(reply("18.75%"), reply("20%"));
assert.equal((await testFree(token, signal)).attempts, 2);
assert(sent.at(-1).messages[0].content.includes("Synthetic route test"));
const cancel = new AbortController();
queue.push(() => {
  cancel.abort();
  return Response.json({ choices: [] });
});
const cursor = calls;
await assert.rejects(runFree(token, {}, "short", [], cancel.signal), /abort/i);
assert.equal(calls, cursor + 1);
const before = calls;
free = false;
await assert.rejects(attempt, /No confirmed/);
assert.equal(before, calls);
free = true;
limit = true;
await assert.rejects(attempt, /Stopped/);
await assert.rejects(attempt);
const now = Date.now;
Date.now = () => now() + 86401000;
limit = false;
queue.push(fail(402));
await assert.rejects(attempt, /402/);
await assert.rejects(attempt, /limit/);
Date.now = now;
disconnect("openrouter", token);
await assert.rejects(attempt, /Reconnect/);
assert.equal(before + 2, calls);
console.log(
  "Six specialist workflows, model diversity and free-only stops passed",
);
