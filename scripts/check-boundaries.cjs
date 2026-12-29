// Configuration checks only. No requests to an external server.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
process.env.NODE_ENV = "production";
process.env.FOGG_LOCAL_ONLY = "1";
process.env.FOGG_PUBLIC_ORIGIN = "https://study.example.invalid";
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
const {
  identityFor,
  localMode,
  storageFolder,
  inWorkspace,
  originFor,
} = require("../lib/access.ts");
(async () => {
  assert(!localMode);
  assert.equal(storageFolder, ".atlas-shared");
  assert.equal(originFor(new Headers({ host: "127.0.0.1:3440" })), null);
  const origin = process.env.FOGG_PUBLIC_ORIGIN;
  const headers = { host: "study.example.invalid", origin, "X-Fogg": "atlas" };
  assert.equal(await identityFor(new Headers(headers)), null);
  for (const path of ["/api", "/api/reviews"]) {
    const res = await inWorkspace(
      new Request(origin + path, { method: "POST", headers }),
      () => assert.fail("Unexpected handler execution"),
    );
    assert.equal(res.status, 401);
  }
  console.log(
    "Shared configuration rejects anonymous and local workspace access.",
  );
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
