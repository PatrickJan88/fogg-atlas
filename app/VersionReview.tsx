import type { Turn } from "../lib/model";
import { differences } from "../lib/version";
import { compareBaseline, equation, type Study } from "../lib/simulator";
import { useLanguage } from "./Language";

export function Changes({ base, proposed }: { base: Study; proposed: Study }) {
  const { ui } = useLanguage();
  const rows = differences(base, proposed);
  return (
    <div className="versionRows">
      {rows.map(({ label, before, after }) => (
        <div key={label}>
          <strong>
            {ui(label.replace(/ \d+$/, ""))}
            {label.match(/ \d+$/)?.[0]}
          </strong>
          <div className="versionValues">
            <div>
              <small>{ui("Baseline")}</small>
              {label === "Equation" ? equation(base) : before}
            </div>
            <div>
              <small>{ui("Proposed")}</small>
              {label === "Equation" ? equation(proposed) : after}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
export function VersionReview({
  t,
  id,
  act,
  busy,
}: {
  t: Turn;
  id: string;
  busy: boolean;
  act: (request: Record<string, unknown>) => void;
}) {
  const { ui } = useLanguage(),
    v = t.version!;
  const diff = <Changes base={v.base} proposed={v.proposed} />;
  if (v.decision)
    return (
      <details>
        <summary>
          {ui(v.decision === "keep" ? "Baseline kept" : "New version approved")}
        </summary>
        {diff}
      </details>
    );
  const result = compareBaseline(v.base, v.proposed);
  const added = v.proposed.factors.slice(v.base.factors.length);
  const decide = (decision: string) =>
    act({
      action: "decideVersion",
      id,
      taskTime: t.time,
      cursor: t.events?.length ?? 0,
      decision,
    });
  return (
    <section className="versionReview" aria-label={ui("Review changes")}>
      <h3>{ui("Review changes")}</h3>
      <p role="status">
        {ui(
          result.status === "match"
            ? added.length
              ? "With new inputs at zero, the baseline matches at every tested point."
              : "The baseline matches at every tested point."
            : result.status === "drift"
              ? "The measure or existing inputs changed. Review before comparing."
              : result.status === "no-zero"
                ? "New inputs cannot be set to zero. Check comparability."
                : "The proposed calculation changes baseline results.",
        )}
      </p>
      {added.map((f, i) => (
        <div key={f.name}>
          <b>{f.name}</b> ·{" "}
          {v.proposed.conditions
            .map(
              (c) =>
                c.name +
                " " +
                c.values[v.base.factors.length + i] +
                " " +
                f.unit,
            )
            .join(" · ")}
        </div>
      ))}
      {v.base.assumption !== v.proposed.assumption && (
        <p>
          <b>{ui("Assumptions")}</b> · {v.proposed.assumption}
        </p>
      )}
      <details open={result.status !== "match"}>
        <summary>{ui("Compare versions")}</summary>
        <small>
          {ui("Baseline")} · {new Date(v.at).toLocaleString()}
        </small>
        {diff}
      </details>
      <div className="row flex">
        <button className="pill" disabled={busy} onClick={() => decide("keep")}>
          {ui("Keep baseline")}
        </button>
        <button
          className="primary"
          disabled={busy}
          onClick={() => decide("approve")}
        >
          {ui("Approve new version")}
        </button>
      </div>
    </section>
  );
}
