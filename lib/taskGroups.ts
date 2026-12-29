import type { Voyage, State } from "./model";
import type { SavedLab } from "./labHistory";

export type Entry = Voyage | SavedLab;
export const modelOf = (entry: Entry) =>
  "turns" in entry
    ? entry.turns.find((t) => t.buildStudy)?.simulation
    : entry.kind === "builder"
      ? entry.study
      : undefined;
export function taskGroups(data: Pick<State, "voyages" | "labs">) {
  const byId = new Map<string, Entry[]>();
  const earlier = new Map<string, Voyage | null>();
  const key = (v: Voyage, idea: string, model: unknown) =>
    JSON.stringify([v.field, idea.trim(), model]);
  function add(row: Entry, parent?: string) {
    const members = (parent && byId.get(parent)) || [];
    members.push(row);
    byId.set(row.id, members);
  }
  for (const v of [...data.voyages].sort(
    (a, b) => a.turns[0].time - b.turns[0].time,
  )) {
    const t = v.turns[0];
    let parent = v.parentTask;
    // Legacy records have no parent pointer. Never infer lineage from a title.
    if (!parent && t.buildStudy && t.baseline) {
      const match = earlier.get(key(v, t.baseline.idea, t.baseline.study));
      if (match && match.turns[0].time < t.time) parent = match.id;
    }
    add(v, parent);
    if (t.buildStudy && t.simulation) {
      const k = key(v, t.baseline?.idea || t.question, t.simulation);
      earlier.set(k, earlier.has(k) ? null : v);
    }
  }
  for (const lab of [...(data.labs ?? [])].sort(
    (a, b) => a.updated - b.updated,
  ))
    add(lab, lab.kind === "builder" ? lab.parentTask : undefined);
  return { byId, groups: [...new Set(byId.values())] };
}
