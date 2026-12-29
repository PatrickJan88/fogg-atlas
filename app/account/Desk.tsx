"use client";
import { useLanguage, LanguagePicker } from "../Language";

import { useState, useEffect, useCallback } from "react";
import { SessionWatch, accountRequest, changeSession } from "../UserSession";
import { fields, examples, fieldFor, type Field } from "../../lib/fields";
import { simulationRequest } from "../../lib/experiment";
import { ExperimentLab } from "../ExperimentLab";
import ReviewPractice from "./ReviewPractice";
import EmptyState from "../EmptyState";
import type { Paper, State } from "../../lib/model";
import "../identity.css";
const tabs = ["My tasks", "Library", "Practice", "Account"] as const;
export default function Desk({
  user,
}: {
  user: { id: string; email: string; name: string };
}) {
  const { ui } = useLanguage();

  const [field, chooseField] = useState<Field>(fields[0]);
  const [tab, open] = useState<(typeof tabs)[number]>("My tasks");
  const [data, set] = useState<State>(),
    [message, notify] = useState(""),
    [busy, wait] = useState(false);
  const [name, update] = useState(user.name),
    [query, type] = useState(""),
    [papers, list] = useState<Paper[]>(),
    [draft, write] = useState("");
  const call = useCallback(
    async (body: object) => {
      const response = await fetch("/api", {
        method: "POST",
        cache: "no-store",
        headers: {
          "X-Fogg": "atlas",
          "X-Fogg-Workspace": user.id,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      if (response.status === 401) {
        changeSession("/login");
        throw Error("Session ended.");
      }
      const result = await response.json();
      if (!response.ok)
        throw Error(result.error || "Couldn’t load your workspace.");
      if (result.voyages) set(result);
      return result;
    },
    [user.id],
  );
  async function run(fn: () => Promise<unknown>) {
    if (busy) return;
    wait(true);
    notify("");
    try {
      await fn();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Try again.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    const saved = localStorage.getItem("atlas-field-" + user.id) as Field;
    chooseField(fieldFor(saved));
    void call({ action: "state" }).catch(() =>
      notify("Unable to load your data. Refresh to try again."),
    );
    const check = () => {
      if (!document.hidden)
        void call({ action: "state" }).catch(() => set(undefined));
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [call, user.id]);
  const signout = () =>
    run(async () => {
      await accountRequest("sign-out", {});
      changeSession("/login");
    });
  const mine = data?.library ?? [];
  return (
    <main className="desk">
      <SessionWatch />
      <div id="lab-page" />
      <div className="deskInner">
        <div className="deskBar">
          <strong className="deskBrand">
            <img src="/logo.png" alt="" />
            Fogg Atlas
          </strong>
          <ExperimentLab
            key={user.id}
            field={field}
            question={draft}
            busy={busy}
            resetKey={user.id}
          />
          <button className="deskBtn" onClick={signout} disabled={busy}>
            {ui("Sign out")}
          </button>
        </div>
        <div className="deskArt">
          <img src="/balloon60.png" alt="" />
        </div>
        <div className="deskTabs">
          {tabs.map((t) => (
            <button
              key={t}
              aria-pressed={t === tab}
              onClick={() => {
                open(t);
                notify("");
              }}
            >
              {ui(t)}
            </button>
          ))}
        </div>
        {message && (
          <p role="status" className="deskNotice">
            {ui(message)}
          </p>
        )}
        {tab === "Practice" ? (
          <ReviewPractice />
        ) : tab === "Account" ? (
          <div className="deskProfile">
            <LanguagePicker />
            <h1>{ui("Your account")}</h1>
            <label>
              {ui("Research field")}
              <select
                value={field}
                onChange={(e) => {
                  chooseField(e.target.value as Field);
                  localStorage.setItem(
                    "atlas-field-" + user.id,
                    e.target.value,
                  );
                }}
              >
                {fields.map((f) => (
                  <option key={f} value={f}>
                    {ui(f)}
                  </option>
                ))}
              </select>
            </label>
            <p>{user.email}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  await accountRequest("update-user", { name: name.trim() });
                  notify("Display name saved.");
                });
              }}
            >
              <label>
                {ui("Display name")}
                <input
                  value={name}
                  onChange={(e) => update(e.target.value)}
                  required
                  maxLength={70}
                />
              </label>
              <button className="loginSubmit" disabled={busy || !name.trim()}>
                {ui("Save changes")}
              </button>
            </form>
            <details>
              <summary>{ui("Change password")}</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget,
                    fields = new FormData(form);
                  void run(async () => {
                    await accountRequest("change-password", {
                      currentPassword: fields.get("current"),
                      newPassword: fields.get("password"),
                      revokeOtherSessions: true,
                    });
                    form.reset();
                    notify("Password updated. Other sessions were signed out.");
                  });
                }}
              >
                <label>
                  {ui("Current password")}
                  <input
                    type="password"
                    autoComplete="current-password"
                    name="current"
                    required
                  />
                </label>
                <label>
                  {ui("New password")}
                  <input
                    type="password"
                    autoComplete="new-password"
                    name="password"
                    required
                    minLength={12}
                    maxLength={128}
                    placeholder={ui("At least 12 characters")}
                  />
                </label>
                <button className="deskBtn" disabled={busy}>
                  {ui("Update password")}
                </button>
              </form>
            </details>
            <small>{ui("Local accounts, Zotero and AI stay separate.")}</small>
          </div>
        ) : !data ? (
          <p>
            {message ? (
              <button className="deskBtn" onClick={() => location.reload()}>
                {ui("Reload workspace")}
              </button>
            ) : (
              ui("Loading…")
            )}
          </p>
        ) : tab === "My tasks" ? (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (simulationRequest(draft)) {
                  window.dispatchEvent(new Event("atlas-lab"));
                  return;
                }
                void run(async () => {
                  await call({
                    action: "draft",
                    field,
                    question: draft,
                    scene: 60,
                  });
                  write("");
                });
              }}
            >
              <label>
                {ui("Research question")}
                <textarea
                  required
                  maxLength={4000}
                  value={draft}
                  onChange={(e) => write(e.target.value)}
                  placeholder={ui(examples[field])}
                  rows={2}
                />
              </label>
              <div className="deskBar">
                <small>{ui("Drafts only · AI off")}</small>
                <button
                  className="loginSubmit"
                  disabled={busy || !draft.trim()}
                >
                  {ui(
                    simulationRequest(draft) ? "Open simulator" : "Save draft",
                  )}
                </button>
              </div>
            </form>
            <section className="deskList">
              {data.voyages.length ? (
                data.voyages.map((v) => (
                  <article key={v.id}>
                    <div>
                      <small>
                        {ui("Draft ·")} {fieldFor(v.field)}
                      </small>
                      <p>{v.turns[0].question}</p>
                    </div>
                    <button
                      className="deskBtn"
                      disabled={busy}
                      onClick={() => {
                        if (confirm("Delete this draft?"))
                          void run(() => call({ action: "delete", id: v.id }));
                      }}
                    >
                      {ui("Delete")}
                    </button>
                  </article>
                ))
              ) : (
                <EmptyState title={ui("No drafts yet")}>
                  <button
                    className="deskBtn"
                    onClick={() => write(examples[field])}
                  >
                    {ui("Try an example")}
                  </button>
                </EmptyState>
              )}
            </section>
          </>
        ) : (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  const body = { action: "search", q: query };
                  let result = await call(body);
                  if (result.ask) {
                    if (!confirm(result.ask.detail)) return;
                    result = await call({
                      ...body,
                      permission: result.ask.token,
                    });
                  }
                  list(result.papers);
                });
              }}
            >
              <label>
                {ui("Find papers")}
                <input
                  type="search"
                  value={query}
                  required
                  maxLength={260}
                  onChange={(e) => {
                    type(e.target.value);
                    list(undefined);
                  }}
                  placeholder={ui("Topic or DOI")}
                />
              </label>
              <div className="deskBar">
                <small>
                  {ui("Search terms go to Crossref, OpenAlex and Europe PMC.")}
                </small>
                <button
                  className="loginSubmit"
                  disabled={!query.trim() || busy}
                >
                  {ui("Search")}
                </button>
              </div>
            </form>
            <div className="deskBar">
              <b>
                {papers ? ui("Search results") : ui("Saved papers")} ·{" "}
                {(papers ?? mine).length}
              </b>
              {papers && (
                <button
                  className="loginLink"
                  onClick={() => {
                    type("");
                    list(undefined);
                  }}
                >
                  {ui("View saved")}
                </button>
              )}
            </div>
            <section className="deskList">
              {busy ? (
                <p>{ui("Working…")}</p>
              ) : (papers ?? mine).length ? (
                (papers ?? mine).map((p) => (
                  <article key={p.id}>
                    <div>
                      <a target="_blank" rel="noreferrer" href={p.url}>
                        {p.title}
                      </a>
                      <p>
                        <small>
                          {p.year} · {p.venue}
                        </small>
                      </p>
                    </div>
                    {papers ? (
                      <button
                        className="deskBtn"
                        disabled={mine.some((i) => i.id === p.id)}
                        onClick={() =>
                          run(() => call({ action: "save", sources: [p] }))
                        }
                      >
                        {mine.some((i) => i.id === p.id)
                          ? ui("Saved")
                          : ui("Save")}
                      </button>
                    ) : (
                      <button
                        className="deskBtn"
                        onClick={() =>
                          run(() => call({ action: "forget", id: p.id }))
                        }
                      >
                        {ui("Remove")}
                      </button>
                    )}
                  </article>
                ))
              ) : (
                <EmptyState
                  icon="/gem.png"
                  title={
                    papers
                      ? ui("No matching papers")
                      : ui("No saved papers yet")
                  }
                  detail={
                    papers
                      ? "Try different keywords."
                      : "Save papers from search results."
                  }
                />
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
