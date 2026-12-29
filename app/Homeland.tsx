import { useLanguage } from "./Language";
import { useState, useEffect, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Books,
  Check,
  Clock,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import {
  cargo,
  factories,
  modes,
  modeName,
  usesGemini,
  type State,
  type Paper,
  type Mode,
} from "../lib/model";

export function arrivals(data: State) {
  return [
    ...new Map(
      [...cargo(data), ...data.library].map((p) => [p.id, p]),
    ).values(),
  ];
}
export default function Hub({
  data,
  hub,
  selected,
  select,
  choosePaper,
  depart,
  launch,
  history,
  busy,
  reviewer,
  initialMode,
}: {
  data: State;
  hub: number;
  selected: Paper[];
  select: (p: Paper[]) => void;
  choosePaper: (p: Paper) => void;
  depart: () => void;
  launch: (i: number, papers: Paper[], question: string, mode: Mode) => void;
  history: ReactNode;
  busy: boolean;
  reviewer: boolean;
  initialMode: Mode;
}) {
  const { ui } = useLanguage();

  const f = factories[hub];
  const [step, go] = useState(selected.length ? "Task" : "Papers"),
    [question, ask] = useState<string>(f.task),
    [mode, setMode] = useState(initialMode),
    [q, setQ] = useState("");
  const items = arrivals(data);
  const filtered = items.filter((p) =>
    (p.title + " " + p.authors + " " + p.year)
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  useEffect(() => setMode(initialMode), [initialMode]);
  function toggle(p: Paper) {
    select(
      selected.some((x) => x.id === p.id)
        ? selected.filter((x) => x.id !== p.id)
        : [...selected, p].slice(0, 5),
    );
  }
  return (
    <section className="wrap sub hubScreen">
      <div className="row spread">
        <button className="textbtn" onClick={depart}>
          <ArrowLeft />
          {ui("Knowledge Club")}
        </button>
        <button
          className="textbtn"
          onClick={() => go(step === "History" ? "Papers" : "History")}
        >
          <Clock />
          {step === "History" ? ui("Choose papers") : ui("History")}
        </button>
      </div>
      <div className="hubBanner row">
        <img src={"/hub" + hub + ".png"} alt="" />
        <div>
          <h1>{ui(f.name)}</h1>
          <small>
            {f.crew
              .map(
                (role) =>
                  role +
                  " (" +
                  (usesGemini(role, reviewer, hub) ? "Gemini" : "Codex") +
                  ")",
              )
              .join("  +  ")}{" "}
            {ui("→ Director")}
          </small>
        </div>
      </div>
      {step === "History" ? (
        <>
          <h2>{ui("History")}</h2>
          <div className="frame">{history}</div>
        </>
      ) : step === "Papers" ? (
        <>
          <div className="row spread">
            <h2>{ui("Choose papers")}</h2>
            <small>
              {selected.length} {ui("of 5 selected")}
            </small>
          </div>
          <div className="row search">
            <MagnifyingGlass />
            <input
              type="search"
              aria-label={ui("Filter available papers")}
              value={q}
              placeholder={ui("Filter papers…")}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="frame" key="arrivals">
            {filtered.length ? (
              filtered.map((p) => {
                const picked = selected.some((x) => x.id === p.id);
                return (
                  <div key={p.id} className="record">
                    <button
                      className="tick"
                      aria-label={ui("Select ") + p.title}
                      aria-pressed={picked}
                      disabled={!picked && selected.length === 5}
                      onClick={() => toggle(p)}
                    >
                      {picked && <Check weight="bold" />}
                    </button>
                    <button
                      className="plain grow"
                      onClick={() => choosePaper(p)}
                    >
                      <span className="tagline">
                        {[p.origin, p.year, p.abstract ? "" : "No abstract"]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <b>{p.title}</b>
                    </button>
                    <button
                      className="round"
                      aria-label={ui("Read ") + p.title}
                      onClick={() => choosePaper(p)}
                    >
                      <ArrowRight />
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="empty">
                <Books size={30} />
                {items.length > 0 && (
                  <button className="pill" onClick={() => setQ("")}>
                    {ui("Clear filter")}
                  </button>
                )}
                <h3>
                  {items.length
                    ? ui("No matching papers")
                    : ui("Find or save a paper to get started")}
                </h3>
                {!items.length && (
                  <button className="dark" onClick={depart}>
                    {ui("Find papers")}
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="row spread frameActions">
            <button
              className="textbtn"
              disabled={!selected.length}
              onClick={() => select([])}
            >
              {ui("Clear selection")}
            </button>
            <button
              className="primary"
              disabled={!selected.length}
              onClick={() => go("Task")}
            >
              {ui("Set up task")} <ArrowRight />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="row spread">
            <h2>{ui("Review task")}</h2>
            <button className="textbtn" onClick={() => go("Papers")}>
              {ui("Change papers ·")} {selected.length}
            </button>
          </div>
          <div className="frame taskFrame" key="task">
            <div className="chips row">
              {selected.map((p) => (
                <button
                  key={p.id}
                  title={p.title}
                  onClick={() => {
                    toggle(p);
                    if (selected.length === 1) go("Papers");
                  }}
                >
                  <span>{p.title}</span>
                  <X />
                </button>
              ))}
            </div>
            <label>
              {ui("Instructions for the crew")}
              <textarea
                aria-label={ui("Task for crew")}
                maxLength={4000}
                value={question}
                onChange={(e) => ask(e.target.value)}
              />
            </label>
            <small>
              {ui("Selected excerpts go to")}{" "}
              {reviewer ? ui("Codex and Gemini") : "Codex"}
              {ui(". Public search stays off.")}
            </small>
          </div>
          <div className="row spread frameActions">
            <select
              aria-label={ui("When to ask me")}
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
            >
              {modes.map((m) => (
                <option key={m} value={m}>
                  {ui(modeName(m))}
                </option>
              ))}
            </select>
            <button
              className="primary"
              disabled={busy || !selected.length || !question.trim()}
              onClick={() => launch(hub, selected, question, mode)}
            >
              {mode === "Review plan" ? ui("Plan my task") : ui("Start task")}{" "}
              <ArrowRight />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
