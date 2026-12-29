// Run only against the disposable server created for CI.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const origin = "http://127.0.0.1:3447";
const password = "Test-" + randomUUID();
const actor = (name) => ({
  name,
  email: name + "-" + randomUUID() + "@example.invalid",
  cookie: "",
  id: "",
});
const a = actor("Mina"),
  b = actor("Alex");
async function post(who, path, body, expected = 200, extra = {}) {
  const res = await fetch(origin + path, {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      "x-fogg": "atlas",
      ...(who?.cookie ? { cookie: who.cookie } : {}),
      ...(who?.id ? { "x-fogg-workspace": who.id } : {}),
      ...extra,
    },
    body: JSON.stringify(body),
    redirect: "manual",
  });
  assert.equal(
    res.status,
    expected,
    path + " " + (body.action || "") + " returned HTTP " + res.status,
  );
  const data = await res.json().catch(() => ({}));
  if (res.ok && path.startsWith("/api/auth/sign-") && data.user) {
    const cookie = res.headers
      .getSetCookie()
      .find((c) => c.startsWith("fogg_auth.session_token="));
    assert(cookie && /HttpOnly/i.test(cookie) && /SameSite=Lax/i.test(cookie));
    who.cookie = cookie.split(";")[0];
    who.id = data.user.id;
    assert.deepEqual(Object.keys(data), ["user"]);
    assert.deepEqual(Object.keys(data.user), ["id"]);
  }
  return data;
}
const call = (who, body, status, extra) =>
  post(who, "/api", body, status, extra);
for (const who of [a, b])
  await post(who, "/api/auth/sign-up/email", {
    email: who.email,
    password,
    name: who.name,
  });
assert(a.id && b.id && a.id !== b.id);
const privateQuery = {
  action: "search",
  q: "Synthetic consent check researcher@example.invalid",
};
const prompt = await call(a, privateQuery);
assert.equal(prompt.ask.kind, "permission");
await call(b, { ...privateQuery, permission: prompt.ask.token }, 400);
const tasks = await Promise.all(
  [a, b].map((w, i) =>
    call(w, {
      action: "draft",
      question: i
        ? "Investigate gaze cues in AR"
        : "Compare switch access and touch input",
      scene: 60,
    }),
  ),
);
for (const [i, w] of [a, b].entries()) {
  const other = tasks[1 - i].id;
  const record = {
    id: "same-id",
    title: w.name + " synthetic paper",
    authors: "",
    year: "",
    venue: "",
    url: "",
    abstract: "",
    origin: "Simulation",
  };
  await call(w, { action: "save", sources: [record] });
  await call(w, { action: "rename", id: other, q: "Ignored" }, 400);
  await call(w, { action: "delete", id: other });
  await call(w, { action: "state" }, 401, {
    "x-fogg-workspace": i ? a.id : b.id,
  });
  await call(w, { action: "state" }, 403, { origin: "https://other.invalid" });
  for (const action of [
    "accounts",
    "zotero",
    "start",
    "resume",
    "solo",
    "connect",
    "revise",
    "skip",
  ])
    await call(w, { action }, 403);
  await post(w, "/api/custom", { action: "options" }, 403);
  for (const provider of ["openrouter", "grok", "deepseek", "mistral", "kimi"])
    await post(
      w,
      "/api/reviews",
      { provider, request: { action: "status" } },
      403,
    );
}
for (const [i, w] of [a, b].entries()) {
  const state = await call(w, { action: "state" });
  assert.deepEqual(
    state.voyages.map((v) => v.id),
    [tasks[i].id],
  );
  assert.deepEqual(
    state.library.map((p) => p.title),
    [w.name + " synthetic paper"],
  );
  assert(!state.codex && !state.agy);
  await post(w, "/api/auth/update-user", { name: w.name + " HCI" });
  await post(w, "/api/auth/sign-out", {});
  await call(w, { action: "state" }, 401);
  await post(w, "/api/auth/sign-in/email", { email: w.email, password });
  assert.equal((await call(w, { action: "state" })).voyages.length, 1);
  await post(w, "/api/auth/sign-out", {});
}
console.log(
  "Passed two independent accounts, concurrent drafts, same-ID papers, profile changes, logout, session revocation, provider isolation and local-tool denial.",
);
