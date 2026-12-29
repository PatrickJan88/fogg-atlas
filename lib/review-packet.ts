import type { Voyage, Turn } from "./model";

export function reviewPacket(v: Voyage, t: Turn) {
  return JSON.stringify(
    {
      field: v.field ?? "Human–Computer Interaction",
      question: t.question.slice(0, 2000),
      outcome:
        t.version?.decision === "keep"
          ? JSON.stringify(t.version.base)
          : (t.steps
              .filter((s) => s.kind !== "verify")
              .at(-1)
              ?.result?.slice(0, 5000) ?? ""),
      records: t.sources
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => v.board?.[p.id]?.decision !== "Exclude")
        .slice(0, 6)
        .map(({ p, i }) => ({
          number: i + 1,
          title: p.title.slice(0, 180),
          excerpt: p.abstract.slice(0, 650),
        })),
    },
    null,
    2,
  );
}
