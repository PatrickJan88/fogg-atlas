import type { Study } from "./simulator";
import type { Turn } from "./model";

export type Revision = {
  base: Study;
  proposed: Study;
  feedback: string;
  at: string;
  decision?: "keep" | "approve";
};
export type Difference = { label: string; before: string; after: string };

export function differences(base: Study, proposed: Study) {
  const rows: Difference[] = [];
  function compare(label: string, before: string, after: string) {
    if (before !== after) rows.push({ label, before, after });
  }
  const axis = (v: Study["driver"] | undefined) =>
    v ? v.name + " · " + v.min + "–" + v.max + " " + v.unit : "—";
  compare("Outcome", base.outcome, proposed.outcome);
  compare("Unit", base.unit, proposed.unit);
  compare("Shared input", axis(base.driver), axis(proposed.driver));
  compare("Starting value", String(base.start), String(proposed.start));
  for (
    let i = 0;
    i < Math.max(base.factors.length, proposed.factors.length);
    i++
  )
    compare(
      "Factor " + (i + 1),
      axis(base.factors[i]),
      axis(proposed.factors[i]),
    );
  function values(s: Study, i: number) {
    const c = s.conditions[i];
    return c
      ? c.name +
          " · " +
          c.values
            .map(
              (n, j) => s.factors[j].name + " = " + n + " " + s.factors[j].unit,
            )
            .join(" · ")
      : "—";
  }
  for (
    let i = 0;
    i < Math.max(base.conditions.length, proposed.conditions.length);
    i++
  )
    compare("Condition " + (i + 1), values(base, i), values(proposed, i));
  compare("Assumptions", base.assumption, proposed.assumption);
  compare("Limitations", base.limit, proposed.limit);
  if (JSON.stringify(base.formula) !== JSON.stringify(proposed.formula))
    compare("Equation", base.formula.join(" "), proposed.formula.join(" "));
  return rows;
}
export function pendingVersion(t: Turn) {
  return !!t.version && !t.version.decision;
}
export function resolveVersion(
  t: Turn,
  decision: "keep" | "approve",
  time?: number,
  cursor?: number,
) {
  const review = t.version;
  if (
    !review ||
    review.decision ||
    t.status !== "waiting" ||
    time !== t.time ||
    cursor !== (t.events?.length ?? 0) ||
    cursor === undefined ||
    !t.buildStudy
  )
    throw Error(
      "This version is no longer awaiting your decision. Refresh the task.",
    );
  review.decision = decision;
  t.simulation = decision === "keep" ? review.base : review.proposed;
  t.status = "done";
  t.message = "";
}
