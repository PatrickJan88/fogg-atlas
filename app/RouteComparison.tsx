import { memo } from "react";
import {
  type Action,
  type Encounter,
  type Journey,
  type Weather,
  pedestrian,
  poseAt,
} from "../lib/routes";

const actions: Record<Action, [string, string]> = {
  contact: ["Contact", "发生接触"],
  walk: ["Walking", "行进"],
  detour: ["Going around", "绕行"],
  steer: ["Sidestepping", "侧向避让"],
  respond: ["Checking cue", "确认提示"],
  recover: ["Late response", "延迟反应"],
  yield: ["Waiting for gap", "等待通行"],
  arrive: ["Arrived", "已到达"],
};
export function actionName(action: Action, zh: boolean) {
  return actions[action][zh ? 1 : 0];
}
const accents = ["#fff4cb", "#74e0ff", "#c7ff69"];
const xAt = (x: number) => 110 + x * 24;
const yAt = (m: number) => -m * 14;
const Path = memo(function Path({
  journey,
  color,
}: {
  journey: Journey;
  color: string;
}) {
  const line = journey.points.map((p) => xAt(p.x) + "," + yAt(p.m)).join(" ");
  return (
    <polyline
      points={line}
      fill="none"
      stroke={color}
      strokeWidth="2"
      opacity=".8"
      strokeDasharray="4 3"
    />
  );
});
export default function RouteComparison({
  names,
  events,
  journeys,
  seconds,
  weather,
  zh,
}: {
  names: string[];
  events: Encounter[];
  journeys: Journey[];
  seconds: number;
  weather: Weather;
  zh: boolean;
}) {
  return (
    <div className="streetCompare">
      {journeys.map((journey, i) => {
        const pos = poseAt(journey, seconds),
          color = accents[i];
        const bottom = Math.min(100, Math.max(3, pos.m + 3)),
          offset = 262 + 14 * (bottom - 3);
        const contacts = journey.contacts.filter((c) => c.t <= seconds).length;
        const progress = Math.min(seconds, journey.seconds);
        return (
          <section className="routeCard" key={i}>
            <div>
              <b>{names[i]}</b>
              <span>
                {pos.action === "respond" && i === 1
                  ? zh
                    ? "振动提示"
                    : "Vibration alert"
                  : pos.action === "detour" && i === 2
                    ? zh
                      ? "引导绕行"
                      : "Guided turn"
                    : actionName(pos.action, zh)}
              </span>
            </div>
            <svg
              viewBox="0 0 220 304"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <rect width="220" height="304" fill="#192d3e" />
              <rect
                x="43"
                width="134"
                height="304"
                fill={weather === "Snow" ? "#536977" : "#304554"}
              />
              <path d="M43 0v304M177 0v304" stroke="#79909e" strokeWidth="3" />
              <g transform={`translate(0 ${offset})`}>
                {Array.from({ length: 24 }, (_, j) => j * 5)
                  .filter((m) => m >= bottom - 6 && m <= bottom + 22)
                  .map((m) => (
                    <g key={m} transform={`translate(0 ${yAt(m)})`}>
                      <path d="M45 0H175" stroke="#708995" opacity=".36" />
                      <path
                        d="M24 0v26"
                        stroke="#adc2ce"
                        strokeWidth="2"
                        opacity=".45"
                      />
                      <circle cx="197" cy="31" r="13" fill="#264950" />
                      <circle cx="196" cy="28" r="11" fill="#437963" />
                      <circle cx="192" cy="25" r="6" fill="#619777" />
                      {m <= 100 && (
                        <text x="186" y="4" fill="#dae9ee" fontSize="11">
                          {m === 0 ? "A" : m === 100 ? "B" : m + " m"}
                        </text>
                      )}
                    </g>
                  ))}
                <Path journey={journey} color={color} />
                {events.map((e) => {
                  const p =
                    e.kind === 2 ? pedestrian(e, seconds, events) : null;
                  if (e.kind === 2 && !p) return null;
                  const m = p?.m ?? e.m,
                    x = p?.x ?? 0;
                  if (m < bottom - 6 || m > bottom + 22) return null;
                  const y = yAt(m);
                  return (
                    <g key={e.m} transform={`translate(110 ${y})`}>
                      {e.kind === 0 ? (
                        <g>
                          <rect
                            x="-19"
                            y="-4"
                            width="38"
                            height="8"
                            fill="#d98753"
                          />
                          <path
                            d="M-15 3l5 -6M-5 3l5 -6M5 3l5 -6M15 3l5 -6"
                            stroke="#fff3ba"
                            strokeWidth="3"
                          />
                        </g>
                      ) : e.kind === 1 ? (
                        <g>
                          <path d="M-9 0H36" stroke="#ff9f91" strokeWidth="4" />
                          <path
                            d="M4 -9l9 16H-5Z"
                            fill="#ffb5a6"
                            stroke="#512532"
                          />
                        </g>
                      ) : (
                        <g
                          transform={`translate(${x * 24} 0) rotate(${(Math.atan2(-e.vm, e.vx) * 180) / Math.PI})`}
                        >
                          <rect
                            x="-4"
                            y="-9"
                            width="8"
                            height="18"
                            rx="4"
                            fill="#fb9654"
                          />
                          <circle r="5" fill="#ffe2bb" stroke="#532f24" />
                          <path d="M8 -3l4 3 -4 3" fill="none" stroke="white" />
                        </g>
                      )}
                    </g>
                  );
                })}
                <g transform={`translate(${xAt(pos.x)} ${yAt(pos.m)})`}>
                  <circle
                    r="14"
                    fill={pos.action === "contact" ? "#ff6748" : color}
                    opacity=".2"
                  />
                  <circle r="7" fill={color} stroke="#102130" strokeWidth="2" />
                  <path
                    d="M-5 -11L0 -16L5 -11"
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                  />
                </g>
              </g>
              {weather === "Fog" && (
                <path d="M0 0H220V150H0Z" fill="#d7efff" opacity=".18" />
              )}
              {(weather === "Rain" || weather === "Snow") &&
                Array.from({ length: 36 }, (_, k) => (
                  <path
                    key={k}
                    d={`M${(k * 61) % 220} ${((k * 77 + seconds * (weather === "Snow" ? 21 : 135)) % 310) - 5}${weather === "Snow" ? "v1" : "l-2 7"}`}
                    stroke="#fff"
                    opacity=".55"
                    strokeLinecap="round"
                    strokeWidth={weather === "Snow" ? 2 : 1}
                  />
                ))}
            </svg>
            <div className="routeReadout">
              <span>{pos.m.toFixed(1)} m</span>
              <strong>
                {progress.toFixed(1)} / {journey.seconds.toFixed(1)} s
              </strong>
            </div>
            <small>
              {contacts}{" "}
              {zh ? "次接触" : contacts === 1 ? "contact" : "contacts"} ·{" "}
              {zh ? "全程" : "Trip"} · {journey.length.toFixed(1)} m ·{" "}
              {journey.stopped.toFixed(1)} s {zh ? "停留" : "stopped"}
            </small>
          </section>
        );
      })}
    </div>
  );
}
