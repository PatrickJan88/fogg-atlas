import { useLanguage } from "./Language";
import { useState, useEffect } from "react";
import { Plans } from "./Usage";
import {
  ArrowRight,
  Check,
  ArrowSquareOut,
  ArrowClockwise,
  Books,
  Globe,
} from "@phosphor-icons/react";
import { type State, type Paper, type LocalModel } from "../lib/model";
import regions from "../lib/map.json";

export function MapRoom({
  region,
  choose,
}: {
  region: string;
  choose: (name: string) => void;
}) {
  const { ui } = useLanguage();

  const [selected, set] = useState(region);
  return (
    <div className="mapRoom">
      <p>{ui("Choose a research region.")}</p>
      <div className="globe">
        <svg
          viewBox="0 0 360 165"
          aria-label={ui("World mosaic showing five regions")}
          shapeRendering="crispEdges"
        >
          {regions.map((r) => (
            <g
              key={r.name}
              className={
                !selected || selected === r.name
                  ? "landArea chosen"
                  : "landArea"
              }
              onClick={() => set(r.name)}
            >
              <title>{ui(r.name)}</title>
              {r.paths.map((d, k) => (
                <path key={k} d={d} fill={r.color} />
              ))}
              {r.paths.slice(1).map((d, k) => (
                <path
                  key={k}
                  d={d}
                  fill={k === 0 ? "#142738" : "white"}
                  opacity={[0.44, 0.38, 0.16][k]}
                />
              ))}
            </g>
          ))}
        </svg>
        <span className="carto">Natural Earth</span>
      </div>
      <div className="continents">
        <button aria-pressed={!selected} onClick={() => set("")}>
          <Globe />
          {ui("Worldwide")}
        </button>
        {regions.map((r) => (
          <button
            key={r.name}
            aria-pressed={selected === r.name}
            onClick={() => set(r.name)}
          >
            <i style={{ background: r.color }} />
            {ui(r.name)}
          </button>
        ))}
      </div>
      <div className="row spread">
        <b>{ui(selected || "Worldwide")}</b>
        <button className="primary" onClick={() => choose(selected)}>
          {ui("Use this region")} <ArrowRight />
        </button>
      </div>
    </div>
  );
}

export type Signins = {
  local: LocalModel[];
  matched: boolean;
  codex: string;
  agy: string;
  remaining: number | null;
  codexPlan?: {
    windows: import("./Usage").WindowMeter[];
    credits: boolean;
  } | null;
  geminiPlan?: import("./Usage").WindowMeter | null;
  connecting: string[];
};
export function Connections({
  other,
  audit,
  setAudit,
  api,
  data,
}: {
  other: React.ReactNode;
  api: (arg: Record<string, unknown>) => Promise<any>;
  data: State;
  audit?: LocalModel;
  setAudit: (m: LocalModel | undefined) => void;
}) {
  const { ui } = useLanguage();

  const [status, set] = useState<Signins>(),
    [busy, wait] = useState(false),
    [error, alert] = useState("");
  async function check(provider?: string) {
    wait(true);
    alert("");
    try {
      if (provider) await api({ action: "connect", provider });
      const next = await api({ action: "accounts" });
      set(next);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void check();
  }, []);
  useEffect(() => {
    if (status?.connecting.length && !busy) {
      const t = setTimeout(() => check(), 4000);
      return () => clearTimeout(t);
    }
  }, [status, busy]);
  const models = status?.local ?? [];
  const unavailable = !!status && !!audit && !models.includes(audit);
  const showLocal = models.length > 0 || unavailable;
  return (
    <div className="preferences accountPrefs">
      <div className="row spread">
        <h3 className="prefHeading">{ui("Your plans")}</h3>
        <button className="textbtn" disabled={busy} onClick={() => check()}>
          <ArrowClockwise className={busy ? "spin" : ""} />
          {busy ? ui("Checking") : ui("Refresh")}
        </button>
      </div>
      {(["codex", "agy"] as const).map((provider) => {
        const user = status?.[provider],
          progress = status?.connecting.includes(provider);
        return (
          <div key={provider} className="provider">
            <div className="row spread">
              <b>
                {provider === "codex"
                  ? ui("Codex · Director")
                  : ui("Gemini · Antigravity CLI")}
              </b>
              {user ? (
                <span
                  className={
                    provider === "agy" && !status?.matched
                      ? "mismatch"
                      : "linked"
                  }
                >
                  {(provider !== "agy" || status?.matched) && (
                    <Check weight="bold" />
                  )}
                  {provider === "agy" && !status?.matched
                    ? ui("Account mismatch")
                    : ui("Connected")}
                </span>
              ) : !data[provider] ? (
                <span>{ui("Local app missing")}</span>
              ) : (
                <button
                  className="dark"
                  aria-description={provider === "agy" ? "Google" : "ChatGPT"}
                  disabled={!status || busy || progress}
                  onClick={() => check(provider)}
                >
                  {progress ? ui("Authorizing…") : ui("Connect")}
                  <ArrowSquareOut size={15} />
                </button>
              )}
            </div>
            <small>
              {user ||
                (progress
                  ? "Finish in your browser."
                  : status
                    ? "Connect to sign in."
                    : "Checking account…")}
            </small>
            {provider === "codex" && user && (
              <Plans windows={status?.codexPlan?.windows} />
            )}
            {provider === "agy" && user && status?.matched && (
              <Plans windows={status.geminiPlan ? [status.geminiPlan] : []} />
            )}
            {provider === "agy" && user && status?.matched && (
              <small>
                {!status.geminiPlan &&
                  status.remaining != null &&
                  status.remaining + ui("% left") + " · "}
                {ui("Extra credits off")}
              </small>
            )}
          </div>
        );
      })}
      {error && <p role="alert">{error}</p>}
      {status?.agy && !status.matched && (
        <p role="alert">{ui("Switch Google accounts to use Gemini.")}</p>
      )}
      {status?.matched && status.remaining === 0 && (
        <p>{ui("Gemini is out of quota. You can continue with Codex.")}</p>
      )}
      {other}
      <details className="extraAccounts">
        <summary>
          {showLocal ? (
            <>
              {ui("More options")}
              <small>{ui("Local review · Switch Google account")}</small>
            </>
          ) : (
            ui("Switch Google account")
          )}
        </summary>
        {showLocal && (
          <>
            <h3 className="prefHeading">{ui("Local reviewer")}</h3>
            {models.length > 0 ? (
              <>
                <p>
                  {ui(
                    "Ollama checks excerpts locally. Codex and Gemini still receive their usual inputs.",
                  )}
                </p>
                <select
                  aria-label={ui("Local reviewer")}
                  value={audit || ""}
                  onChange={(e) =>
                    setAudit(
                      (e.target.value || undefined) as LocalModel | undefined,
                    )
                  }
                >
                  <option value="">{ui("Off")}</option>
                  {models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                  {unavailable && (
                    <option disabled value={audit}>
                      {audit} {ui("· unavailable")}
                    </option>
                  )}
                </select>
              </>
            ) : (
              <>
                <p>
                  {audit}{" "}
                  {ui(
                    "is unavailable. Restart Ollama and refresh, or turn off local review.",
                  )}
                </p>
                <button
                  type="button"
                  className="textbtn"
                  onClick={() => setAudit(undefined)}
                >
                  {ui("Turn off local review")}
                </button>
              </>
            )}
            <h3 className="prefHeading">{ui("Switch Google account")}</h3>
          </>
        )}
        <p>
          {ui("Run")} <code>agy logout</code>{" "}
          {ui(
            "in Terminal. This signs you out of all Antigravity apps. Refresh here, then reconnect Gemini with your chosen account.",
          )}
        </p>
      </details>
    </div>
  );
}
export function Discovery({
  gem,
  inspect,
  save,
}: {
  gem: { paper: Paper; why: string };
  inspect: (p: Paper) => void;
  save: (p: Paper) => void;
}) {
  const { ui } = useLanguage();
  return (
    <div className="reveal">
      <div className="loot">
        <img alt="" src="/gem.png" />
      </div>
      <h3>{gem.paper.title}</h3>
      <small>
        {[gem.paper.authors, gem.paper.year, gem.paper.venue]
          .filter(Boolean)
          .join(" · ")}
      </small>
      <p>{gem.why}</p>
      <div className="row flex">
        <button className="primary" onClick={() => save(gem.paper)}>
          <Books />
          {ui("Save paper")}
        </button>
        <button className="pill" onClick={() => inspect(gem.paper)}>
          {ui("View paper")}
        </button>
      </div>
    </div>
  );
}
