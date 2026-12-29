import assert from "node:assert/strict";
import {
  connect,
  disconnect,
  issueQuote,
  allowanceInfo,
  review,
  ApprovalError,
  retryTime,
} from "../lib/cloud-review.ts";
import { randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const prev = process.cwd();
process.chdir(mkdtempSync(join(tmpdir(), "fogg-quota-")));
const now = Date.now,
  real = fetch;
const provider = "openrouter",
  key = randomBytes(24).toString("hex");
let clock = now(),
  chargeable = 0,
  calls = 0;
Date.now = () => clock;
const mock = async (url, options) => {
  assert.equal(options.headers.Authorization, "Bearer " + key);
  if (url.endsWith("/models"))
    return Response.json({ data: [{ id: "openrouter/free" }] });
  if (url.endsWith("/key")) return Response.json({ data: {} });
  assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
  const body = JSON.parse(options.body);
  if (
    body.model !== "openrouter/free" ||
    body.models ||
    body.tools ||
    body.plugins
  )
    chargeable++;
  if (++calls === 1)
    return new Response("", { status: 429, headers: { "retry-after": "90" } });
  return Response.json(
    {
      model: "sample:free",
      usage: { total_tokens: 220 },
      choices: [{ message: { content: "Example feedback" } }],
    },
    {
      headers: {
        "x-ratelimit-limit-tokens": "9000",
        "x-ratelimit-remaining-tokens": "4500",
      },
    },
  );
};
globalThis.fetch = mock;
try {
  let session = await connect(provider, "", key);
  const decision = () => {
    const q = issueQuote(provider, session, "research", 3, "sample");
    assert.equal(q.billing, "free");
    return { time: 3, approval: q.id, billing: q.billing, consent: true };
  };
  const send = (d) =>
    review(
      provider,
      session,
      "research",
      "sample",
      new AbortController().signal,
      d,
    );
  assert.equal(allowanceInfo(provider, session).requests, 50);
  const first = decision();
  await assert.rejects(send({ ...first, billing: "paid" }), ApprovalError);
  assert.equal(calls, 0);
  await assert.rejects(send(first), ApprovalError);
  assert.equal(calls, 1);
  assert.equal(allowanceInfo(provider, session).stop, clock + 90000);
  disconnect(provider, session);
  session = await connect(provider, "", key);
  assert.throws(decision, ApprovalError);
  assert.equal(calls, 1);
  clock += 91000;
  const approve = decision();
  await send(approve);
  await assert.rejects(send(approve), ApprovalError);
  assert.equal(allowanceInfo(provider, session).remaining, 4500);
  assert.equal(allowanceInfo(provider, session).lastTokens, 220);
  for (let i = 0; i < 48; i++) await send(decision());
  assert.equal(allowanceInfo(provider, session).requests, 0);
  assert.throws(decision, ApprovalError);
  assert.equal(calls, 50);
  assert.equal(chargeable, 0);
  clock += 86400000;
  assert.equal(allowanceInfo(provider, session).requests, 50);
  assert.equal(calls, 50);
  assert.equal(retryTime(new Headers()), clock + 86400000);
  assert.equal(
    retryTime(new Headers({ "x-ratelimit-reset": String(clock + 20000) })),
    clock + 20000,
  );
  disconnect(provider, session);
  console.log(
    "Passed free-only routing, explicit billing scope, limits, 429, reset, reconnection, usage, replay and no paid fallback.",
  );
} finally {
  globalThis.fetch = real;
  Date.now = now;
  process.chdir(prev);
}
