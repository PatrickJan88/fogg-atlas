import { useLanguage } from "./Language";
import Portrait from "./Portrait";
import { ApiMeter, Plans } from "./Usage";
import React, { useEffect, useState } from "react";
import {
  ArrowClockwise,
  ArrowSquareOut,
  LockSimple,
  CaretRight,
} from "@phosphor-icons/react";
import { cloud, providers, useConnection, type Provider } from "./Cloud";
import type { Signins } from "./Travel";

function Member({
  name,
  avatar,
  role,
  task,
  state,
  active,
  children,
  usage,
}: {
  name: string;
  avatar: number;
  role: string;
  task: string;
  state: string;
  active?: boolean;
  children: React.ReactNode;
  usage?: React.ReactNode;
}) {
  const { ui } = useLanguage();

  return (
    <li className="member">
      <Portrait avatar={avatar} />
      <div className="memberName">
        <strong>{name}</strong>
        <small className={active ? "available" : ""}>{ui(state)}</small>
      </div>
      <div className="memberRole">
        <b>{ui(role)}</b>
        <small>{ui(task)}</small>
        {usage}
      </div>
      <div className="memberAction">{children}</div>
    </li>
  );
}

function CloudMember({
  provider,
  open,
  refresh,
}: {
  provider: Provider;
  open: () => void;
  refresh: string;
}) {
  const { ui } = useLanguage();

  const { ready, error, usage } = useConnection(provider, refresh);
  const { name, model, role, avatar, task } = cloud[provider];
  return (
    <Member
      name={model}
      avatar={avatar}
      role={role}
      state={
        error
          ? "Unavailable"
          : ready === undefined
            ? "Checking…"
            : ready
              ? "Connected"
              : "Not connected"
      }
      active={ready}
      task={task}
      usage={
        ready && <ApiMeter usage={usage} free={provider === "openrouter"} />
      }
    >
      <button
        className="pill"
        aria-label={(ready ? ui("Manage ") : ui("Connect ")) + name}
        title={(ready ? ui("Manage ") : ui("Connect ")) + name}
        onClick={open}
      >
        {ready ? ui("Manage") : ui("Connect")}
      </button>
    </Member>
  );
}

const individual = providers;

export function IndividualLink({
  open,
  settings = false,
}: {
  open: () => void;
  settings?: boolean;
}) {
  const { ui } = useLanguage();

  return (
    <button className="individualLink" onClick={open}>
      <span className="miniCrew" aria-hidden="true">
        {individual.map((p) => (
          <Portrait key={p} avatar={cloud[p].avatar} />
        ))}
      </span>
      <span>
        {ui("Other agents")}
        <small>
          {settings
            ? ui("Ask before any charge")
            : individual.map((p) => cloud[p].name).join(" · ")}
        </small>
      </span>
      <CaretRight />
    </button>
  );
}

export function IndividualAPIs({ open }: { open: (name: string) => void }) {
  const { ui } = useLanguage();

  return (
    <>
      <button className="pill" onClick={() => open("Add agent")}>
        {ui("Add agent")}
      </button>
      <ul className="individualRows">
        {individual.map((p) => (
          <CloudMember
            key={p}
            provider={p}
            refresh="individual"
            open={() => open(cloud[p].name + " API")}
          />
        ))}
      </ul>
      <button className="textbtn" onClick={() => open("API costs")}>
        {ui("Review costs")} <CaretRight />
      </button>
    </>
  );
}

export default function Crew({
  api,
  reviewer,
  setReviewer,
  open,
  modal,
  children,
}: {
  api: (body: Record<string, unknown>) => Promise<Signins>;
  reviewer: boolean;
  setReviewer: (on: boolean) => void;
  open: (name: string, email?: string) => void;
  modal: string;
  children: React.ReactNode;
}) {
  const { ui } = useLanguage();

  const [roles, show] = useState(false),
    [status, set] = useState<Signins>(),
    [failed, fail] = useState(false),
    [count, refresh] = useState(0);
  useEffect(() => {
    if (modal || roles) return;
    let live = true;
    fail(false);
    api({ action: "accounts" })
      .then((s) => {
        if (live) set(s);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [api, count, modal, roles]);
  const unknown = failed ? "Check failed" : "Checking…";
  const pmReady = status?.matched && (status.remaining ?? 0) > 0;
  return (
    <section className="wrap sub roster">
      <div className="rosterTop">
        <h1>{ui("Research crew")}</h1>
        <button
          className="textbtn methodLink"
          onClick={() => open("How the crew works")}
        >
          {ui("How it works")} <ArrowSquareOut size={15} />
        </button>
        <div className="tabs" aria-label={ui("Crew view")}>
          {["Agents", "Specialists"].map((label, i) => (
            <button
              key={label}
              aria-pressed={roles === !!i}
              className={roles === !!i ? "active" : ""}
              onClick={() => show(!!i)}
            >
              {ui(label)}
            </button>
          ))}
        </div>
      </div>
      {roles ? (
        <>
          <p>{ui("Choose a role for your next task.")}</p>
          {children}
        </>
      ) : (
        <>
          <div className="rosterIntro">
            <p>{ui("Connections")}</p>
            <button
              className="textbtn"
              aria-label={ui("Refresh crew")}
              onClick={() => {
                set(undefined);
                refresh(count + 1);
              }}
            >
              <ArrowClockwise className={!status && !failed ? "spin" : ""} />
              <span>{ui("Refresh")}</span>
            </button>
          </div>
          <ul className="frame crewRows">
            <Member
              avatar={0}
              name="Codex"
              usage={
                status?.codex && (
                  <>
                    <Plans windows={status.codexPlan?.windows} />
                    {status.codexPlan?.credits && (
                      <small>
                        {ui("Paused · credit spending may be enabled")}
                      </small>
                    )}
                  </>
                )
              }
              role="Director"
              task="Checks evidence and summarizes findings."
              state={
                status ? (status.codex ? "Connected" : "Signed out") : unknown
              }
              active={!!status?.codex}
            >
              {status?.codex ? (
                <span className="fixedRole">
                  <LockSimple />
                  {ui("Lead")}
                </span>
              ) : (
                <button
                  className="pill"
                  onClick={() => open("Accounts & usage")}
                >
                  {ui("Accounts")}
                </button>
              )}
            </Member>
            <Member
              avatar={6}
              name="Gemini"
              usage={
                status?.matched && (
                  <Plans
                    windows={status.geminiPlan ? [status.geminiPlan] : []}
                  />
                )
              }
              role="Project manager · Antigravity"
              task="Plans tasks and assigns specialists."
              state={
                !status
                  ? unknown
                  : !status.agy
                    ? "Signed out"
                    : !status.matched
                      ? "Check account"
                      : !reviewer
                        ? "Off"
                        : !pmReady
                          ? "Check usage"
                          : "Enabled"
              }
              active={reviewer && pmReady}
            >
              {status?.matched ? (
                <button className="pill" onClick={() => setReviewer(!reviewer)}>
                  {reviewer ? ui("Turn off") : ui("Enable")}
                </button>
              ) : (
                <button
                  className="pill"
                  onClick={() => open("Accounts & usage")}
                >
                  {ui("Accounts")}
                </button>
              )}
            </Member>
            <li>
              <IndividualLink
                open={() =>
                  open("Other agents", status?.matched ? status.agy : undefined)
                }
              />
            </li>
          </ul>
        </>
      )}
    </section>
  );
}
