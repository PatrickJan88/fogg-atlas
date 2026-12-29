import type { Turn, TaskEvent } from "./model";

// Store links into immutable step outputs, not copies of paper text or model prompts.
export function recordEvent(t: Turn, event: Omit<TaskEvent, "at">) {
  (t.events ??= []).push({ at: Date.now(), ...event });
}
export function guidance(t: Turn) {
  return (
    t.events
      ?.flatMap((e) => (e.guidance ? [e.guidance] : []))
      .join("\n")
      .slice(-10000) || undefined
  );
}
// Share the most recent guidance within one total budget, keeping authorship
// and time on each item even if an earlier note has to be shortened.
export function guidanceNotes(t: Turn, limit = 10000) {
  const notes: { at: number; source: string; text: string }[] = [];
  for (const entry of [...(t.events ?? [])].reverse()) {
    if (limit <= 0) break;
    if (!entry.guidance) continue;
    const text = entry.guidance.slice(-limit);
    notes.unshift({ at: entry.at, source: "Researcher", text });
    limit -= text.length;
  }
  return notes;
}
export function citationWarnings(t: Turn, result: string, records: number[]) {
  const cited = new Set(
    [...result.matchAll(/\[(\d+(?:,\s*\d+)*)\](?!\()/g)].flatMap((m) =>
      m[1].split(",").map(Number),
    ),
  );
  const warnings: string[] = [];
  for (const n of cited) {
    if (!records.includes(n) || !t.sources[n - 1])
      warnings.push("[" + n + "] was outside the supplied records.");
    else if (!t.sources[n - 1].abstract.trim())
      warnings.push(
        "[" + n + "] had metadata only. Verify any findings in the paper.",
      );
  }
  return warnings.slice(0, 12);
}
export function checkTask(t: Turn, time?: number, cursor?: number) {
  if (
    (time !== undefined && time !== t.time) ||
    (cursor !== undefined && cursor !== (t.events?.length ?? 0))
  )
    throw Error("The task changed. Refresh and review the current step.");
}
