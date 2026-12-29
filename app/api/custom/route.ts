import { inWorkspace, localTools } from "../../../lib/access";
import { blockSecrets } from "../../../lib/preflight";
import { customList, customSlot, dropExtra } from "../../../lib/cloud-review";
import { z } from "zod";

// Only the local operator can extend the destination list. No request URL proxy.
const targets = () => {
  const urls = [
    "https://api.openai.com/v1",
    "https://api.groq.com/openai/v1",
    "https://api.together.xyz/v1",
    "https://api.fireworks.ai/inference/v1",
  ];
  const extra = process.env.FOGG_CUSTOM_BASE_URL?.replace(/\/+$/, "");
  if (extra) {
    try {
      const u = new URL(extra);
      if (
        u.protocol === "https:" &&
        !u.username &&
        !u.password &&
        !u.search &&
        !u.hash &&
        u.hostname.includes(".") &&
        u.hostname !== "openrouter.ai" &&
        !u.hostname.endsWith(".openrouter.ai")
      )
        urls.push(extra);
    } catch {}
  }
  return [...new Set(urls)];
};
const auth = {
  base: z.string().max(512),
  key: z.string().regex(/^[!-~]{8,512}$/),
};
const request = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }).strict(),
  z
    .object({ action: z.literal("remove"), label: z.string().max(400) })
    .strict(),
  z
    .object({
      ...auth,
      action: z.literal("add"),
      model: z.string().regex(/^[a-zA-Z0-9._:/-]{1,140}$/),
    })
    .strict(),
  z.object({ action: z.literal("options") }).strict(),
  z.object({ ...auth, action: z.literal("connect") }).strict(),
  z
    .object({
      ...auth,
      action: z.literal("ask"),
      model: z.string().regex(/^[a-zA-Z0-9._:/-]{1,140}$/),
      text: z.string().trim().min(1).max(4000),
      acceptCharge: z.literal(true),
    })
    .strict(),
]);
export async function POST(req: Request) {
  return inWorkspace(req, async () => {
    const fail = () => Response.json({ error: true }, { status: 400 });
    if (!localTools()) return new Response(null, { status: 403 });
    try {
      const d = request.parse(await req.json());
      const slots = customList(req.headers);
      if (d.action === "list")
        return Response.json({ labels: slots.map((x) => x.label) });
      if (d.action === "remove") {
        const slot = slots.find((x) => x.label === d.label);
        if (!slot) return fail();
        dropExtra(slot.token);
        return Response.json(
          { ok: true },
          {
            headers: {
              "Set-Cookie":
                slot.cookie +
                "=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0",
            },
          },
        );
      }
      if (d.action === "options") return Response.json({ urls: targets() });
      if (!targets().includes(d.base)) return fail();
      if (d.action === "ask") blockSecrets(d.text);
      const res = await fetch(
        d.base + (d.action !== "ask" ? "/models" : "/chat/completions"),
        {
          method: d.action !== "ask" ? "GET" : "POST",
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(30000),
          headers: {
            Authorization: "Bearer " + d.key,
            "Content-Type": "application/json",
          },
          body:
            d.action === "ask"
              ? JSON.stringify({
                  model: d.model,
                  messages: [{ role: "user", content: d.text }],
                  max_tokens: 600,
                })
              : undefined,
        },
      );
      if (!res.ok) return fail();
      const data = await res.json();
      if (d.action !== "ask") {
        const models = z
          .array(z.object({ id: z.string() }))
          .parse(data.data)
          .map((m) => m.id)
          .filter(
            (id) => /^[a-zA-Z0-9._:/-]{1,140}$/.test(id) && !id.includes(d.key),
          )
          .slice(0, 1000);
        if (d.action === "add") {
          if (!models.includes(d.model)) return fail();
          const slot = customSlot(d.base, d.model, d.key);
          const old = slots.find((x) => x.cookie === slot.cookie);
          if (old) dropExtra(old.token);
          return Response.json(
            { label: slot.label },
            {
              headers: {
                "Set-Cookie":
                  slot.cookie +
                  "=" +
                  slot.token +
                  "; Path=/api; HttpOnly; SameSite=Strict; Max-Age=28800",
              },
            },
          );
        }
        return models.length ? Response.json({ models }) : fail();
      }
      const answer = z.string().min(1).parse(data.choices[0].message.content);
      return Response.json({
        answer: answer.replaceAll(d.key, "[redacted]").slice(0, 12000),
      });
    } catch {
      return fail();
    }
  });
}
