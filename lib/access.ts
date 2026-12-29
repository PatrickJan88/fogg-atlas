import { AsyncLocalStorage } from "node:async_hooks";

// The private preview is a single-user program. Anything else fails closed.
export const localMode =
  process.env.NODE_ENV === "test" ||
  (process.env.FOGG_LOCAL_ONLY === "1" && !process.env.FOGG_PUBLIC_ORIGIN);
export const accountPreview =
  localMode && process.env.FOGG_ACCOUNT_PREVIEW === "1";
export const storageFolder = accountPreview
  ? ".atlas-preview"
  : localMode
    ? ".atlas"
    : ".atlas-shared";
export const localOrigin = accountPreview
  ? process.env.FOGG_TEST_PORT === "3447"
    ? "http://127.0.0.1:3447"
    : "http://localhost:3446"
  : "http://127.0.0.1:" + (process.env.FOGG_PREVIEW_PORT || "3440");
export function originFor(h: Headers) {
  const host = h.get("host");
  if (!host) return null;
  if (localMode) {
    if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) return null;
    if (process.env.NODE_ENV !== "test" && "http://" + host !== localOrigin)
      return null;
    return "http://" + host;
  }
  const url = process.env.FOGG_PUBLIC_ORIGIN;
  return url === "https://" + host ? url : null;
}
export async function identityFor(headers: Headers) {
  if (!originFor(headers)) return null;
  if (localMode && !accountPreview)
    return { id: "local", name: "Local workspace", email: "" };
  if (headers.get("cookie")?.includes("fogg_auth.session_token=")) {
    const { auth } = await import("./auth");
    const result = await (
      await auth()
    ).api.getSession({ headers, query: { disableCookieCache: true } });
    if (!result || (!localMode && !result.user.emailVerified)) return null;
    const { name, email, id } = result.user;
    return { id, email, name };
  }
  return null;
}

const access = new AsyncLocalStorage<string>();
export function workspace() {
  const owner = access.getStore();
  if (!owner) throw Error("No workspace selected.");
  return owner;
}
export function localTools() {
  return localMode && !accountPreview && workspace() === "local";
}
export async function inWorkspace<T extends Request>(
  req: T,
  run: (req: T) => Promise<Response>,
) {
  const origin = originFor(req.headers);
  if (
    !origin ||
    req.headers.get("origin") !== origin ||
    req.headers.get("x-fogg") !== "atlas"
  )
    return Response.json({ error: "Request not allowed." }, { status: 403 });
  const viewer = await identityFor(req.headers);
  if (!viewer || (req.headers.get("x-fogg-workspace") ?? "local") !== viewer.id)
    return Response.json({ error: "Please sign in again." }, { status: 401 });
  return access.run(viewer.id, () => run(req));
}
