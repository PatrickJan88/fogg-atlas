import { useLanguage } from "./Language";
import {
  SearchTerms,
  SearchTrail,
  EvidenceReview,
  Guidance,
  checkpointTitle,
  needsReview,
  taskLabel,
} from "./Evidence";
import Portrait from "./Portrait";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  Check,
  CheckCircle,
  Clock,
  Pause,
  Play,
  SpinnerGap,
} from "@phosphor-icons/react";
import {
  usesGemini,
  outsideAgent,
  modeName,
  roleName,
  type Paper,
  type TaskEvent,
  type Turn,
  type Voyage,
} from "../lib/model";
import Rich from "./Rich";
import { methodLabel, freeSpecialist } from "../lib/workflows";
import { pendingVersion } from "../lib/version";
import { metrics } from "../lib/quality";
import { providers, cloud, ScoutReport } from "./Cloud";
import "./task.css";

const formatTime = (at: number) =>
  new Date(at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
function historyFor(t: Turn) {
  const log: TaskEvent[] = [...(t.events ?? [])];
  // Older tasks have outputs but no execution timestamps or handoff metadata.
  const saved: TaskEvent[] = [];
  t.steps.forEach((s, i) => {
    if (
      s.result &&
      !log.some(
        (e) =>
          e.step === i &&
          (e.type === "result" ||
            (e.type === "control" && e.detail?.startsWith("Skipped"))),
      )
    )
      saved.push({
        type: "result",
        step: i,
        role: s.role,
        provider: s.provider,
        at: 0,
        detail: s.task,
      });
  });
  for (const review of providers)
    if (t[review] && !log.some((e) => e.review === review))
      saved.push({
        type: "review",
        review,
        at: t[review]!.time,
        provider: t[review]!.model,
      });
  return [...saved, ...log];
}
import { Suggestions } from "./Consent";
export default function TaskChat({
  v,
  t,
  select,
  back,
  inspect,
  act,
  busy,
  revise,
  explain,
  note,
  setNote,
  query,
  setQuery,
}: {
  v: Voyage;
  t: Turn;
  select: (time: number) => void;
  back: () => void;
  inspect: (p: Paper) => void;
  act: (payload: Record<string, unknown>, fn?: () => void) => void;
  busy: boolean;
  revise: () => void;
  note: string;
  setNote: (v: string) => void;
  query: string;
  setQuery: (v: string) => void;
  explain: () => void;
}) {
  const { ui } = useLanguage();
  const m = metrics(t);

  const last = t === v.turns.at(-1),
    done = t.status === "done",
    running = t.status === "running",
    next = t.steps.find((s) => !s.result);
  const [supervise, setSupervise] = useState(false);
  const feed = useRef<HTMLDivElement>(null),
    [follow, setFollow] = useState(!done);
  const events = historyFor(t);
  const [highlight, focus] = useState<number>();
  const send = (action: string) =>
    act(
      {
        action,
        id: v.id,
        taskTime: t.time,
        cursor: action === "pause" ? undefined : (t.events?.length ?? 0),
        ...(["resume", "skip", "solo", "plans"].includes(action)
          ? { notes: note, q: query, supervise }
          : {}),
      },
      () => {
        setNote("");
        setSupervise(false);
        setFollow(true);
        focus(undefined);
      },
    );
  useEffect(() => {
    const el = feed.current;
    if (el && follow) el.scrollTop = el.scrollHeight;
  }, [events.length, follow, t.status]);
  const jump = (index: number, result = false) => {
    const el = feed.current;
    const selector = '[data-step="' + index + '"]';
    const item =
      (result
        ? el?.querySelector<HTMLElement>(
            ".taskMessage:not(.taskStart)" + selector,
          )
        : null) ??
      el?.querySelector<HTMLElement>(".taskMessage" + selector) ??
      el?.querySelector<HTMLElement>(selector);
    if (!el || !item) return;
    setFollow(false);
    focus(index);
    el.scrollTop +=
      item.getBoundingClientRect().top - el.getBoundingClientRect().top - 10;
  };
  const names = (i: number, original?: string) => {
    const s = t.steps[i];
    if (i === 0)
      return ui(t.revisionOf ? "Director · Revision" : "Director · Plan");
    if (s.kind === "verify") return ui("Check evidence");
    if (s.kind === "judge") return ui("Director · Answer");
    return (
      ui(roleName(original || s.role)) +
      (s.batch !== undefined
        ? " · Batch " + (s.batch + 1)
        : s.round
          ? " · " + s.round
          : "")
    );
  };
  const warningCount = events.reduce((a, e) => a + (e.checks?.length ?? 0), 0);
  return (
    <section className="wrap lab taskChat">
      <div className="chatHeading">
        <button className="textbtn" onClick={back}>
          <ArrowLeft />
          {ui("Back to task")}
        </button>
        <h1>{ui("Task history")}</h1>
        <i
          className={
            "status " +
            (t.status === "done" && needsReview(t) ? "waiting" : t.status)
          }
        >
          {ui(taskLabel(t))}
        </i>
        {t.workflow && (
          <button className="textbtn methodLink" onClick={explain}>
            {ui("How it works")}
          </button>
        )}
        {v.turns.length > 1 && (
          <select
            aria-label={ui("Select task")}
            value={t.time}
            onChange={(e) => select(Number(e.target.value))}
          >
            {v.turns.map((turn, i) => (
              <option key={turn.time} value={turn.time}>
                {ui("Task")} {i + 1} · {turn.question.slice(0, 55)}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="taskLayout">
        <div className="taskSteps">
          <div className="taskRoute">
            <strong>
              {t.lightweight ? ui("Text edit") : ui(methodLabel(t))}
            </strong>
            <small>
              {ui(modeName(t.mode))} · {t.sources.length}{" "}
              {t.sources.length === 1 ? ui("source") : ui("sources")}
            </small>
          </div>
          <div className="frame taskList">
            {t.steps.map((s, i) => {
              const active =
                running &&
                !s.result &&
                (s === next ||
                  (s.kind === "map" &&
                    events.some((e) => e.step === i && e.type === "start")));
              const logged = events.some((e) => e.step === i);
              const provider =
                s.provider ??
                outsideAgent(t, s) ??
                (s.role === "Search"
                  ? "Public search"
                  : freeSpecialist(t, s)
                    ? "OpenRouter"
                    : usesGemini(s.role, t.reviewer, v.factory, t.assignments)
                      ? "Gemini"
                      : !s.kind && i === 0 && v.factory != null && s.result
                        ? "Club"
                        : "Codex");
              return (
                <button
                  key={i}
                  className={
                    highlight === i ? "picked" : s === next ? "upNext" : ""
                  }
                  disabled={!logged}
                  title={s.task}
                  onClick={() => jump(i)}
                >
                  <Portrait role={s.role} />
                  <span>
                    {names(i)}
                    <small>{provider}</small>
                  </span>
                  {s.result ? (
                    <CheckCircle weight="fill" className="stepDone" />
                  ) : active ? (
                    <SpinnerGap className="spin" />
                  ) : (
                    <Clock />
                  )}
                </button>
              );
            })}
          </div>
          <small className="chatKey">
            {ui("Independent agents see only their assigned inputs.")}
          </small>
        </div>
        <div className="taskStream">
          <div
            className="frame eventFeed"
            aria-label={ui("Task messages")}
            role="region"
            tabIndex={0}
            ref={feed}
            onScroll={(e) => {
              const el = e.currentTarget;
              setFollow(el.scrollHeight - el.scrollTop - el.clientHeight < 38);
            }}
          >
            <details className="chatUser">
              <summary>{ui("Run details")}</summary>
              {t.completion && <p>{t.completion}</p>}
              <p>
                {ui("AI steps completed")} · {m.calls} / {m.attempts}{" "}
                {ui("started")} · {ui("Control actions")} · {m.actions} ·{" "}
                {ui("Revisions")} · {m.retries}
              </p>
              {m.seconds != null && (
                <p>
                  {ui("Elapsed including waits")} · {m.seconds}s
                </p>
              )}
              {m.checks != null && (
                <p>
                  {ui("Supported checks")} · {m.verified}/{m.checks}
                </p>
              )}
              {t.steps.some((s) => s.model?.startsWith("atlas-")) && (
                <p>
                  Antigravity ·{" "}
                  {[
                    ...new Set(
                      t.steps
                        .map((s) => s.model)
                        .filter((n) => n?.startsWith("atlas-")),
                    ),
                  ].join(", ")}
                </p>
              )}
            </details>
            <div className="chatUser">
              <small>
                {ui("You ·")} {new Date(t.time).toLocaleDateString()} ·{" "}
                {formatTime(t.time)}
              </small>
              {t.question.length > 600 ? (
                <details>
                  <summary>
                    {t.question.includes("paired-route-v2")
                      ? ui("Mobility lab")
                      : t.question.slice(0, 94) + "…"}
                  </summary>
                  {t.question}
                </details>
              ) : (
                t.question
              )}
            </div>
            {events.some((e) => !e.at) && (
              <div className="taskNotice">
                {ui("Timing and handoffs unavailable for earlier steps.")}
              </div>
            )}
            {events.map((e, j) => {
              const s = e.step == null ? undefined : t.steps[e.step];
              const stamp = e.at ? (
                <time dateTime={new Date(e.at).toISOString()}>
                  {formatTime(e.at)}
                </time>
              ) : null;
              if (e.type === "control")
                return (
                  <div className="chatUser" data-step={e.step} key={j}>
                    <small>
                      {ui("You ·")} {stamp}
                    </small>
                    {e.detail}
                    {e.guidance && <div>{e.guidance}</div>}
                  </div>
                );
              if (e.type === "system")
                return (
                  <div className="taskNotice" key={j}>
                    {stamp} {e.detail && ui(e.detail)}
                  </div>
                );
              const start = e.type === "start";
              const output = e.review
                ? t[e.review]?.text
                : !start
                  ? s?.result
                  : undefined;
              return (
                <div
                  key={j}
                  data-step={e.step}
                  className={
                    "taskMessage " +
                    (start ? "taskStart " : "") +
                    (highlight !== undefined && highlight === e.step
                      ? "focused"
                      : "")
                  }
                >
                  <div className="taskAuthor">
                    {e.review ? (
                      <Portrait avatar={cloud[e.review].avatar} />
                    ) : (
                      <Portrait role={e.role} />
                    )}
                    <b>
                      {e.review
                        ? cloud[e.review].role
                        : e.step != null
                          ? names(e.step, e.role)
                          : e.role}
                    </b>
                    <small>
                      {e.provider}{" "}
                      {start
                        ? ui("· Assignment")
                        : e.type === "result"
                          ? ui("· Result")
                          : ""}
                    </small>
                    {stamp}
                  </div>
                  {e.detail && <p>{e.detail}</p>}
                  {s?.kind === "board" && !start && (
                    <small>
                      {ui("Shared board ·")}{" "}
                      {e.at
                        ? new Date(e.at).toLocaleDateString()
                        : ui("Time unavailable")}
                    </small>
                  )}
                  {e.review === "grok" && t.grok ? (
                    <ScoutReport result={t.grok} />
                  ) : (
                    output &&
                    !(s?.kind === "verify" && t.evidenceChecks?.length) && (
                      <Rich
                        value={output}
                        papers={t.sources}
                        inspect={inspect}
                      />
                    )
                  )}
                  {!start && s?.role === "Search" && (
                    <SearchTrail t={t} inspect={inspect} />
                  )}
                  {!start && s?.kind === "verify" && (
                    <EvidenceReview t={t} inspect={inspect} />
                  )}
                  {!!e.from?.length && (
                    <div className="inputLinks">
                      <small>{ui("Used input from")}</small>
                      {e.from.map((i) => (
                        <button key={i} onClick={() => jump(i, true)}>
                          {names(i)}
                        </button>
                      ))}
                    </div>
                  )}
                  {!!e.records?.length && (
                    <details>
                      <summary>
                        {s?.role === "Search"
                          ? ui("Papers found")
                          : e.step === 0 && !t.revisionOf
                            ? ui("Attached titles")
                            : ui("Papers provided")}{" "}
                        · {e.records.length}
                      </summary>
                      {e.records.map((n) => (
                        <button
                          key={n}
                          className="ref"
                          onClick={() => inspect(t.sources[n - 1])}
                        >
                          [{n}] {t.sources[n - 1]?.title}
                        </button>
                      ))}
                    </details>
                  )}
                  {!(s?.kind === "verify" && t.evidenceChecks?.length) &&
                    e.checks?.map((check, i) => (
                      <p key={i} className="citeFlag">
                        {check}
                      </p>
                    ))}
                </div>
              );
            })}
            {running && (
              <div role="status" className="taskNotice">
                <SpinnerGap className="spin" /> {roleName(next?.role)}{" "}
                {ui("is working…")}
              </div>
            )}
          </div>
          <div className="chatDecision">
            <div className="chatLine">
              <b role="status">
                {done
                  ? t.accepted
                    ? ui("Answer accepted")
                    : t.unchanged
                      ? ui("Same answer · Check your request")
                      : needsReview(t)
                        ? ui("Check evidence before accepting")
                        : ui("Ready for review")
                  : next
                    ? (running ? ui("Working · ") : ui("Next · ")) +
                      ui(roleName(next.role))
                    : ui("Task status")}
              </b>
              {!!warningCount && (
                <button
                  className="textbtn"
                  onClick={() =>
                    jump(events.find((e) => e.checks?.length)!.step!, true)
                  }
                >
                  {warningCount} {ui("evidence")}{" "}
                  {warningCount === 1 ? ui("flag") : ui("flags")}
                </button>
              )}
              {!follow && (
                <button
                  className="textbtn"
                  onClick={() => {
                    setFollow(true);
                    focus(undefined);
                  }}
                >
                  <ArrowDown />
                  {ui("Jump to latest")}
                </button>
              )}
            </div>
            {!last ? (
              <button
                className="pill"
                onClick={() => select(v.turns.at(-1)!.time)}
              >
                {ui("Return to latest question")}
              </button>
            ) : pendingVersion(t) ? (
              <button className="primary" onClick={back}>
                {ui("Review changes")}
              </button>
            ) : done ? (
              <div className="chatLine">
                {!t.accepted && (
                  <button
                    className={needsReview(t) ? "pill" : "primary"}
                    disabled={busy}
                    onClick={() => send("accept")}
                  >
                    {needsReview(t) ? (
                      ui("Accept with limits")
                    ) : (
                      <>
                        <Check /> {ui("Accept answer")}
                      </>
                    )}
                  </button>
                )}
                <button
                  className={needsReview(t) ? "primary" : "pill"}
                  onClick={revise}
                >
                  {ui("Request revision")}
                </button>
              </div>
            ) : running ? (
              <div className="chatLine">
                <button
                  className="pill"
                  disabled={busy}
                  onClick={() => send("pause")}
                >
                  <Pause /> {ui("Pause & guide")}
                </button>
                <small>{ui("Resuming restarts the interrupted step.")}</small>
              </div>
            ) : (
              <>
                {next?.role === "Search" ? (
                  <SearchTerms step={next} value={query} set={setQuery} />
                ) : (
                  <small className="taskPrompt">
                    {checkpointTitle(t) || next?.task}
                  </small>
                )}
                {t.checkpoint && (
                  <Guidance t={t} value={note} select={setNote} />
                )}
                {t.clarify && (
                  <Suggestions
                    choices={t.clarify.choices}
                    value={note}
                    select={setNote}
                  />
                )}
                <textarea
                  aria-label={
                    t.clarify
                      ? ui("Your answer")
                      : ui("Guidance for remaining agents")
                  }
                  value={note}
                  maxLength={4000}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    t.clarify || t.checkpoint
                      ? ui("Choose an option or write your own…")
                      : ui("Add guidance for the remaining agents…")
                  }
                />
                <div className="chatLine">
                  <button
                    disabled={
                      busy || (!!(t.clarify || t.checkpoint) && !note.trim())
                    }
                    className="primary"
                    onClick={() => send("resume")}
                  >
                    <Play weight="fill" />
                    {t.checkpoint
                      ? ui("Continue")
                      : t.clarify
                        ? ui("Continue planning")
                        : t.status === "waiting"
                          ? t.mode === "Review plan"
                            ? ui("Approve plan")
                            : ui("Approve ") + roleName(next?.role)
                          : t.routerFailed
                            ? ui("Retry free models")
                            : ui("Resume")}
                  </button>
                  {(next?.role === "Search" || next?.kind === "audit") && (
                    <button
                      disabled={busy}
                      className="pill"
                      onClick={() => send("skip")}
                    >
                      {next.role === "Search"
                        ? ui("Skip search")
                        : ui("Skip local check")}
                    </button>
                  )}
                  {t.status === "error" &&
                    t.reviewer &&
                    next?.kind !== "audit" && (
                      <button
                        disabled={busy}
                        className="pill"
                        onClick={() => send(t.routerFailed ? "plans" : "solo")}
                      >
                        {t.routerFailed
                          ? ui("Continue with Codex & Gemini")
                          : ui("Finish with Codex")}
                      </button>
                    )}
                  {t.mode !== "Step by step" && (
                    <label>
                      <input
                        type="checkbox"
                        checked={supervise}
                        onChange={(e) => setSupervise(e.target.checked)}
                      />{" "}
                      {ui("Ask before each remaining step")}
                    </label>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
