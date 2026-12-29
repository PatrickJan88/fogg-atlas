import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  connect,
  connected,
  disconnect,
  scout,
  issueQuote,
  ApprovalError,
} from "../lib/cloud-review.ts";
const saved = globalThis.fetch;
const key = randomBytes(32).toString("hex");
const topic = "CHI and trust calibration";
const signal = new AbortController().signal;
let token;
let calls = 0;
try {
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.equal(options.headers.Authorization, "Bearer " + key);
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
    if (url === "https://api.x.ai/v1/models/grok-4.7") {
      assert.equal(options.body, undefined);
      return Response.json({ id: "grok-4.7" });
    }
    assert.equal(url, "https://api.x.ai/v1/responses");
    const body = JSON.parse(options.body);
    assert.equal(body.model, "grok-4.7");
    assert.equal(body.store, false);
    assert.equal(body.max_turns, 2);
    assert.equal(body.max_output_tokens, 1600);
    assert.deepEqual(body.input.slice(1), [{ role: "user", content: topic }]);
    assert.deepEqual(body.tools, [
      { type: calls === 2 ? "web_search" : "x_search" },
    ]);
    assert(!options.body.includes(key));
    return Response.json({
      status: "completed",
      output: [
        {
          type: "reasoning",
          content: [{ type: "output_text", text: "hidden" }],
        },
        {
          type: "message",
          content: [
            {
              type: "output_text",
              text: "Sample lead",
              annotations: [
                { url: "https://example.org/study" },
                { url: "javascript:void(0)" },
                { url: "https://127.0.0.1/" },
              ],
            },
          ],
        },
      ],
      citations: [
        "https://example.org/study",
        "https://example.org/" + key,
        "https://example.org/lead",
      ],
    });
  };
  await assert.rejects(connect("grok", "", "bad"));
  assert.equal(calls, 0);
  token = await connect("grok", "", key);
  assert.equal(calls, 1);
  assert(!connected("deepseek", token));
  await assert.rejects(
    scout("invalid", "demo", topic, "web", signal),
    /Connect Grok/,
  );
  const approve = (id, scope) => ({
    time: 1,
    approval: issueQuote("grok", token, id, 1, topic, scope).id,
    consent: true,
    billing: "paid",
  });
  const web = approve("demo", "web");
  await assert.rejects(
    scout(token, "demo", topic, "x", signal, web),
    ApprovalError,
  );
  await assert.rejects(
    scout(token, "demo", "changed", "web", signal, web),
    ApprovalError,
  );
  await assert.rejects(
    scout(token, "other", topic, "web", signal, web),
    ApprovalError,
  );
  await assert.rejects(
    scout(token, "demo", topic, "web", signal),
    ApprovalError,
  );
  assert.equal(calls, 1);
  const run = scout(token, "demo", topic, "web", signal, web);
  await assert.rejects(
    scout(token, "demo", topic, "x", signal, approve("demo", "x")),
    /already/,
  );
  const result = await run;
  assert.equal(result.text, "Sample lead");
  assert.deepEqual(result.links, [
    "https://example.org/study",
    "https://example.org/lead",
  ]);
  assert(!JSON.stringify(result).includes(key));
  const x = await scout(
    token,
    "another",
    topic,
    "x",
    signal,
    approve("another", "x"),
  );
  assert.equal(x.scope, "x");
  assert.equal(calls, 3);
  globalThis.fetch = async () => new Response(key, { status: 401 });
  await assert.rejects(
    scout(token, "demo", topic, "web", signal, approve("demo", "web")),
    /expired/,
  );
  assert(!connected("grok", token));
  await assert.rejects(
    connect("grok", "", key),
    (e) => !e.message.includes(key) && /rejected/.test(e.message),
  );
} finally {
  if (token) disconnect("grok", token);
  globalThis.fetch = saved;
}
console.log(
  "Passed Grok model access, Web and X scopes, safe links, session isolation and duplicate prevention.",
);
