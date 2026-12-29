import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mock } from "node:test";
import {
  connect,
  connected,
  disconnect,
  review,
  issueQuote,
  cancelQuote,
  ApprovalError,
} from "../lib/cloud-review.ts";
import { estimate } from "../lib/pricing.ts";
import { reviewPacket } from "../lib/review-packet.ts";
const packet = reviewPacket(
  { board: { a: { decision: "Exclude" } } },
  {
    question: "Q",
    steps: [{ result: "Outcome" }],
    sources: Array.from({ length: 10 }, (_, i) => ({
      id: i ? i : "a",
      title: i ? "Record" : "private",
      abstract: "X".repeat(900),
    })),
  },
);
assert(!packet.includes("private"));
assert.equal(JSON.parse(packet).records.length, 6);
assert.equal(JSON.parse(packet).records[0].number, 2);
assert.equal(JSON.parse(packet).records[0].excerpt.length, 650);
const saved = globalThis.fetch;
mock.timers.enable({ apis: ["setTimeout"] });
try {
  for (const [provider, base, model] of [
    ["kimi", "https://api.moonshot.ai/v1/", "kimi-k3"],
    ["deepseek", "https://api.deepseek.com/", "deepseek-flash"],
    ["mistral", "https://api.mistral.ai/v1/", "mistral-small-latest"],
  ]) {
    const other = provider === "deepseek" ? "mistral" : "deepseek";
    const dummy = randomBytes(24).toString("hex");
    let calls = 0;
    globalThis.fetch = async (url, options) => {
      calls++;
      assert.equal(options.headers.Authorization, "Bearer " + dummy);
      assert.equal(options.redirect, "error");
      assert.equal(options.cache, "no-store");
      if (url === base + "models")
        return Response.json({ data: [{ id: model }] });
      assert.equal(url, base + "chat/completions");
      const body = JSON.parse(options.body);
      assert.equal(body.model, model);
      if (provider === "kimi") {
        assert.equal(body.max_completion_tokens, 2048);
        assert.equal(body.reasoning_effort, "low");
        assert(
          !(
            "temperature" in body ||
            "thinking" in body ||
            "max_tokens" in body
          ),
        );
        assert.match(body.messages[0].content, /literature synthesis/);
      } else assert.equal(body.max_tokens, 600);
      assert.equal(body.messages[1].content, packet);
      assert(!options.body.includes(dummy));
      return Response.json({
        choices: [{ message: { content: "audit complete" } }],
      });
    };
    await assert.rejects(connect(provider, "", "invalid"));
    assert.equal(calls, 0);
    const token = await connect(provider, "", dummy);
    assert(connected(provider, token));
    assert(!connected(other, token));
    const preview = () => issueQuote(provider, token, "test", 1, packet);
    const approve = () => ({
      time: 1,
      approval: preview().id,
      consent: true,
      billing: "paid",
    });
    const run = (p, decision = approve(), content = packet) =>
      review(p, token, "test", content, new AbortController().signal, decision);
    await assert.rejects(run(other), /Connect/);
    const sample = preview();
    assert.equal(sample.output, provider === "kimi" ? 2048 : 600);
    assert(estimate(provider, packet, sample.output).usd > 0);
    const cancelled = approve();
    cancelQuote(provider, token, cancelled.approval);
    await assert.rejects(run(provider, cancelled), ApprovalError);
    const changed = approve();
    await assert.rejects(
      run(provider, { ...changed, billing: "free" }),
      ApprovalError,
    );
    await assert.rejects(
      run(provider, { ...changed, billing: undefined }),
      ApprovalError,
    );
    await assert.rejects(
      run(provider, changed, packet + "changed"),
      ApprovalError,
    );
    await assert.rejects(run(provider, { ...changed, time: 2 }), ApprovalError);
    await assert.rejects(
      run(provider, { ...changed, consent: false }),
      ApprovalError,
    );
    const expired = approve();
    const now = Date.now;
    try {
      Date.now = () => now() + 301000;
      await assert.rejects(run(provider, expired), ApprovalError);
    } finally {
      Date.now = now;
    }
    const once = approve();
    await assert.rejects(run(provider, changed), ApprovalError);
    assert.equal(calls, 1);
    const pending = run(provider, once);
    await assert.rejects(run(provider, once), ApprovalError);
    await assert.rejects(run(provider), /already running/);
    assert.equal((await pending).text, "audit complete");
    assert.equal(calls, 2);
    if (provider === "kimi") {
      const ok = globalThis.fetch;
      globalThis.fetch = async () =>
        Response.json({
          choices: [
            { finish_reason: "length", message: { content: "partial" } },
          ],
        });
      await assert.rejects(run(provider), /token limit/);
      globalThis.fetch = ok;
    }
    disconnect(provider, token);
    assert(!connected(provider, token));
    await assert.rejects(run(provider, once), /Connect/);
    const temp = await connect(provider, "", dummy);
    mock.timers.tick(8 * 60 * 60 * 1000);
    assert(!connected(provider, temp));
    globalThis.fetch = async () => new Response(dummy, { status: 401 });
    await assert.rejects(
      connect(provider, "", dummy),
      (e) => !e.message.includes(dummy) && /rejected/.test(e.message),
    );
  }
} finally {
  globalThis.fetch = saved;
  mock.timers.reset();
}
console.log(
  "Passed simulated Kimi K3, DeepSeek and Mistral reviews, key isolation, duplicate prevention, expiry and excerpt bounds.",
);
