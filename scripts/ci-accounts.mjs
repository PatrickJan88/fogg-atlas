// Run a production build on loopback with an empty database. Never load .env or personal data.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, symlinkSync, rmSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
const root = mkdtempSync(join(tmpdir(), "atlas-ci-"));
const env = {
  PATH: process.env.PATH,
  HOME: root,
  NEXT_TELEMETRY_DISABLED: "1",
  FOGG_LOCAL_ONLY: "1",
  FOGG_PREVIEW_PORT: "3447",
  FOGG_TEST_PORT: "3447",
  NODE_ENV: "production",
  GOOGLE_CLIENT_ID: "test-google",
  GOOGLE_CLIENT_SECRET: "test-only-google",
  GITHUB_CLIENT_ID: "test-github",
  GITHUB_CLIENT_SECRET: "test-only-github",
};
for (const name of ["node_modules", ".next", "public"])
  symlinkSync(resolve(name), join(root, name), "dir");
copyFileSync("next.config.mjs", join(root, "next.config.mjs"));
copyFileSync("package.json", join(root, "package.json"));
async function test(script) {
  const child = spawn(process.execPath, [script], { env, stdio: "inherit" });
  assert.equal((await once(child, "exit"))[0], 0, script);
}
async function suite(accounts) {
  env.FOGG_ACCOUNT_PREVIEW = accounts ? "1" : "0";
  const server = spawn(
    process.execPath,
    [
      resolve("node_modules/next/dist/bin/next"),
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "3447",
    ],
    { env, cwd: root, stdio: ["ignore", "pipe", "inherit"] },
  );
  try {
    let started = false;
    server.stdout.on("data", (chunk) => {
      if (chunk.toString().includes("Ready")) started = true;
    });
    for (let n = 0; n < 150 && !started && server.exitCode === null; n++)
      await delay(100);
    assert(started, "Disposable server failed to start. Check port 3447.");
    const origin = "http://127.0.0.1:3447";
    if (!accounts) {
      for (const path of ["/login", "/account"]) {
        const res = await fetch(origin + path, { redirect: "manual" });
        assert.equal(
          new URL(res.headers.get("location"), origin).pathname,
          "/",
        );
      }
      assert.equal(
        (await fetch(origin + "/api/auth/sign-in/email", { method: "POST" }))
          .status,
        404,
      );
      await test("scripts/check-local.mjs");
      return;
    }
    for (const [provider, host] of [
      ["google", "accounts.google.com"],
      ["github", "github.com"],
    ]) {
      const r = await fetch(origin + "/api/auth/sign-in/social", {
        method: "POST",
        headers: { origin, "Content-Type": "application/json" },
        redirect: "error",
        body: JSON.stringify({
          provider,
          callbackURL: "/account",
          errorCallbackURL: "/login?error=oauth",
          disableRedirect: true,
        }),
      });
      assert.equal(r.status, 200);
      const url = new URL((await r.json()).url);
      assert.equal(url.host, host);
      assert.equal(url.protocol, "https:");
      assert.equal(
        url.searchParams.get("redirect_uri"),
        origin + "/api/auth/callback/" + provider,
      );
      assert(url.searchParams.get("state"));
      assert(!url.toString().includes("test-only-"));
    }
    console.log(
      "Both OAuth initiation URLs and callback paths passed with fake credentials.",
    );
    await test("scripts/check-accounts.mjs");
  } finally {
    if (server.exitCode === null) {
      const exited = once(server, "exit");
      server.kill("SIGTERM");
      await exited;
    }
  }
}
try {
  await suite(true);
  await suite(false);
} finally {
  rmSync(root, { recursive: true, force: true });
}
