const assert = require("node:assert/strict"),
  ts = require("typescript"),
  fs = require("node:fs");
process.env.NODE_ENV = "test";
delete process.env.FOGG_CUSTOM_BASE_URL;
require.extensions[".ts"] = (m, f) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(f, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    f,
  );
const { POST } = require("../app/api/custom/route.ts");
const origin = "http://127.0.0.1:3447";
const send = (d, from = origin) =>
  POST(
    new Request(origin + "/api/custom", {
      method: "POST",
      headers: { host: "127.0.0.1:3447", origin: from, "x-fogg": "atlas" },
      body: JSON.stringify(d),
    }),
  );
let calls = 0;
global.fetch = async (url, opts) => {
  calls++;
  assert.equal(opts.redirect, "error");
  return Response.json(
    url.endsWith("/models")
      ? { data: [{ id: "fake-model" }] }
      : { choices: [{ message: { content: "A test review" } }] },
  );
};
(async () => {
  const base = (await (await send({ action: "options" })).json()).urls[0];
  const connect = { base, key: "test-only", action: "connect" };
  assert.equal((await send(connect, "https://example.invalid")).status, 403);
  assert.equal(
    (await send({ ...connect, base: "https://example.invalid" })).status,
    400,
  );
  const request = {
    ...connect,
    action: "ask",
    model: "fake-model",
    text: "Check this assumption",
  };
  assert.equal((await send(request)).status, 400);
  assert.equal(calls, 0);
  assert.deepEqual((await (await send(connect)).json()).models, ["fake-model"]);
  assert.equal(
    (await (await send({ ...request, acceptCharge: true })).json()).answer,
    "A test review",
  );
  assert.equal(calls, 2);
  console.log(
    "Passed custom agent approval, origin, provider and manual request checks.",
  );
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
