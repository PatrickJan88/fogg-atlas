// Pick a runtime with node:sqlite statement metadata, required by the auth adapter.
const { spawn, spawnSync } = require("node:child_process");
const mode = process.argv[2];
if (!["local", "dev", "preview", "shared"].includes(mode))
  throw Error("Unknown server mode");
const shared = mode === "shared",
  preview = mode === "preview";
if (
  shared &&
  (!/^https:\/\/[^/]+$/.test(process.env.FOGG_PUBLIC_ORIGIN || "") ||
    (process.env.BETTER_AUTH_SECRET || "").length < 32)
)
  throw Error(
    "Shared mode requires FOGG_PUBLIC_ORIGIN (HTTPS) and a private BETTER_AUTH_SECRET.",
  );
const node = [
  process.execPath,
  ...(process.platform === "darwin"
    ? [
        require("node:path").join(
          require("node:os").homedir(),
          ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node",
        ),
        "/Applications/ChatGPT.app/Contents/Resources/node",
      ]
    : []),
].find(
  (n) =>
    spawnSync(
      n,
      [
        "-e",
        "const db=new (require('node:sqlite').DatabaseSync)(':memory:');db.prepare('SELECT 1').columns();db.close();require('@napi-rs/canvas')",
      ],
      { stdio: "ignore" },
    ).status === 0,
);
if (!node) throw Error("Install Node.js 24 to run Fogg Atlas with accounts.");
const env = {
  ...process.env,
  FOGG_LOCAL_ONLY: shared ? "0" : "1",
  FOGG_ACCOUNT_PREVIEW: preview ? "1" : "0",
  FOGG_PREVIEW_PORT: "3440",
};
const args = mode === "dev" ? ["dev", "--webpack"] : ["start"];
if (!shared) args.push("-H", "127.0.0.1", "-p", preview ? "3446" : "3440");
const child = spawn(node, [require.resolve("next/dist/bin/next"), ...args], {
  env,
  stdio: "inherit",
});
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => child.kill(signal));
child.on("exit", (code) => (process.exitCode = code || 0));
