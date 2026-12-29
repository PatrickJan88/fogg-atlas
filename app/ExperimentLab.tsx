"use client";
import { useLanguage } from "./Language";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  experimentBrief,
  receipt,
  setupFor,
  summary,
  validSetup,
  type Metric,
  type Setup,
  type Snapshot,
} from "../lib/experiment";
import "./experiment.css";
import { createPortal } from "react-dom";
import { StudyBuilder, type ReviewLab } from "./StudyBuilder";
import { fieldFor, type Field } from "../lib/fields";
import type { Voyage } from "../lib/model";
type LabPage = "builder" | "quick" | "mobility";
import { MobilityLab } from "./MobilityLab";
import type { LabInput, SavedLab } from "../lib/labHistory";
import { isMobility, timingProposal } from "../lib/routes";

const fmt = (n: number) => Number(n.toFixed(2)).toString();
export function ExperimentLab({
  field,
  voyage,
  issue,
  question = "",
  review,
  busy,
  resetKey = "",
  archive,
}: {
  question?: string;
  field: Field;
  voyage?: Voyage;
  issue?: string;
  review?: ReviewLab;
  busy: boolean;
  resetKey?: string;
  archive?: (run: LabInput) => void;
}) {
  const { ui, language, setLanguage } = useLanguage();

  const zh = language === "zh-CN";
  const [page, go] = useState<LabPage>("builder"),
    [run, selectRun] = useState(0),
    [host, mount] = useState<HTMLElement | null>(null);
  const mobility = page === "mobility";
  const generated = voyage?.turns.find((t) => t.time === run && t.simulation);
  const reviewed = voyage?.turns.find(
    (t) => t.time === run && t.status === "done",
  );
  const reviewedAnswer = reviewed?.steps
    .filter((s) => s.kind !== "verify")
    .at(-1)?.result;
  const proposal = useMemo(
    () =>
      reviewed
        ? timingProposal(reviewed.question, reviewedAnswer ?? "")
        : undefined,
    [reviewed?.question, reviewedAnswer],
  );
  const [idea, prefill] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [restored, restore] = useState<SavedLab>();
  const [routeQuestion, setRouteQuestion] = useState("");

  const [setup, set] = useState<Setup>(() => setupFor(question)),
    [runs, save] = useState<Snapshot[]>([]),
    [note, write] = useState(""),
    [choice, choose] = useState("Revise"),
    [open, show] = useState(false);
  const [recent, remember] = useState("");
  const alerts = setup.metric === "alerts",
    ok = validSetup(setup),
    current = ok ? summary(setup) : null;
  const max = Math.max(1, ...(current?.results.map((x) => x.total) ?? []));
  function navigate(next: LabPage, stamp = 0) {
    const url = new URL(location.href);
    url.searchParams.set("lab", next);
    if (stamp) url.searchParams.set("run", String(stamp));
    else url.searchParams.delete("run");
    history.pushState({ atlasLab: true }, "", url);
    go(next);
    selectRun(stamp);
    show(true);
  }
  function launch(stamp = 0) {
    if (!stamp && question.trim() && question !== recent) {
      set(setupFor(question));
      setRouteQuestion(question);
      prefill(question);
      write("");
      choose("Revise");
      remember(question);
    }
    const task = voyage?.turns.find(
      (t) => t.time === stamp && t.status === "done",
    );
    const street = task
      ? timingProposal(task.question, "")
      : !stamp && isMobility(question);
    navigate(street ? "mobility" : "builder", stamp);
  }
  function close() {
    const url = new URL(location.href);
    url.searchParams.delete("lab");
    url.searchParams.delete("run");
    history.replaceState(null, "", url);
    show(false);
    requestAnimationFrame(() =>
      opener.current?.isConnected
        ? opener.current.focus()
        : document.querySelector<HTMLElement>(".composer textarea")?.focus(),
    );
  }
  useEffect(() => {
    mount(document.getElementById("lab-page"));
    function read() {
      const params = new URLSearchParams(location.search),
        next = params.get("lab");
      if (next === "builder" || next === "mobility" || next === "quick") {
        go(next);
        selectRun(Number(params.get("run")));
        show(true);
      } else show(false);
    }
    read();
    window.addEventListener("popstate", read);
    window.addEventListener("atlas-lab-close", read);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("atlas-lab-close", read);
    };
  }, [resetKey]);
  useEffect(() => {
    const start = (event: Event) => {
      opener.current = document.activeElement as HTMLElement;
      const detail = (event as CustomEvent<number | SavedLab>).detail;
      if (detail && typeof detail === "object") {
        restore({ ...detail });
        if (detail.kind === "quick") {
          set(detail.setup);
          write(detail.note);
          choose(detail.choice);
        }
        navigate(detail.kind);
      } else {
        restore(undefined);
        launch(detail || 0);
      }
    };
    window.addEventListener("atlas-lab", start);
    return () => window.removeEventListener("atlas-lab", start);
  });
  useEffect(() => {
    if (open) {
      ref.current?.querySelector<HTMLElement>("h1")?.focus();
      ref.current
        ?.querySelector(".exScroll:not([hidden]),.studyScroll")
        ?.scrollTo(0, 0);
    }
  }, [open, page, run]);
  const fields = alerts
    ? ["Miss rate (%)", "False alarm (%)"]
    : ["Routine (s)", "Complex (s)"];
  const unit = alerts ? "errors per 100 checks" : "seconds per task";
  function snapshot(): Snapshot {
    return { setup, at: new Date().toISOString(), note, choice };
  }
  function keep() {
    const r = snapshot();
    save((old) => [r, ...old]);
    return r;
  }
  function download() {
    const data = runs.map(receipt);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "experiment-runs.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function changeMetric(metric: Metric) {
    if (metric !== setup.metric) {
      const next = setupFor(setup.question, metric);
      set({
        ...next,
        options: next.options.map((o, i) => ({
          ...o,
          name: setup.options[i].name,
        })),
      });
      choose("Revise");
      write("");
    }
  }
  return (
    <>
      {host &&
        createPortal(
          <div
            hidden={!open}
            role="region"
            className={"experiment" + (mobility ? " exMobility" : "")}
            ref={ref}
            lang={language}
            aria-label={mobility && zh ? "出行实验室" : ui("Experiment lab")}
          >
            <div className="exHeader">
              <button className="labExit" onClick={close}>
                {zh && mobility ? "← 返回" : ui("← Back")}
              </button>
              <h1 tabIndex={-1}>
                {mobility
                  ? zh
                    ? "出行实验室"
                    : ui("Mobility lab")
                  : ui("Experiment lab")}
              </h1>
              {mobility && (
                <button
                  className="labLang"
                  lang={zh ? "en" : "zh-Hans"}
                  onClick={() => setLanguage(zh ? "en" : "zh-CN")}
                >
                  {zh ? "EN" : "中文"}
                </button>
              )}
              {page !== "builder" && (
                <button
                  className="labHome"
                  onClick={() => navigate("builder", run)}
                >
                  {zh && mobility ? "实验设计" : ui("Builder")}
                </button>
              )}
            </div>
            {issue && <small role="alert">{issue}</small>}
            <div className="routeHost" hidden={!mobility}>
              <MobilityLab
                zh={zh}
                key={resetKey}
                question={routeQuestion}
                proposal={proposal}
                archive={archive}
                restore={restored?.kind === "mobility" ? restored : undefined}
                busy={busy}
                review={review}
                close={() => close()}
                active={open && mobility}
                back={() => navigate("quick", run)}
              />
            </div>
            <div className="builderHost" hidden={page !== "builder"}>
              {run && !generated && !proposal ? (
                <p role="status">
                  {ui("Open this simulator from its original task.")}
                </p>
              ) : (
                <StudyBuilder
                  field={generated ? fieldFor(voyage?.field) : field}
                  question={generated?.question ?? idea}
                  initial={generated?.simulation}
                  parentTask={generated ? voyage?.id : undefined}
                  reviewed={!!generated?.version?.decision}
                  archive={archive}
                  restore={restored?.kind === "builder" ? restored : undefined}
                  busy={busy}
                  review={review}
                  issue={issue}
                  other={(m) => {
                    setRouteQuestion(idea);
                    navigate(m, run);
                  }}
                />
              )}
            </div>
            {page === "quick" && (
              <>
                <div
                  className="exScroll"
                  tabIndex={0}
                  role="region"
                  aria-label={ui("Experiment settings and results")}
                >
                  <div className="exBadge">
                    {ui("Simulation · 0 participants · Runs locally")}
                  </div>
                  <label>
                    {ui("Study question")}
                    <textarea
                      rows={2}
                      maxLength={4000}
                      value={setup.question}
                      placeholder={ui(
                        "Compare three designs or test a change…",
                      )}
                      onChange={(e) =>
                        set({ ...setup, question: e.target.value })
                      }
                    />
                  </label>
                  <div className="exBar">
                    <button
                      aria-pressed={!alerts}
                      onClick={() => changeMetric("time")}
                    >
                      {ui("Task time")}
                    </button>
                    <button
                      aria-pressed={alerts}
                      onClick={() => changeMetric("alerts")}
                    >
                      {ui("Alert errors")}
                    </button>
                    <button
                      onClick={() => {
                        setRouteQuestion(setup.question);
                        navigate("mobility", run);
                      }}
                    >
                      {ui("Mobility lab")}
                    </button>
                  </div>
                  <small>
                    {alerts
                      ? ui(
                          "Misses and false alarms count equally here. This example cannot assess safety.",
                        )
                      : ui(
                          "Each design has two assumed task durations. Change the mix to test the trade-off.",
                        )}
                  </small>
                  <div className="exGrid">
                    <div>
                      <div className="exInputs" aria-hidden="true">
                        <b>{ui("Design")}</b>
                        {fields.map((x) => (
                          <b key={x}>{ui(x)}</b>
                        ))}
                      </div>
                      {setup.options.map((o, i) => {
                        const change = (patch: Partial<typeof o>) =>
                          set({
                            ...setup,
                            options: setup.options.map((x, j) =>
                              j === i ? { ...x, ...patch } : x,
                            ),
                          });
                        return (
                          <div key={i} className="exInputs">
                            <input
                              aria-label={ui("Design ") + (i + 1)}
                              value={ui(o.name)}
                              maxLength={35}
                              onChange={(e) => change({ name: e.target.value })}
                            />
                            {(["first", "second"] as const).map((key, j) => (
                              <input
                                key={key}
                                type="number"
                                step="any"
                                min={0}
                                max={alerts ? 100 : 3600}
                                aria-label={
                                  (ui(o.name) || ui("Design ") + (i + 1)) +
                                  " " +
                                  ui(fields[j])
                                }
                                value={Number.isNaN(o[key]) ? "" : o[key]}
                                onChange={(e) =>
                                  change({ [key]: e.target.valueAsNumber })
                                }
                              />
                            ))}
                          </div>
                        );
                      })}
                      <label className="exMix">
                        {alerts
                          ? ui("Checks with an obstacle or event")
                          : ui("Routine tasks")}{" "}
                        · {setup.mix}%
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="1"
                          value={setup.mix}
                          onChange={(e) =>
                            set({ ...setup, mix: Number(e.target.value) })
                          }
                        />
                      </label>
                      <label>
                        {ui("Assumption source")}
                        <input
                          value={
                            setup.source === "Illustrative assumptions"
                              ? ui(setup.source)
                              : setup.source
                          }
                          maxLength={160}
                          onChange={(e) =>
                            set({ ...setup, source: e.target.value })
                          }
                        />
                      </label>
                    </div>
                    <section className="exChart" aria-live="polite">
                      <b>
                        {ui("Expected")} {ui(unit)}
                      </b>
                      {current ? (
                        current.results.map((r, i) => (
                          <div className="exRow" key={i}>
                            <span>{ui(r.name)}</span>
                            <b>{fmt(r.total)}</b>
                            <div aria-hidden="true">
                              <i
                                style={{ width: (r.total / max) * 100 + "%" }}
                              />
                            </div>
                            {alerts && (
                              <small>
                                {fmt(r.first)} {ui("missed ·")} {fmt(r.second)}{" "}
                                {ui("false")}
                              </small>
                            )}
                          </div>
                        ))
                      ) : (
                        <p>
                          {!setup.question.trim()
                            ? ui("Enter a question to compare designs.")
                            : ui(
                                "Use three unique names, a source and values from 0 to ",
                              ) +
                              (alerts ? 100 : 3600) +
                              "."}
                        </p>
                      )}
                    </section>
                  </div>
                  <details>
                    <summary>{ui("How it works")}</summary>
                    <p>
                      {alerts
                        ? ui(
                            "Missed = events × miss rate. False alarms = remaining checks × false alarm rate. The bars show their sum.",
                          )
                        : ui(
                            "Mean duration = routine share × routine time + complex share × complex time.",
                          )}{" "}
                      {ui(
                        "Each bar is relative to the longest bar. Inputs start as examples. Test the assumptions with users before drawing conclusions.",
                      )}
                    </p>
                  </details>
                  <div
                    className="exBar"
                    role="group"
                    aria-label={ui("Your decision")}
                  >
                    {["Revise", "Test with users", "Hold"].map((c) => (
                      <button
                        key={c}
                        aria-pressed={choice === c}
                        onClick={() => choose(c)}
                      >
                        {ui(c)}
                      </button>
                    ))}
                  </div>
                  <label>
                    {ui("Feedback")}
                    <textarea
                      rows={2}
                      maxLength={600}
                      value={note}
                      onChange={(e) => write(e.target.value)}
                      placeholder={ui("What should change or be checked?")}
                    />
                  </label>
                  {review &&
                    ok &&
                    experimentBrief(snapshot()).length > 4000 && (
                      <span role="alert">
                        {ui(
                          "Shorten the question or feedback for crew review.",
                        )}
                      </span>
                    )}
                  {!!runs.length && (
                    <details>
                      <summary>
                        {ui("Saved runs ·")} {runs.length}
                      </summary>
                      <small>
                        {ui(
                          archive
                            ? "Saved runs are in My tasks."
                            : "Kept in this tab until reload. Export to keep a copy.",
                        )}
                      </small>
                      {runs.map((r, i) => (
                        <div className="exSaved" key={r.at}>
                          <span>
                            {new Date(r.at).toLocaleString()} · {r.choice} ·{" "}
                            {r.setup.mix}%<br />
                            {r.setup.question}
                            <br />
                            {summary(r.setup)
                              .results.map((x) => x.name + " " + fmt(x.total))
                              .join(" · ")}{" "}
                            {summary(r.setup).unit}
                          </span>
                          <button
                            onClick={() => {
                              set(r.setup);
                              write(r.note);
                              choose(r.choice);
                            }}
                          >
                            {ui("Restore")}
                          </button>
                        </div>
                      ))}
                      <button onClick={download}>{ui("Export JSON")}</button>
                    </details>
                  )}
                </div>
                <div className="exFooter">
                  <button
                    disabled={!ok || busy}
                    onClick={() => {
                      const r = keep();
                      archive?.({ kind: "quick", ...r });
                    }}
                  >
                    {ui("Save run")}
                  </button>
                  <small role="status">
                    {runs.length ? runs.length + ui(" saved") : ""}
                  </small>
                  {review && (
                    <button
                      className="exReview"
                      disabled={
                        !ok || busy || experimentBrief(snapshot()).length > 4000
                      }
                      onClick={() => {
                        const r = keep();
                        close();
                        review(experimentBrief(r));
                      }}
                    >
                      {ui("Ask crew")}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>,
          host,
        )}
    </>
  );
}
