import { inWorkspace, localTools } from "../../../lib/access";
import { blockSecrets } from "../../../lib/preflight";
import { recordEvent } from "../../../lib/activity";
import { NextRequest, NextResponse } from "next/server";
import { getVoyage, save } from "../../../lib/engine";
import { reviewPacket } from "../../../lib/review-packet";
import { estimate } from "../../../lib/pricing";
import {
  issueQuote,
  testFree,
  routerCookie,
  allowanceInfo,
  cancelQuote,
  ApprovalError,
  connect,
  connected,
  disconnect,
  review,
  scout,
} from "../../../lib/cloud-review";
import { z } from "zod";

export const runtime = "nodejs";

const approval = z.string().regex(/^[a-f0-9]{48}$/);
const decision = z.union([
  z.literal("preview"),
  z
    .object({
      approval,
      consent: z.literal(true),
      billing: z.enum(["paid", "free"]),
    })
    .strict(),
]);
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancel"), approval }).strict(),
  z.object({ action: z.literal("status") }).strict(),
  z
    .object({ action: z.literal("testFree"), consent: z.literal(true) })
    .strict(),
  z
    .object({
      action: z.literal("connect"),
      key: z.string().trim().min(1).max(256),
    })
    .strict(),
  z.object({ action: z.literal("disconnect") }).strict(),
  z
    .object({
      action: z.literal("scout"),
      decision,
      id: z.string().uuid(),
      time: z.number().int(),
      scope: z.enum(["web", "x"]),
      query: z.string().trim().min(2).max(400),
    })
    .strict(),
  z
    .object({
      action: z.literal("review"),
      decision,
      id: z.string().uuid(),
      time: z.number().int(),
      packet: z.string().max(32000),
    })
    .strict(),
]);
function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
export async function POST(req: NextRequest) {
  return inWorkspace(req, handle);
}
async function handle(req: NextRequest) {
  if (
    !localTools() ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply(
      {
        error:
          "Review connections are only available in the private local workspace.",
      },
      403,
    );
  if (Number(req.headers.get("content-length")) > 128000)
    return reply({ error: "Request is too large." }, 413);
  const input = await req.json().catch(() => null);
  const choice = z
    .enum(["deepseek", "mistral", "kimi", "grok", "openrouter"])
    .safeParse(input?.provider);
  if (!choice.success) return reply({ error: "Unknown reviewer." }, 400);
  const provider = choice.data,
    cookie =
      provider === "openrouter" ? routerCookie() : "fogg_review_" + provider;
  const parsed = body.safeParse(input.request);
  if (!parsed.success) return reply({ error: "Invalid review request." }, 400);
  const d = parsed.data,
    token = req.cookies.get(cookie)?.value || "";
  if (d.action === "status")
    return reply({
      connected: connected(provider, token),
      usage: allowanceInfo(provider, token),
    });
  if (d.action === "connect" || d.action === "disconnect") {
    let next = "";
    if (d.action === "connect") {
      try {
        next = await connect(provider, token, d.key);
      } catch (e) {
        return reply(
          {
            error:
              e instanceof Error &&
              /^(Grok |DeepSeek |Mistral |Kimi |Could not verify access|Enter a new)/.test(
                e.message,
              )
                ? e.message
                : "Unable to connect to reviewer.",
          },
          400,
        );
      }
    } else disconnect(provider, token);
    const response = reply({ connected: !!next });
    response.cookies.set(cookie, next, {
      httpOnly: true,
      sameSite: "strict",
      path: provider === "openrouter" ? "/api" : "/api/reviews",
      ...(next ? {} : { maxAge: 0 }),
    });
    return response;
  }
  if (!connected(provider, token))
    return reply({ error: "Reconnect the reviewer in Settings." }, 401);
  if (d.action === "cancel") {
    cancelQuote(provider, token, d.approval);
    return reply({ cancelled: true });
  }
  function preview(
    id: string,
    time: number,
    content: string,
    scope?: "web" | "x",
  ) {
    const {
      id: quoteId,
      expires,
      output,
      billing,
    } = issueQuote(provider, token, id, time, content, scope);
    return reply({
      quote: {
        id: quoteId,
        expires,
        billing,
        ...estimate(provider, content, output),
      },
    });
  }
  try {
    if (d.action === "testFree") {
      if (provider !== "openrouter")
        return reply({ error: "Choose OpenRouter." }, 400);
      const result = await testFree(token, req.signal);
      return reply({ ...result, usage: allowanceInfo(provider, token) });
    }
    blockSecrets(d.action === "scout" ? d.query : d.packet);
    const v = getVoyage(d.id),
      t = v.turns.at(-1);
    if (provider === "grok" || d.action === "scout") {
      if (provider !== "grok" || d.action !== "scout")
        return reply({ error: "Choose a Grok search." }, 400);
      if (
        !t ||
        t.time !== d.time ||
        v.factory != null ||
        !!t.clarify ||
        !t.external ||
        t.status === "running"
      )
        return reply(
          { error: "Pause a web-enabled exploration before scouting." },
          409,
        );
      if (t.grok) return reply({ scout: t.grok });
      if (d.decision === "preview")
        return preview(d.id, d.time, d.query, d.scope);
      const result = await scout(token, d.id, d.query, d.scope, req.signal, {
        ...d.decision,
        time: d.time,
      });
      const fresh = getVoyage(d.id);
      const original = fresh.turns.find((turn) => turn.time === d.time);
      if (!original || fresh.turns.at(-1)?.status === "running")
        return reply({ scout: result, temporary: true });
      original.grok = result;
      recordEvent(original, {
        type: "review",
        review: "grok",
        provider: result.model,
        detail:
          "You approved a " +
          (d.scope === "web" ? "web" : "public X") +
          " search for “" +
          d.query +
          "”.",
      });
      save("voyage", fresh);
      return reply({ scout: result });
    }
    if (
      !t ||
      t.status !== "done" ||
      t.time !== d.time ||
      reviewPacket(v, t) !== d.packet
    )
      return reply({ error: "This outcome changed. Reopen the preview." }, 409);
    if (t[provider]) return reply({ review: t[provider] });
    if (d.decision === "preview") return preview(d.id, d.time, d.packet);
    const result = await review(provider, token, d.id, d.packet, req.signal, {
      ...d.decision,
      time: d.time,
    });
    const fresh = getVoyage(d.id),
      original = fresh.turns.find((turn) => turn.time === d.time);
    if (!original || fresh.turns.at(-1)?.status === "running")
      return reply({ review: result, temporary: true });
    original[provider] = result;
    recordEvent(original, {
      type: "review",
      review: provider,
      provider: result.model,
      detail:
        provider === "openrouter"
          ? "Free-only review approved. Paid fallback disabled."
          : "One potentially billable review approved by you.",
    });
    save("voyage", fresh);
    return reply({ review: result });
  } catch (e) {
    if (e instanceof ApprovalError) return reply({ error: e.message }, 409);
    const message = e instanceof Error ? e.message : "";
    return reply(
      {
        error:
          /^(OpenRouter|Reconnect OpenRouter|Stopped\.|This looks like a password|Grok |Connect Grok|DeepSeek |Mistral |Kimi |A review is already|No usable review|Connect DeepSeek|Connect Mistral|Connect Kimi)/.test(
            message,
          )
            ? message
            : "Unable to complete this review. Check usage before retrying.",
      },
      400,
    );
  }
}
