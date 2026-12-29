import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createTransport } from "nodemailer";
import {
  localMode,
  localOrigin,
  accountPreview,
  storageFolder,
} from "./access";

const env = process.env;
const dir = storageFolder;
export const mailReady = !!(env.FOGG_SMTP_URL && env.FOGG_MAIL_FROM);
export const methods = {
  google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
  github: !!(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
  email: localMode || mailReady,
  mail: mailReady,
  local: localMode && !accountPreview,
};
function secret() {
  if (env.BETTER_AUTH_SECRET && env.BETTER_AUTH_SECRET.length >= 32)
    return env.BETTER_AUTH_SECRET;
  if (!localMode) throw Error("Configure a deployment authentication secret.");
  const file = dir + "/login-secret";
  try {
    writeFileSync(file, randomBytes(48).toString("base64url"), {
      mode: 0o600,
      flag: "wx",
    });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
  }
  return readFileSync(file, "utf8");
}
async function send(to: string, subject: string, url: string) {
  if (!mailReady) throw Error("Mail delivery is disabled.");
  const transport = createTransport(env.FOGG_SMTP_URL!, {
    from: env.FOGG_MAIL_FROM,
  });
  await transport.sendMail({
    to,
    subject,
    text:
      subject +
      "\n\n" +
      url +
      "\n\nIgnore this email if you did not request it.",
  });
}
async function initialize() {
  const baseURL = localMode ? localOrigin : env.FOGG_PUBLIC_ORIGIN;
  if (
    !baseURL ||
    (!localMode &&
      (!baseURL.startsWith("https://") || new URL(baseURL).origin !== baseURL))
  )
    throw Error("Configure the HTTPS public origin.");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(dir + "/accounts.sqlite");
  db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
  const instance = betterAuth({
    appName: "Fogg Atlas",
    baseURL,
    database: db,
    secret: secret(),
    trustedOrigins: [baseURL],
    advanced: { cookiePrefix: "fogg_auth", useSecureCookies: !localMode },
    account: {
      accountLinking: { enabled: false },
      encryptOAuthTokens: true,
      storeAccountCookie: false,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 86400,
      cookieCache: { enabled: false },
    },
    emailAndPassword: {
      enabled: methods.email,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: mailReady,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: mailReady
        ? async ({ user, url }) =>
            send(user.email, "Reset your Fogg Atlas password", url)
        : undefined,
    },
    emailVerification: mailReady
      ? {
          sendOnSignUp: true,
          sendOnSignIn: true,
          autoSignInAfterVerification: true,
          sendVerificationEmail: async ({ user, url }) =>
            send(user.email, "Verify your Fogg Atlas email", url),
        }
      : undefined,
    socialProviders: {
      ...(methods.google
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID!,
              clientSecret: env.GOOGLE_CLIENT_SECRET!,
            },
          }
        : {}),
      ...(methods.github
        ? {
            github: {
              clientId: env.GITHUB_CLIENT_ID!,
              clientSecret: env.GITHUB_CLIENT_SECRET!,
            },
          }
        : {}),
    },
    rateLimit: { enabled: true, window: 60, max: 60, storage: "database" },
  });
  const migration = await getMigrations(instance.options);
  await migration.runMigrations();
  return instance;
}
const shared = globalThis as typeof globalThis & {
  foggLogin?: ReturnType<typeof initialize>;
};
export const auth = () => (shared.foggLogin ??= initialize());
