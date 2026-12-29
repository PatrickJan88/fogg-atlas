"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import RouteComparison from "./RouteComparison";
import StreetView from "./StreetView";
import {
  aids,
  eventNames,
  presets,
  initialDesign,
  benchmark,
  validDesign,
  routeBrief,
  routeRecord,
  type Design,
  type Trial,
  weather,
  type Weather,
  type Proposal,
} from "../lib/routes";

const symbol = ["■", "▲", "●"];
const fmt = (x: number) => x.toFixed(2);
export function MobilityLab({
  zh,
  proposal,
  archive,
  restore,
  question,
  busy,
  review,
  close,
  active,
  back,
}: {
  zh: boolean;
  proposal?: Proposal;
  archive?: (r: import("../lib/labHistory").LabInput) => void;
  restore?: Trial;
  question: string;
  busy: boolean;
  review?: (s: string) => void;
  close: () => void;
  active: boolean;
  back: () => void;
}) {
  const tr = (en: string, cn: string) => (zh ? cn : en);
  const labels = zh ? ["地面", "高处", "行人"] : eventNames;
  const names = zh ? ["传统盲杖", ...aids.slice(1)] : aids;
  const decisionLabel = (v: string) =>
    zh
      ? ({ Revise: "修改", "Plan a study": "规划研究", Hold: "暂缓" }[v] ?? v)
      : v;
  const [previousCounts, rememberCounts] = useState([4, 3, 10]);
  const [design, configure] = useState(() =>
    initialDesign(question || undefined),
  );
  const [three, mode] = useState(false),
    [expanded, expand] = useState(false);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [seconds, seek] = useState(0),
    [speed, rate] = useState(1),
    [playing, play] = useState(false);
  const [decision, decide] = useState("Revise"),
    [feedback, note] = useState(""),
    [runs, save] = useState<Trial[]>([]);
  useEffect(() => {
    configure(
      restore?.design ?? proposal?.base ?? initialDesign(question || undefined),
    );
    rememberCounts([4, 3, 10]);
    seek(0);
    play(false);
    decide(restore?.decision ?? "Revise");
    note(restore?.feedback ?? "");
  }, [question, proposal, restore]);
  const result = useMemo(
    () => (active && validDesign(design) ? benchmark(design) : null),
    [design, active],
  );
  const end = result ? Math.max(...result.journeys.map((j) => j.seconds)) : 0;
  useEffect(() => {
    if (!playing || !active || seconds >= end) {
      play(false);
      return;
    }
    let last = performance.now(),
      frame = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      if (dt >= 1 / 30) {
        last = now;
        if (!document.hidden)
          seek((old) => Math.min(end, old + Math.min(dt, 0.25) * speed));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, active, speed, seconds >= end, end]);
  useEffect(() => {
    const update = () =>
      expand(document.fullscreenElement === sceneRef.current);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  useEffect(() => {
    if (!active) {
      mode(false);
      play(false);
    }
  }, [active]);

  function patch(changes: Partial<Design>) {
    configure({ ...design, ...changes });
    play(false);
    seek(0);
  }
  function count(i: number, value: number) {
    if (!value)
      rememberCounts((old) =>
        old.map((n, j) => (i === j ? design.counts[i] || n : n)),
      );
    patch({ counts: design.counts.map((n, j) => (i === j ? value : n)) });
  }
  function snap(): Trial {
    return { design, at: new Date().toISOString(), decision, feedback };
  }
  function keep() {
    const t = snap();
    save((old) => [t, ...old]);
    return t;
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(runs.map(routeRecord), null, 2)], {
        type: "application/json",
      }),
    );
    a.download = "mobility-routes.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const tooLong = useMemo(
    () =>
      result &&
      routeBrief({ design, decision, feedback, at: new Date().toISOString() })
        .length > 4000,
    [result, design, decision, feedback],
  );
  const savedRows = useMemo(
    () => runs.map((t) => benchmark(t.design).rows),
    [runs],
  );
  const weatherName = (w: string) =>
    zh
      ? ({ Clear: "晴天", Fog: "雾天", Rain: "雨天", Snow: "雪天" }[w] ?? w)
      : w;
  const currentWeather = weather[design.weather];
  return (
    <>
      <div
        className="exScroll routeScroll"
        role="region"
        aria-label={tr("Mobility comparison", "出行对比")}
        tabIndex={0}
      >
        <div className="exBar routeIntro">
          <button onClick={back}>{tr("Time & alerts", "时间与提醒")}</button>
          <span className="exBadge">
            {tr("Hypothetical rates · 0 participants", "假设值 · 0 名参与者")}
          </span>
        </div>
        <details>
          <summary>{tr("Research question", "研究问题")}</summary>
          <textarea
            rows={4}
            maxLength={4000}
            aria-label={tr("Mobility study question", "出行研究问题")}
            value={design.question}
            onChange={(e) => patch({ question: e.target.value })}
          />
        </details>
        {proposal?.timing && proposal.reason && (
          <div className="proposalBox">
            <b>{tr("Crew hypothesis", "团队假设")}</b>
            <p>{proposal.reason}</p>
            <small>
              {tr(
                "Ground / overhead / pedestrian · Response pause",
                "地面 / 高处 / 行人 · 响应停顿",
              )}
            </small>
            {names.map((name, i) => (
              <small key={i}>
                {name} · {proposal.timing!.lead[i].join(" / ")} m ·{" "}
                {proposal.timing!.delay[i]} s
              </small>
            ))}
            <div className="exBar">
              <button
                onClick={() =>
                  patch({
                    ...proposal.base,
                    ...proposal.timing,
                    source:
                      "Crew hypothesis · " + proposal.reason!.slice(0, 170),
                  })
                }
              >
                {tr("Test proposal", "测试建议")}
              </button>
              <button onClick={() => patch(proposal.base)}>
                {tr("Original", "原始条件")}
              </button>
            </div>
          </div>
        )}
        <div className={"routeColumns" + (three ? " in3d" : "")}>
          <div className="routeControls">
            <b>{tr("Street scenario", "街道场景")}</b>
            <div className="exBar">
              {Object.entries(presets).map(([label, counts], i) => (
                <button
                  key={tr(label, ["安静街道", "高峰时段", "道路施工"][i])}
                  aria-pressed={counts.every((c, i) => c === design.counts[i])}
                  onClick={() => patch({ counts })}
                >
                  {tr(label, ["安静街道", "高峰时段", "道路施工"][i])}
                </button>
              ))}
            </div>
            <div className="routePair">
              <label>
                {tr("Weather", "天气")}
                <select
                  value={design.weather}
                  onChange={(e) =>
                    patch({ weather: e.target.value as Weather })
                  }
                >
                  {Object.keys(weather).map((w) => (
                    <option key={w} value={w}>
                      {weatherName(w)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {tr("Pace (m/s)", "步速 (m/s)")}
                <input
                  type="number"
                  step={0.05}
                  min={0.6}
                  max={2}
                  value={Number.isFinite(design.pace) ? design.pace : ""}
                  onChange={(e) => patch({ pace: e.target.valueAsNumber })}
                />
              </label>
            </div>
            {labels.map((x, i) => (
              <div className="eventSetting" key={i}>
                <label>
                  <input
                    type="checkbox"
                    checked={design.counts[i] > 0}
                    aria-label={tr("Include " + x, "启用" + x)}
                    onChange={(e) =>
                      count(i, e.target.checked ? previousCounts[i] : 0)
                    }
                  />
                  {symbol[i]} {x}
                  <b>{design.counts[i]}</b>
                </label>
                <input
                  type="range"
                  min={0}
                  max={15}
                  disabled={!design.counts[i]}
                  aria-label={tr(x + " events", x + "事件数")}
                  value={design.counts[i]}
                  onChange={(e) => count(i, Number(e.target.value))}
                />
              </div>
            ))}
            <div className="routePair">
              <label>
                {tr("Seed", "随机种子")}
                <input
                  type="number"
                  min={0}
                  max={999999}
                  value={Number.isNaN(design.seed) ? "" : design.seed}
                  onChange={(e) => patch({ seed: e.target.valueAsNumber })}
                />
              </label>
              <label>
                {tr("Routes", "路线数")}
                <select
                  aria-label={tr("Routes", "路线数")}
                  value={design.n}
                  onChange={(e) => patch({ n: Number(e.target.value) })}
                >
                  <option>30</option>
                  <option>100</option>
                </select>
              </label>
            </div>
            <small>
              {tr("Pace", "步速")} ×{currentWeather.pace} ·{" "}
              {tr("Extended preview", "额外预警距离")} ×{currentWeather.sight}
            </small>
          </div>
          <div className="routeMain" ref={sceneRef}>
            <div className="studyLine routeViewBar">
              <div
                role="group"
                className="exBar viewSwitch"
                aria-label={tr("Route view", "路线视图")}
              >
                <button
                  aria-pressed={!three}
                  onClick={() => {
                    play(false);
                    mode(false);
                  }}
                >
                  2D
                </button>
                <button
                  aria-pressed={three}
                  disabled={!result}
                  onClick={() => {
                    play(false);
                    mode(true);
                  }}
                >
                  3D
                </button>
              </div>
              {typeof document !== "undefined" &&
                document.fullscreenEnabled && (
                  <button
                    onClick={() => {
                      if (expanded) void document.exitFullscreen();
                      else
                        void sceneRef.current
                          ?.requestFullscreen()
                          .catch(() => {});
                    }}
                  >
                    {expanded
                      ? tr("Exit full screen", "退出全屏")
                      : tr("Full screen", "全屏")}
                  </button>
                )}
            </div>
            <div className="exBar playbackBar">
              <b>
                {tr("Route 1", "路线 1")} · {seconds.toFixed(1)} s
              </b>
              <button
                disabled={!result}
                className="exReview"
                onClick={() => {
                  if (seconds >= end) seek(0);
                  play(!playing);
                }}
              >
                {playing
                  ? tr("Pause", "暂停")
                  : seconds === end
                    ? tr("Replay", "重播")
                    : tr("Play", "播放")}
              </button>
              <button
                onClick={() => {
                  play(false);
                  seek(0);
                }}
              >
                {tr("Reset", "重置")}
              </button>
              <select
                aria-label={tr("Playback speed", "播放速度")}
                value={speed}
                onChange={(e) => rate(Number(e.target.value))}
              >
                {[1, 2, 4, 8].map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
            </div>
            {result ? (
              <>
                {three && active ? (
                  <StreetView
                    events={result.preview}
                    journeys={result.journeys}
                    seconds={seconds}
                    weather={design.weather}
                    names={names}
                    labels={labels}
                    zh={zh}
                    pause={() => play(false)}
                    step={(v) => {
                      play(false);
                      seek(v);
                    }}
                    back={() => {
                      play(false);
                      mode(false);
                    }}
                  />
                ) : (
                  <RouteComparison
                    journeys={result.journeys}
                    seconds={seconds}
                    weather={design.weather}
                    names={names}
                    events={result.preview}
                    zh={zh}
                  />
                )}
                <input
                  aria-label={tr("Elapsed seconds", "已用秒数")}
                  type="range"
                  min={0}
                  max={end}
                  step="any"
                  value={seconds}
                  onChange={(e) => {
                    play(false);
                    seek(e.target.valueAsNumber);
                  }}
                />
                <small>
                  {tr(
                    "A → B · 100 m · Dashed path · Elapsed / arrival time · Simulated",
                    "A → B · 100 米 · 虚线路径 · 已用时间 / 到达时间 · 模拟值",
                  )}
                </small>
              </>
            ) : (
              <span role="alert">
                {tr(
                  "Check the question, source, seed (0–999999), pace (0.6–2 m/s) and assumptions.",
                  "请检查问题、来源、种子 (0–999999)、步速 (0.6–2 m/s) 和假设。",
                )}
              </span>
            )}
          </div>
        </div>
        {result && (
          <div className="routeStats travelStats">
            <b>
              {tr("A → B · ", "A → B · ")}
              {design.n} {tr("paired routes", "条配对路线")}
            </b>
            <div
              className="metricWindow"
              role="region"
              tabIndex={0}
              aria-label={tr("Route outcomes", "路线结果")}
            >
              <table>
                <thead>
                  <tr>
                    {[
                      tr("Aid", "设备"),
                      tr("Time ± SD (s)", "耗时 ± 标准差 (秒)"),
                      tr("vs cane (s)", "与盲杖之差 (秒)"),
                      tr("Contacts", "接触"),
                      tr("Sidesteps", "侧向避让"),
                      tr("Yields", "等待"),
                      tr("Missed cues", "漏检"),
                    ].map((label) => (
                      <th key={label}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((r, i) => (
                    <tr key={r.name}>
                      <th scope="row">
                        {names[i]}
                        <div aria-hidden="true">
                          <i
                            style={{
                              width:
                                (100 * r.time.mean) /
                                  Math.max(
                                    ...result.rows.map((x) => x.time.mean),
                                  ) +
                                "%",
                            }}
                          />
                        </div>
                      </th>
                      <td>
                        {r.time.mean.toFixed(1)} ± {r.time.sd.toFixed(1)}
                      </td>
                      <td>
                        {i === 0
                          ? "—"
                          : (r.timeDelta > 0 ? "+" : "") +
                            r.timeDelta.toFixed(1)}
                      </td>
                      <td>{fmt(r.contact.mean)}</td>
                      <td>{fmt(r.steers)}</td>
                      <td>{fmt(r.yields)}</td>
                      <td>{fmt(r.mean)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <small>
              {tr(
                "Averages per route. Contact means centres within 0.6 m. Assumptions only, with no safety ranking.",
                "每条路线的平均值。中心相距小于 0.6 米计为接触。假设模型，不能用于安全排名。",
              )}
            </small>
          </div>
        )}
        {result && (
          <details>
            <summary>
              {tr(
                "Review pedestrian contacts · Route 1",
                "查看行人接触 · 路线 1",
              )}
            </summary>
            {result.journeys.map((j, i) => (
              <div className="exBar contactRow" key={names[i]}>
                <b>{names[i]}</b>
                {!j.contacts.length && tr("None", "无")}
                {j.contacts.map((c) => (
                  <button
                    key={c.person}
                    onClick={() => {
                      play(false);
                      seek(c.t);
                      mode(false);
                      sceneRef.current?.scrollIntoView({ block: "center" });
                    }}
                  >
                    {c.t.toFixed(1)} s · {c.m.toFixed(1)} m
                  </button>
                ))}
              </div>
            ))}
          </details>
        )}
        <details className="timingEditor">
          <summary>
            {tr("Guidance & timing assumptions", "引导与时间假设")}
          </summary>
          <p>
            {tr(
              "Assumed warning distance (m) and response pause (s). Zero range means no early warning. Change these to test another explanation.",
              "假设预警距离 (米) 和响应停顿 (秒)。零表示无预警。可修改并测试其他假设。",
            )}
          </p>
          {names.map((name, i) => (
            <div key={i}>
              <b>{name}</b>
              <div className="timingFields">
                {[...labels, tr("Pause (s)", "停顿 (秒)")].map((x, j) => {
                  const v = j === 3 ? design.delay[i] : design.lead[i][j];
                  return (
                    <label key={j}>
                      {x}
                      <input
                        aria-label={
                          name + " " + x + " " + (j === 3 ? "s" : "m")
                        }
                        type="number"
                        min={0}
                        max={j === 3 ? 5 : 6}
                        step={0.1}
                        value={Number.isFinite(v) ? v : ""}
                        onChange={(e) => {
                          const v = e.target.valueAsNumber;
                          patch({
                            source: "Edited hypotheses",
                            ...(j === 3
                              ? {
                                  delay: design.delay.map((n, k) =>
                                    i === k ? v : n,
                                  ),
                                }
                              : {
                                  lead: design.lead.map((r, k) =>
                                    k === i
                                      ? r.map((n, l) => (l === j ? v : n))
                                      : r,
                                  ),
                                }),
                          });
                        }}
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
          <label>
            {tr("Recovery (s)", "恢复 (秒)")}
            <input
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={Number.isFinite(design.recovery) ? design.recovery : ""}
              onChange={(e) => patch({ recovery: e.target.valueAsNumber })}
            />
          </label>
          <div className="exBar">
            <button
              onClick={() =>
                patch({
                  lead: aids.map(() => [1.2, 1.2, 1.2]),
                  delay: [0.8, 0.8, 0.8],
                  rates: initialDesign().rates,
                  source: "Equal hypothetical rates",
                })
              }
            >
              {tr("Equal settings", "相同设置")}
            </button>
            <button
              onClick={() => {
                const { delay, lead, rates, recovery, source } =
                  initialDesign();
                patch({ delay, lead, rates, recovery, source });
              }}
            >
              {tr("Device profiles", "设备预设")}
            </button>
          </div>
        </details>
        <details className="rateEditor">
          <summary>
            {tr("Adjust missed cue rates (%)", "调整漏检率 (%)")}
          </summary>
          <p>
            {tr(
              "Assumed miss rates for available cues. Zero warning distance always counts as a missing cue.",
              "仅针对可用的提示。预警距离为零时，始终计为缺失提示。",
            )}
          </p>
          <div className="rateGrid">
            <b>{tr("Aid", "设备")}</b>
            {labels.map((v, i) => (
              <b key={v}>
                {symbol[i]} {v}
              </b>
            ))}
            {names.map((a, i) => (
              <div key={i} style={{ display: "contents" }}>
                <b>{a}</b>
                {labels.map((x, j) => (
                  <input
                    key={j}
                    type="number"
                    min={0}
                    max={100}
                    aria-label={tr(
                      a + " " + x + " miss percentage",
                      a + " " + x + "漏检率",
                    )}
                    value={
                      Number.isNaN(design.rates[i][j]) ? "" : design.rates[i][j]
                    }
                    onChange={(e) =>
                      patch({
                        source:
                          design.source === "Equal hypothetical rates"
                            ? "Edited hypotheses"
                            : design.source,
                        rates: design.rates.map((row, k) =>
                          i === k
                            ? row.map((v, l) =>
                                j === l ? e.target.valueAsNumber : v,
                              )
                            : row,
                        ),
                      })
                    }
                  />
                ))}
              </div>
            ))}
          </div>
          <label>
            {tr("Assumption source", "假设来源")}
            <input
              maxLength={200}
              value={design.source}
              onChange={(e) => patch({ source: e.target.value })}
            />
          </label>
          <button
            onClick={() =>
              patch({
                rates: initialDesign().rates,
                source: "Equal hypothetical rates",
              })
            }
          >
            {tr("Equal rates", "恢复相同漏检率")}
          </button>
        </details>
        {!result && (
          <small>
            {tr(
              "Use whole percentages from 0 to 100. Check all nine rates.",
              "请检查九个漏检率，使用 0 到 100 之间的整数。",
            )}
          </small>
        )}
        <details>
          <summary>{tr("Method and sources", "方法与来源")}</summary>
          <p>
            {tr(
              "All aids share one timed street. The cane uses short-range cues, WeWALK adds an alert and Glide can steer earlier. People move independently in eight direction groups. A missed cue can lead to contact. Counts refer to potential encounters.",
              "同一街道、同一时钟。盲杖近距离探路，WeWALK 增加预警，Glide 可提前转向。行人独立行走，分八组方向。漏检可能导致接触。事件数表示潜在相遇次数。",
            )}
          </p>
          <p>
            {tr(
              "Time = path length ÷ adjusted pace + stops. Weather scales lead beyond 1.2 m. At least 1.35 m after allowing for response time enables a sidestep if clear. Otherwise the traveller may wait. SD describes variation across routes.",
              "时间 = 路程 ÷ 调整后步速 + 停留时间。天气影响超过 1.2 米的预警距离。扣除反应距离后至少剩余 1.35 米且路线畅通时可侧向避让，否则可能等待。标准差反映路线间的变化。",
            )}
          </p>
          {result &&
            result.rows.map((r) => (
              <p key={names[aids.indexOf(r.name)]}>
                {names[aids.indexOf(r.name)]} · {tr("Expected", "期望值")}{" "}
                {fmt(r.expected)} · {tr("Simulated", "模拟值")}{" "}
                {r.byType.map((v, j) => labels[j] + " " + fmt(v)).join(" / ")}
              </p>
            ))}
          <p>
            {tr("Source", "来源")} · {design.source}.{" "}
            <a
              href="https://wewalk.io/en/product/"
              target="_blank"
              rel="noreferrer"
            >
              WeWALK
            </a>{" "}
            {tr("and", "与")}{" "}
            <a href="https://glidance.io/" target="_blank" rel="noreferrer">
              Glidance
            </a>{" "}
            {tr(
              "describe product features. No performance rates come from these sites.",
              "仅供了解产品功能，未用于设定漏检率。",
            )}
          </p>
        </details>
        <details>
          <summary>
            {tr("Trust, stigma and everyday use", "信任、污名与日常体验")}
          </summary>
          <p>
            {tr(
              "Co-design these prompts with blind and low-vision people. Obtain consent before collecting responses elsewhere.",
              "请与盲人和低视力人士共同设计问题。在其他地方收集回答前须征得同意。",
            )}
          </p>
          <ul>
            <li>
              {tr(
                "When would you rely on a cue or double-check it?",
                "什么时候你会相信提示，什么时候会再确认？",
              )}
            </li>
            <li>
              {tr(
                "How, if at all, might other people’s reactions affect your choice?",
                "他人的反应是否影响你的选择？如果有，如何影响？",
              )}
            </li>
            <li>
              {tr(
                "What feels familiar or out of place in your daily routine?",
                "哪些体验符合或不符合你的日常习惯？",
              )}
            </li>
          </ul>
          <small>
            {tr(
              "These questions require human input. No participant records are collected here.",
              "这些问题需要真人回答。此处不收集参与者数据。",
            )}
          </small>
        </details>
        <div
          className="exBar"
          role="group"
          aria-label={tr("Your decision", "你的决定")}
        >
          {["Revise", "Plan a study", "Hold"].map((c) => (
            <button
              key={c}
              aria-pressed={decision === c}
              onClick={() => decide(c)}
            >
              {decisionLabel(c)}
            </button>
          ))}
        </div>
        <label>
          {tr("Researcher feedback", "研究者反馈")}
          <textarea
            rows={2}
            placeholder={tr(
              "What should the crew challenge? Omit personal details.",
              "哪些假设需要质疑？请省略个人信息。",
            )}
            maxLength={600}
            value={feedback}
            onChange={(e) => note(e.target.value)}
          />
        </label>
        {tooLong && review && (
          <span role="alert">
            {tr(
              "Shorten the question or feedback for crew review. Local export is still available.",
              "请缩短问题或反馈后再送审。仍可本地导出。",
            )}
          </span>
        )}
        {!!runs.length && (
          <details>
            <summary>
              {tr("Saved runs", "已保存实验")} · {runs.length}
            </summary>
            <small>
              {tr(
                archive
                  ? "Saved runs are in My tasks."
                  : "Only in this tab until reload. Export to keep a copy.",
                archive
                  ? "保存的模拟可在“我的任务”中查看。"
                  : "刷新后记录会消失。请导出保存。",
              )}
            </small>
            {runs.map((t, i) => (
              <div key={i} className="exSaved">
                <span>
                  {new Date(t.at).toLocaleString()} ·{" "}
                  {decisionLabel(t.decision)} · {tr("Seed", "种子")}{" "}
                  {t.design.seed} · {t.design.n} {tr("routes", "条路线")}
                  <br />
                  {savedRows[i]
                    .map(
                      (r) =>
                        names[aids.indexOf(r.name)] +
                        " " +
                        r.time.mean.toFixed(1) +
                        " s",
                    )
                    .join(" · ")}
                </span>
                <button
                  onClick={() => {
                    patch(t.design);
                    note(t.feedback);
                    decide(t.decision);
                  }}
                >
                  {tr("Restore", "恢复")}
                </button>
              </div>
            ))}
            <button onClick={download}>{tr("Export JSON", "导出 JSON")}</button>
          </details>
        )}
      </div>
      <div className="exFooter">
        <button
          disabled={!result || busy}
          onClick={() => {
            const r = keep();
            archive?.({ ...r, kind: "mobility" });
          }}
        >
          {tr("Save run", "保存实验")}
        </button>
        <small role="status">
          {runs.length
            ? runs.length + tr(" saved", " 已保存")
            : tr("Local only", "仅本地")}
        </small>
        {review && (
          <button
            className="exReview"
            disabled={!result || busy || !!tooLong}
            onClick={() => {
              const t = keep();
              close();
              review(routeBrief(t));
            }}
          >
            {tr("Ask crew", "请团队评审")}
          </button>
        )}
      </div>
    </>
  );
}
