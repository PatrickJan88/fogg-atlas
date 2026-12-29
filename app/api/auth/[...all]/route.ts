import { auth } from "../../../../lib/auth";
import { localMode, accountPreview, originFor } from "../../../../lib/access";
export const runtime = "nodejs";
const actions = new Set([
  "sign-up/email",
  "sign-in/email",
  "sign-in/social",
  "sign-out",
  "update-user",
  "change-password",
  "request-password-reset",
  "reset-password",
]);
async function handle(req: Request) {
  if (localMode && !accountPreview) return new Response(null, { status: 404 });
  const origin = originFor(req.headers);
  const path = new URL(req.url).pathname.slice("/api/auth/".length);
  const allowed =
    req.method === "POST"
      ? actions.has(path) &&
        req.headers.get("origin") === origin &&
        req.headers.get("content-type")?.startsWith("application/json")
      : /^(callback\/(google|github)|verify-email|reset-password\/[\w-]+)$/.test(
          path,
        );
  if (!origin || !allowed) return new Response(null, { status: 403 });
  const res = await (await auth()).handler(req);
  res.headers.set("Cache-Control", "private, no-store");
  // Only the HttpOnly cookie carries the session credential.
  if (
    req.method === "POST" &&
    res.headers.get("content-type")?.includes("application/json")
  ) {
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    const data = await res.json();
    const result = !res.ok
      ? { error: "Account request failed." }
      : path === "sign-in/social"
        ? { url: data.url }
        : data.user
          ? { user: { id: data.user.id } }
          : { ok: true };
    return Response.json(result, { status: res.status, headers });
  }
  return res;
}
export { handle as GET, handle as POST };
