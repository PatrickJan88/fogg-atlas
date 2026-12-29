import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { createInterface } from "node:readline";
import { homedir } from "node:os";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { installedModels } from "./local-review";
const exec = promisify(execFile);
export const station = path.join(process.cwd(), ".atlas", "station");
export type Provider = "agy" | "codex";
export const cliEnv = {
  NODE_ENV: process.env.NODE_ENV,
  HOME: homedir(),
  PATH: process.env.PATH,
  LANG: "en_US.UTF-8",
  TMPDIR: process.env.TMPDIR,
};
export const geminiModel = "gemini-4-hydrogen-low";
export const geminiArgs = [
  "--settings",
  JSON.stringify({ useG1Credits: false, toolPermission: "strict" }),
  "--sandbox",
  "--disable-slash-commands",
  "--model",
  geminiModel,
  "--input-format",
  "stream-json",
  "--output-format",
  "stream-json",
];
export function binary(name: Provider) {
  const dirs = [
    path.join(homedir(), ".local/bin"),
    "/usr/local/bin",
    "/opt/homebrew/bin",
    "/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS",
    ...(process.env.PATH || "").split(":"),
  ];
  return dirs
    .filter((x) => x.startsWith("/") && !x.includes("node_modules"))
    .map((x) => path.join(x, name))
    .find((x) => existsSync(x));
}
async function call(name: Provider, args: string[]) {
  const exe = binary(name);
  if (!exe) return "";
  try {
    const r = await exec(exe, args, {
      cwd: station,
      env: cliEnv,
      timeout: 14000,
      maxBuffer: 64000,
    });
    return r.stdout + " " + r.stderr;
  } catch {
    return "";
  }
}
export async function identity(name: Provider) {
  const out = await call(name, [
    "login",
    name === "agy" ? "--status" : "status",
  ]);
  const match = out.match(/Signed in as ([^\s]+@[^\s]+) \(Google OAuth\)/i);
  return name === "agy"
    ? match?.[1] || ""
    : /logged in using chatgpt/i.test(out)
      ? "ChatGPT"
      : "";
}
export async function geminiUsage() {
  const data = await call("agy", ["usage", "--json"]);
  try {
    const usage = JSON.parse(data.trim()).command?.data?.groups?.find(
      (g: { name: string }) => /gemini/i.test(g.name),
    );
    const quotas = usage.buckets
      .map((q: { remaining_fraction?: number; reset_time?: string; window?: string }) => ({
        percent: Math.floor(
          100 * Math.max(0, Math.min(1, q.remaining_fraction ?? 0)),
        ),
        minutes: q.window === "weekly" ? 10080 : undefined,
        reset: Date.parse(q.reset_time ?? "") || undefined,
      }))
      .sort(
        (a: { percent: number }, b: { percent: number }) =>
          a.percent - b.percent,
      );
    if (quotas.length && Number.isFinite(quotas[0].percent))
      return quotas[0] as UsageWindow;
  } catch {}
  return null;
}
type UsageWindow = { percent: number; reset?: number; minutes?: number };
export async function allowance() {
  return (await geminiUsage())?.percent ?? null;
}
export function codexUsage(): Promise<{
  windows: UsageWindow[];
  credits: boolean;
} | null> {
  const exe = binary("codex");
  if (!exe) return Promise.resolve(null);
  return new Promise((resolve) => {
    const p = spawn(exe, ["app-server"], {
      cwd: station,
      env: cliEnv,
      stdio: ["pipe", "pipe", "ignore"],
    });
    const timer = setTimeout(() => finish(null), 15000);
    let done = false;
    function finish(
      value: { windows: UsageWindow[]; credits: boolean } | null,
    ) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      p.kill();
      resolve(value);
    }
    const send = (data: object) => p.stdin.write(JSON.stringify(data) + "\n");
    p.on("error", () => finish(null));
    p.on("exit", () => finish(null));
    p.stdin.on("error", () => finish(null));
    createInterface({ input: p.stdout }).on("line", (line) => {
      let a;
      try {
        a = JSON.parse(line);
      } catch {
        return;
      }
      if (a.id === 1) {
        send({ method: "initialized", params: {} });
        send({ method: "account/rateLimits/read", id: 2, params: {} });
      }
      if (a.id === 2) {
        const info = a.result?.rateLimits;
        if (!info?.primary) return finish(null);
        const limits = [info.primary, info.secondary].filter(Boolean);
        if (
          limits.some(
            (x) => !Number.isFinite(x.usedPercent) || x.usedPercent < 0,
          )
        )
          return finish(null);
        const windows = limits.map((x) => ({
          percent: Math.max(0, Math.floor(100 - x.usedPercent)),
          minutes: x.windowDurationMins,
          reset: x.resetsAt ? x.resetsAt * 1000 : undefined,
        }));
        finish({
          windows,
          credits:
            info.credits?.hasCredits === true ||
            info.additionalUsage?.enabled === true,
        });
      }
    });
    send({
      id: 1,
      method: "initialize",
      params: {
        clientInfo: {
          name: "fogg_usage",
          version: "0.1.0",
          title: "Fogg usage check",
        },
      },
    });
  });
}
const logins = new Set<Provider>();
export function matchesAccount(email: string) {
  const f = path.join(process.cwd(), ".atlas", "google-account.sha256");
  return (
    !!email &&
    (!existsSync(f) ||
      createHash("sha256").update(email.toLowerCase()).digest("hex") ===
        readFileSync(f, "utf8").trim())
  );
}
export async function accounts() {
  const [codex, agy] = await Promise.all([
    identity("codex"),
    identity("agy"),
  ]);
  const [codexPlan, geminiPlan, local] = await Promise.all([
    codex ? codexUsage() : null,
    matchesAccount(agy) ? geminiUsage() : null,
    installedModels(),
  ]);
  return {
    local,
    codexPlan,
    geminiPlan,
    codex,
    agy,
    matched: matchesAccount(agy),
    remaining: geminiPlan?.percent ?? null,
    connecting: Array.from(logins),
  };
}
export async function login(name: Provider) {
  const exe = binary(name);
  if (!exe)
    throw Error("CLI missing. Install the official command line tool first.");
  if (logins.has(name) || (await identity(name)) || logins.has(name)) return;
  logins.add(name);
  const child = spawn(exe, ["login"], {
    cwd: station,
    env: cliEnv,
    stdio: "ignore",
    timeout: 180000,
  });
  child.once("error", () => logins.delete(name));
  child.once("close", () => logins.delete(name));
}
