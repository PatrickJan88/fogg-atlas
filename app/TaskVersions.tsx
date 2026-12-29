import { useState, type ReactNode } from "react";
import { type Entry, modelOf } from "../lib/taskGroups";
import { output, compareBaseline } from "../lib/simulator";
import { Changes } from "./VersionReview";
import { useLanguage } from "./Language";

export default function TaskVersions({
  rows,
  id,
  open,
  saved,
}: {
  rows: Entry[];
  id: string;
  open: (id: string) => void;
  saved: ReactNode;
}) {
  const { ui } = useLanguage();
  const versions = rows.filter((v) => "turns" in v);
  const index = versions.findIndex((v) => v.id === id);
  const [left, L] = useState(0),
    [right, R] = useState(index > 0 ? index : Math.max(1, versions.length - 1));
  const a = modelOf(rows[left]),
    b = modelOf(rows[right]);
  const label = (v: Entry, i: number) =>
    ("turns" in v
      ? "V" + (i + 1)
      : ui("Run") + " " + (i + 1 - versions.length)) +
    " · " +
    v.title;
  const matched =
    a &&
    b &&
    (compareBaseline(a, b).status === "match" ||
      compareBaseline(b, a).status === "match");
  const x =
    rows[right] && !("turns" in rows[right]) && rows[right].kind === "builder"
      ? rows[right].x
      : b?.start;
  const fmt = (n: number) =>
    Number(n.toPrecision(6)).toLocaleString(undefined, {
      maximumFractionDigits: 8,
    });
  return (
    <details className="taskVersions">
      <summary>
        {ui("Compare results")} · V{index + 1} / {versions.length}
      </summary>
      <div className="versionLinks">
        {versions.map((v, i) => (
          <button
            key={v.id}
            aria-current={v.id === id ? "page" : undefined}
            onClick={() => open(v.id)}
          >
            {label(v, i)}
          </button>
        ))}
      </div>
      {saved}
      <div className="pairPick">
        {[left, right].map((value, i) => (
          <label key={i}>
            {ui(i ? "Compare with" : "Baseline")}
            <select
              value={value}
              onChange={(e) => (i ? R : L)(Number(e.target.value))}
            >
              {rows.map((v, j) => (
                <option key={v.id} value={j}>
                  {label(v, j)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {left === right ? (
        <p>{ui("Choose two versions.")}</p>
      ) : !a || !b ? (
        <p>{ui("Results pending review.")}</p>
      ) : (
        <>
          {matched && x != null ? (
            <>
              <p>
                {ui("Simulated")} · {a.outcome} ({a.unit})<br />
                {a.driver.name} · {x} {a.driver.unit}
              </p>
              <table>
                <thead>
                  <tr>
                    <th>{ui("Condition")}</th>
                    <th>{ui("Baseline")}</th>
                    <th>{ui("Comparison")}</th>
                    <th>{ui("Change")}</th>
                  </tr>
                </thead>
                <tbody>
                  {output(a, x).map((n, i) => {
                    const m = output(b, x)[i];
                    return (
                      <tr key={i}>
                        <th>{a.conditions[i].name}</th>
                        <td>{fmt(n)}</td>
                        <td>{fmt(m)}</td>
                        <td>
                          {m > n ? "+" : ""}
                          {fmt(m - n)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          ) : (
            <p>
              {ui(
                "Inputs or measures differ. Check the changes before comparing.",
              )}
            </p>
          )}
          <details>
            <summary>{ui("Compare versions")}</summary>
            <Changes base={a} proposed={b} />
          </details>
        </>
      )}
    </details>
  );
}
