import type { Voyage, Turn, Step } from "./model";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

// Only pin a lightweight model listed for the local Codex client. Never use an
// API key, hidden model, separate endpoint or third-party fallback here.
export function lightModel(catalog?: {
  models: { slug: string; visibility: string }[];
}) {
  try {
    const list =
      catalog ??
      JSON.parse(
        readFileSync(join(homedir(), ".codex", "models_cache.json"), "utf8"),
      );
    return ["gpt-6-luna", "gpt-5.6-luna"].find((slug) =>
      list.models.some(
        (m: { slug: string; visibility: string }) =>
          m.slug === slug && m.visibility === "list",
      ),
    );
  } catch {
    return undefined;
  }
}

// Restrict the shortcut to self-contained edits. Ambiguous, sourced or
// multi-part questions retain the full planning and evidence path.
export function simpleEdit(v: Voyage, t: Turn) {
  if (
    v.factory != null ||
    v.turns.length !== 1 ||
    v.region ||
    v.notes ||
    t.sources.length ||
    t.target !== "Auto" ||
    t.audit ||
    t.question.length > 1800
  )
    return false;
  return (
    /^(?:(?:please )?(?:rephrase|rewrite|shorten|proofread|translate|format|fix (?:the )?grammar)\b|请?(?:润色|翻译|改写|缩短))[^:\n：]{0,80}[:\n：]\s*\S.{4}/isu.test(
      t.question.trim(),
    ) &&
    !/review|research gap|search\b|contradic|references?|citations?|verify|evidence|peer.review|screen |debate|compare|analy[sz]e|evaluate|rubric|methodolog|validity|critique|study design|文献|证据|审稿|比较|评估/i.test(
      t.question,
    )
  );
}
export function useSmall(t: Turn, s: Step) {
  if (s.difficulty === "complex" || s.difficulty === "critical") return false;
  if (t.abstractOnly)
    return s.kind === "judge" && !t.events?.some((e) => e.guidance);
  if (
    s.kind === "map" ||
    (s.kind === "worker" &&
      s.role === "Librarian" &&
      (s.difficulty === "routine" || s.difficulty === "simple"))
  )
    return t.sources.every(
      (p) => p.origin !== "PDF" && p.abstract.length <= 1800,
    );
  return (
    !!t.lightweight && s.kind === "judge" && !t.events?.some((e) => e.guidance)
  );
}

// Only a single, complete abstract with a narrow, explicit instruction qualifies.
export function directAbstract(v: Voyage, t: Turn) {
  const p = t.sources[0];
  return (
    v.factory == null &&
    !v.turns.length &&
    !v.region &&
    !v.notes &&
    !t.audit &&
    !t.external &&
    t.target === "Auto" &&
    t.sources.length === 1 &&
    p.origin !== "PDF" &&
    p.abstract.trim().length >= 80 &&
    p.abstract.length <= 2400 &&
    /^(?:(?:please )?(?:briefly )?summari[sz]e (?:this|the|the attached) abstract|(?:请)?总结(?:这篇|该)?摘要)[.。!！]?$/i.test(
      t.question.trim(),
    )
  );
}
