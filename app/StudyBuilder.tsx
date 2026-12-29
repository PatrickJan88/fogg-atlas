"use client";
import Survey from "./Survey";
import { useLanguage } from "./Language";

import { useEffect, useMemo, useState } from "react";
import {
  equation,
  seriesCache,
  sensitivity,
  output,
  sample,
  validateStudy,
  type Study,
} from "../lib/simulator";
import { Changes } from "./VersionReview";
import { differences } from "../lib/version";
import { originalIdea, revisionPrefix } from "../lib/studyBrief";
import { fieldFor, fields, starters, type Field } from "../lib/fields";

const fmt = (n: number) =>
  new Intl.NumberFormat("en", { maximumSignificantDigits: 5 }).format(n);
const colors = ["#5288de", "#df742e", "#42a377", "#b469db", "#bb5274"];
type Snapshot = {
  parentTask?: string;
  study: Study;
  field: Field;
  idea: string;
  source: string;
  at: string;
  x: number;
  values: number[];
  feedback: string;
};
export type ReviewLab = (
  brief: string,
  build?: boolean,
  field?: Field,
  parentTask?: string,
) => void;
function download(runs: Snapshot[]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          {
            version: 1,
            kind: "Hypothetical scenarios",
            participants: 0,
            runs: runs.map((r) => ({
              ...r,
              equation: equation(r.study),
              samples: sample(r.study),
              checks: sensitivity(r.study, r.x),
            })),
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  a.download = "fogg-experiments.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Plot({
  curves,
  study: s,
  x,
  setX,
}: {
  curves: ReturnType<typeof seriesCache>;
  study: Study;
  x: number;
  setX: (v: number) => void;
}) {
  const { ui } = useLanguage();

  const series = useMemo(() => curves(s).points, [s, curves]);
  const checks = useMemo(() => sensitivity(s, x), [s, x]);
  const ys = series.flatMap((p) => p.values),
    low = Math.min(...ys),
    high = Math.max(...ys);
  const scale = (v: number) =>
    high === low ? 135 : 240 - 210 * ((v - low) / (high - low));
  const d = s.driver,
    ratio = (x - d.min) / (d.max - d.min),
    pos = ratio * 600;
  const now = output(s, x);
  return (
    <div className="labPlot">
      <div className="studyLine">
        <strong>{ui(s.outcome)}</strong>
        <span>{ui(s.unit)}</span>
      </div>
      <small>{ui("Drag the chart or use the arrow keys.")}</small>
      <div className="plotArea">
        <div className="scale">
          {[high, (high + low) / 2, low].map((n, i) => (
            <span key={i}>{fmt(n)}</span>
          ))}
        </div>
        <div className="plotGraph">
          <svg
            viewBox="0 0 600 270"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {[30, 82.5, 135, 187.5, 240].map((y) => (
              <path
                key={y}
                d={`M0 ${y}H600`}
                stroke="var(--line)"
                strokeDasharray="4 4"
              />
            ))}
            {now.map((_, i) => (
              <polyline
                key={i}
                points={series
                  .map((p, j) => j * 6 + "," + scale(p.values[i]))
                  .join(" ")}
                fill="none"
                stroke={colors[i]}
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
                strokeDasharray={["", "8 4", "2 4", "12 3 2 3", "5 2"][i]}
              />
            ))}
            <path
              d={`M${pos} 0v270`}
              stroke="currentColor"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {now.map((n, i) => (
            <i
              key={i}
              style={{
                top: scale(n) / 2.7 + "%",
                left: ratio * 100 + "%",
                borderColor: colors[i],
              }}
            />
          ))}
          <input
            aria-label={ui(d.name)}
            aria-valuetext={fmt(x) + " " + d.unit}
            type="range"
            min={d.min}
            max={d.max}
            step={
              Number.isInteger(d.min) &&
              Number.isInteger(d.max) &&
              d.max - d.min >= 10
                ? 1
                : (d.max - d.min) / 100
            }
            value={x}
            onChange={(e) => setX(Number(e.target.value))}
          />
          <div className="axisEnds">
            <span>{fmt(d.min)}</span>
            <span>{fmt(d.max)}</span>
          </div>
        </div>
      </div>
      <div className="studyLine readValue">
        <span>
          {ui(d.name)} · {ui(d.unit)}
        </span>
        <b>{fmt(x)}</b>
      </div>
      <table>
        <thead>
          <tr>
            <th>{ui("Condition")}</th>
            <th>{ui(s.unit)}</th>
            <th>{ui("Change")}</th>
          </tr>
        </thead>
        <tbody aria-live="polite">
          {s.conditions.map((c, i) => (
            <tr key={i}>
              <th scope="row">
                <i style={{ background: colors[i] }} />
                {ui(c.name)}
              </th>
              <td>{fmt(now[i])}</td>
              <td>
                {i === 0
                  ? ui("Baseline")
                  : (now[i] > now[0] ? "+" : "") + fmt(now[i] - now[0])}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <details>
        <summary>{ui("Sensitivity checks")}</summary>
        <p>
          {ui("Equal and reversed inputs")} ·{" "}
          {checks.consistent ? ui("Passed") : ui("Check inputs")}
        </p>
        <p>
          {ui("Can change the ranking")} ·{" "}
          {checks.changes.join(", ") || ui("None found in this test")}
        </p>
        {checks.negative && (
          <p>{ui("Negative values found. Check the units.")}</p>
        )}
        <p>
          {ui(
            "101 points and one factor at a time. Calibrate with observations.",
          )}
        </p>
      </details>
    </div>
  );
}
export function StudyBuilder({
  question,
  initial,
  reviewed,
  parentTask,
  field,
  review,
  busy,
  other,
  issue,
  archive,
  restore,
}: {
  question: string;
  initial?: Study;
  reviewed?: boolean;
  parentTask?: string;
  field: Field;
  review?: ReviewLab;
  busy: boolean;
  other: (mode: "quick" | "mobility") => void;
  issue?: string;
  archive?: (r: import("../lib/labHistory").LabInput) => void;
  restore?: Extract<import("../lib/labHistory").SavedLab, { kind: "builder" }>;
}) {
  const { ui } = useLanguage();

  const [curves] = useState(seriesCache);
  const [domain, pick] = useState(field),
    [idea, type] = useState(originalIdea(question)),
    [study, edit] = useState(initial || starters[field]);
  const [source, cite] = useState(
      initial ? "Crew proposal" : "Illustrative example",
    ),
    [approved, approve] = useState(false),
    [x, setX] = useState(study.start);
  const [feedback, note] = useState(""),
    [runs, save] = useState<Snapshot[]>([]);
  const [example, mark] = useState(!initial);
  const [origin, link] = useState<string>();
  const [locked, lock] = useState<Study>();
  function load(next: Study, label: string) {
    link(undefined);
    lock(next);
    edit(next);
    setX(next.start);
    approve(false);
    cite(label);
    note("");
  }
  useEffect(() => {
    if (restore) {
      link(restore.parentTask);
      pick(fieldFor(restore.field));
      type(restore.idea);
      lock(restore.study);
      edit(restore.study);
      cite(restore.source);
      note(restore.feedback);
      setX(restore.x);
      approve(true);
      mark(false);
      return;
    }
    pick(field);
    type(originalIdea(question));
    load(
      initial || starters[field],
      initial ? "Crew proposal" : "Illustrative example",
    );
    link(initial ? parentTask : undefined);
    if (initial && reviewed) approve(true);
    mark(!initial);
  }, [field, question, initial, restore, reviewed, parentTask]);
  const ready = useMemo(() => {
    try {
      validateStudy(study);
      return !!source.trim();
    } catch {
      return false;
    }
  }, [study, source]);
  function change(next: Study) {
    edit(next);
    approve(false);
  }
  function snapshot(): Snapshot {
    return {
      study,
      idea,
      field: domain,
      x,
      source,
      values: output(study, x),
      feedback,
      at: new Date().toISOString(),
    };
  }
  function keep() {
    const r = snapshot();
    save((prev) => [{ ...r, parentTask: origin }, ...prev]);
    return r;
  }
  const changed = ready && locked && differences(locked, study).length > 0;
  const rebuild =
    locked && !example
      ? revisionPrefix +
        JSON.stringify({
          ...snapshotForRebuild(),
          feedback:
            idea === originalIdea(question)
              ? "Recheck this same study without changing its definitions or assumptions."
              : idea,
        })
      : idea.trim();
  function snapshotForRebuild() {
    return {
      study: locked,
      idea: originalIdea(question) || idea,
      field: domain,
      x: locked!.start,
      source,
      at: new Date().toISOString(),
    };
  }
  const revision = approved ? revisionPrefix + JSON.stringify(snapshot()) : "";
  return (
    <div
      className="studyScroll"
      tabIndex={0}
      role="region"
      aria-label={ui("Experiment builder")}
    >
      <div className="studyLayout">
        <div className="studySide">
          <label>
            {ui("Research field")}
            <select
              value={domain}
              onChange={(e) => {
                const f = e.target.value as Field;
                pick(f);
                load(starters[f], "Illustrative example");
                mark(true);
              }}
            >
              {fields.map((f) => (
                <option key={f} value={f}>
                  {ui(f)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {ui("Research idea")}
            <textarea
              rows={4}
              maxLength={4000}
              placeholder={ui("Describe what you want to compare and measure…")}
              value={idea}
              onChange={(e) => type(e.target.value)}
            />
          </label>
          {review ? (
            <>
              <button
                className="exReview"
                disabled={!idea.trim() || busy || rebuild.length > 4000}
                onClick={() => review(rebuild, true, domain, origin)}
              >
                {ui("Build with crew ↗")}
              </button>
              <small>
                {ui("Review sharing and the plan first. Online search is off.")}
              </small>
            </>
          ) : (
            <small>
              {ui("Local examples only. This account has no connected crew.")}
            </small>
          )}
          {issue && <p role="alert">{issue}</p>}
          <div className="modelLinks">
            <b>{ui("Try a local model")}</b>
            <button
              onClick={() => {
                load(starters[domain], "Illustrative example");
                mark(true);
              }}
            >
              {ui(starters[domain].title)} <span>↗</span>
            </button>
            <button onClick={() => other("quick")}>
              {ui("Time & alerts")} <span>↗</span>
            </button>
            {domain === fields[0] && (
              <button onClick={() => other("mobility")}>
                {ui("Mobility lab")} <span>↗</span>
              </button>
            )}
          </div>
          {!!runs.length && (
            <div className="modelLinks">
              <b>
                {ui("Saved runs ·")} {runs.length}
              </b>
              <small>
                {ui(
                  archive
                    ? "Saved runs are in My tasks."
                    : "Export before reloading this tab.",
                )}
              </small>
              {runs.map((r, i) => (
                <button
                  key={i}
                  onClick={() => {
                    pick(r.field);
                    type(r.idea);
                    load(r.study, r.source);
                    link(r.parentTask);
                    note(r.feedback);
                    setX(r.x);
                    approve(true);
                    mark(false);
                  }}
                >
                  {ui("Run")} {runs.length - i} · {fmt(r.x)}{" "}
                  <span>{ui("Restore")}</span>
                </button>
              ))}
              <button onClick={() => download(runs)}>
                {ui("Export JSON ↓")}
              </button>
            </div>
          )}
        </div>
        <div className="studyBody">
          <div className="studyLine">
            <span className="studyTag">
              {example
                ? ui("Example")
                : source === "Crew proposal"
                  ? ui("Crew proposal")
                  : ui("Saved model")}{" "}
              {ui("· Hypothetical")}
            </span>
            {approved && (
              <button onClick={() => approve(false)}>
                {ui("Edit inputs")}
              </button>
            )}
          </div>
          <h2>{ui(study.title)}</h2>
          {!approved ? (
            <div className="studyForm">
              <p>{ui(study.assumption)}</p>
              <div className="studyEquation">
                {ui(study.outcome)} ({ui(study.unit)}) ={" "}
                {equation({
                  ...study,
                  driver: { ...study.driver, name: ui(study.driver.name) },
                  factors: study.factors.map((a) => ({
                    ...a,
                    name: ui(a.name),
                  })),
                })}
              </div>
              <div className="driverDef">
                <b>{ui(study.driver.name)}</b>
                <span>
                  {fmt(study.driver.min)} – {fmt(study.driver.max)}{" "}
                  {ui(study.driver.unit)}
                </span>
              </div>
              <div className="studyFactors">
                {study.conditions.map((c, i) => (
                  <fieldset key={i}>
                    <legend>
                      {i === 0 ? ui("Baseline") : ui("Condition ") + (i + 1)}
                    </legend>
                    <input
                      aria-label={ui("Condition ") + (i + 1) + ui(" name")}
                      maxLength={56}
                      value={
                        c.name === starters[domain].conditions[i]?.name
                          ? ui(c.name)
                          : c.name
                      }
                      onChange={(e) =>
                        change({
                          ...study,
                          conditions: study.conditions.map((old, j) =>
                            j === i ? { ...old, name: e.target.value } : old,
                          ),
                        })
                      }
                    />
                    {study.factors.map((a, k) => (
                      <label key={k}>
                        {ui(a.name)} · {ui(a.unit)}
                        <input
                          type="number"
                          step="any"
                          min={a.min}
                          max={a.max}
                          aria-label={ui(c.name) + " " + ui(a.name)}
                          value={
                            Number.isFinite(c.values[k]) ? c.values[k] : ""
                          }
                          onChange={(e) =>
                            change({
                              ...study,
                              conditions: study.conditions.map((old, j) =>
                                j === i
                                  ? {
                                      ...old,
                                      values: old.values.map((v, l) =>
                                        k === l ? e.target.valueAsNumber : v,
                                      ),
                                    }
                                  : old,
                              ),
                            })
                          }
                        />
                        <small>
                          {fmt(a.min)} – {fmt(a.max)}
                        </small>
                      </label>
                    ))}
                  </fieldset>
                ))}
              </div>
              <label>
                {ui("Assumption source")}
                <input
                  maxLength={180}
                  value={ui(source)}
                  onChange={(e) => cite(e.target.value)}
                />
              </label>
              <small>{ui(study.limit)}</small>
              {changed && locked && (
                <>
                  <h4>{ui("Review changes")}</h4>
                  <Changes base={locked} proposed={study} />
                  <button onClick={() => edit(locked)}>
                    {ui("Keep baseline")}
                  </button>
                </>
              )}
              {!ready && (
                <span role="alert">
                  {ui(
                    "Use distinct names, a source and numbers within each range.",
                  )}
                </span>
              )}
              <div className="studyLine">
                <small>{ui("Runs locally · No participants")}</small>
                <button
                  className="exReview"
                  disabled={!ready}
                  onClick={() => {
                    lock(study);
                    approve(true);
                  }}
                >
                  {ui("Approve & run →")}
                </button>
              </div>
            </div>
          ) : (
            <>
              <Plot curves={curves} study={study} x={x} setX={setX} />
              <small>{ui(study.limit)}</small>
              <Survey key={idea || question} question={idea || question} />
              <label>
                {ui("Researcher feedback")}
                <textarea
                  rows={2}
                  maxLength={500}
                  value={feedback}
                  placeholder={ui("What should change?")}
                  onChange={(e) => note(e.target.value)}
                />
              </label>
              <div className="exBar">
                <button
                  className="exReview"
                  disabled={busy}
                  onClick={() => {
                    const r = keep();
                    archive?.({ ...r, kind: "builder", parentTask: origin });
                  }}
                >
                  {ui("Save run")}
                </button>
                {review && (
                  <button
                    disabled={
                      busy || !feedback.trim() || revision.length > 4000
                    }
                    onClick={() => {
                      keep();
                      review(revision, true, domain, origin);
                    }}
                  >
                    {ui("Request changes")}
                  </button>
                )}
                <span role="status">
                  {runs.length ? runs.length + ui(" saved") : ""}
                </span>
              </div>
              {review && revision.length > 4000 && (
                <small>
                  {ui("Shorten the idea or feedback to send a revision.")}
                </small>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
