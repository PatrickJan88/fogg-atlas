"use client";
import { useEffect, useRef, useState } from "react";
import {
  poseAt,
  atMetre,
  type Journey,
  type Weather,
  type Encounter,
} from "../lib/routes";
import { actionName } from "./RouteComparison";
import type { streetScene } from "../lib/streetScene";
type Scene = ReturnType<typeof streetScene>;
export default function StreetView({
  events,
  journeys,
  seconds,
  weather,
  names,
  labels,
  zh,
  step,
  pause,
  back,
}: {
  events: Encounter[];
  journeys: Journey[];
  seconds: number;
  weather: Weather;
  names: string[];
  labels: string[];
  zh: boolean;
  step: (value: number) => void;
  pause: () => void;
  back: () => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    view = useRef<Scene | null>(null);
  const [aid, select] = useState(0),
    [filter, setFilter] = useState("clear");
  const [status, setStatus] = useState("loading"),
    [xr, enableXR] = useState(false),
    [error, warn] = useState(false);
  const journey = journeys[aid];
  const { m: distance, x, action } = poseAt(journey, seconds);
  const [yaw, turn] = useState(0),
    [tilt, pitch] = useState(0);
  const drag = useRef<{
    x: number;
    y: number;
    yaw: number;
    tilt: number;
  } | null>(null);
  const tr = (en: string, cn: string) => (zh ? cn : en);
  useEffect(() => {
    let active = true;
    setStatus("loading");
    function failed() {
      if (active) {
        pause();
        setStatus("failed");
      }
    }
    import("../lib/streetScene")
      .then(({ streetScene }) => {
        if (!active || !host.current) return;
        view.current = streetScene(host.current, events, failed, weather);
        setStatus("ready");
        navigator.xr
          ?.isSessionSupported("immersive-vr")
          .then((ok) => {
            if (active) enableXR(ok);
          })
          .catch(() => {});
      })
      .catch(failed);
    return () => {
      active = false;
      view.current?.destroy();
      view.current = null;
    };
  }, [events, weather]);
  useEffect(() => {
    view.current?.update({
      aid,
      distance,
      x,
      seconds,
      heading: yaw,
      pitch: tilt,
    });
  }, [aid, distance, x, seconds, yaw, tilt, status, events]);
  const recent = events.filter((e) => e.m <= distance).at(-1);
  const next = journey.points.find(
    (p, k) =>
      p.t > seconds + 0.001 &&
      p.action !== "walk" &&
      journey.points[k - 1]?.action !== p.action,
  );
  const caption =
    recent && recent.kind !== 2
      ? labels[recent.kind] +
        " · " +
        recent.m +
        " m · " +
        (recent.missed[aid]
          ? tr("Cue missed", "漏检")
          : tr("Cue detected", "已检测"))
      : tr("Pedestrian contacts", "行人接触") +
        " · " +
        journey.contacts.filter((c) => c.t <= seconds).length;
  if (status === "failed")
    return (
      <div role="alert">
        {tr(
          "3D unavailable. Check WebGL or use the same route in 2D.",
          "当前无法加载三维场景。请检查 WebGL 或使用二维视图。",
        )}{" "}
        <button onClick={back}>{tr("Return to 2D", "返回 2D")}</button>
      </div>
    );
  return (
    <>
      <div className="exBar viewControls">
        <select
          aria-label={tr("Device", "设备")}
          value={aid}
          onChange={(e) => select(Number(e.target.value))}
        >
          {names.map((n, i) => (
            <option value={i} key={i}>
              {n}
            </option>
          ))}
        </select>
        <select
          aria-label={tr("Display filter", "显示效果")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="clear">{tr("Clear", "清晰")}</option>
          <option value="soft">{tr("Soft focus", "柔焦")}</option>
          <option value="narrow">{tr("Narrow view", "窄视野")}</option>
        </select>
        <button
          onClick={() => {
            turn(0);
            pitch(0);
          }}
        >
          {tr("Recenter", "回正")}
        </button>
        {xr && status === "ready" && (
          <button
            onClick={() => {
              pause();
              warn(false);
              view.current?.enterVR().catch(() => warn(true));
            }}
          >
            {tr("Enter VR", "进入 VR")}
          </button>
        )}
      </div>
      {error && (
        <small role="alert">
          {tr(
            "VR unavailable. You can continue in 3D.",
            "无法进入 VR，可继续使用 3D。",
          )}
        </small>
      )}
      <div
        className={"streetWindow " + filter}
        tabIndex={0}
        role="group"
        aria-label={tr(
          "Street preview. Drag to look. Left and right turn. Up and down step one metre.",
          "街景预览。拖动查看，左右转向，上下前进或后退一米。",
        )}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, yaw, tilt };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          turn(d.yaw + (d.x - e.clientX) / 170);
          pitch(Math.min(0.96, Math.max(-1, d.tilt + (d.y - e.clientY) / 220)));
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onKeyDown={(e) => {
          if (
            !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
          )
            return;
          e.preventDefault();
          if (e.key === "ArrowLeft" || e.key === "ArrowRight")
            turn((a) => a + (e.key === "ArrowLeft" ? 0.13 : -0.13));
          else
            step(
              atMetre(
                journey,
                Math.max(
                  0,
                  Math.min(100, distance + (e.key === "ArrowUp" ? 1 : -1)),
                ),
              ),
            );
        }}
      >
        <div ref={host} className="streetCanvas" aria-hidden="true" />
        {status === "loading" && (
          <b role="status">{tr("Loading street…", "正在加载街景…")}</b>
        )}
        <span className="streetHUD">
          {names[aid]} · {Math.floor(distance)} m · {actionName(action, zh)} ·{" "}
          {journey.seconds.toFixed(1)} s
        </span>
      </div>
      <div className="studyLine">
        <span aria-live="polite">{caption}</span>
        <button disabled={!next} onClick={() => next && step(next.t)}>
          {tr("Next event", "下一事件")} →
        </button>
      </div>
      <small>
        {tr(
          "Drag to look. Use arrow keys to turn and step. Illustrative cues and filters cannot reproduce lived experience or device performance.",
          "拖动查看，方向键转向和移动。示意提示和显示效果无法还原亲身体验或设备性能。",
        )}
      </small>
    </>
  );
}
