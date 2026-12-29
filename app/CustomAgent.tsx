import { useEffect, useState } from "react";
import { useLanguage } from "./Language";
async function call(body: object) {
  const r = await fetch("/api/custom", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-fogg": "atlas" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error();
  return r.json();
}
export default function CustomAgent() {
  const { ui } = useLanguage();
  const [urls, list] = useState<string[]>([]),
    [base, choose] = useState(""),
    [key, enter] = useState(""),
    [models, set] = useState<string[]>([]),
    [model, pick] = useState(""),
    [text, write] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState(false),
    [answer, show] = useState(""),
    [confirm, ask] = useState(false);
  useEffect(() => {
    call({ action: "options" })
      .then((r) => {
        list(r.urls);
        choose(r.urls[0]);
      })
      .catch(() => warn(true));
  }, []);
  async function run() {
    if (busy) return;
    wait(true);
    warn(false);
    show("");
    ask(false);
    try {
      if (!models.length) {
        const r = await call({ action: "connect", base, key });
        set(r.models);
        pick(r.models[0]);
      } else if (confirm) {
        const r = await call({
          action: "ask",
          base,
          key,
          model,
          text,
          acceptCharge: true,
        });
        show(r.answer);
      }
    } catch {
      warn(true);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="customAgent">
      <small>
        {ui("Manual review only. Closing this page clears the key.")}
      </small>
      <label>
        {ui("API provider")}
        <select
          disabled={busy || !!models.length}
          value={base}
          onChange={(e) => {
            choose(e.target.value);
            enter("");
            warn(false);
          }}
        >
          {urls.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
      </label>
      {!models.length ? (
        <>
          <small>
            {ui(
              "For another compatible endpoint, set FOGG_CUSTOM_BASE_URL locally and restart.",
            )}
          </small>
          <label>
            {ui("API key")}
            <input
              type="password"
              autoComplete="off"
              disabled={busy}
              value={key}
              onChange={(e) => enter(e.target.value.trim())}
            />
          </label>
          <small>
            {ui("Connect sends your key to this provider to list models.")}
          </small>
          <button
            className="primary"
            disabled={!base || key.length < 8 || busy}
            onClick={run}
          >
            {ui("Connect")}
          </button>
        </>
      ) : (
        <>
          <label>
            {ui("Model")}
            <select
              disabled={busy || confirm}
              value={model}
              onChange={(e) => {
                pick(e.target.value);
                show("");
              }}
            >
              {models.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            {ui("Text to review")}
            <textarea
              rows={5}
              maxLength={4000}
              disabled={busy || confirm}
              value={text}
              onChange={(e) => {
                write(e.target.value);
                show("");
              }}
            />
          </label>
          {confirm ? (
            <>
              <p role="alert">
                {ui(
                  "Only the text above will be shared. This request may cost money. No automatic retries.",
                )}
              </p>
              <button className="primary" onClick={run}>
                {ui("Approve one request")}
              </button>
              <button className="pill" onClick={() => ask(false)}>
                {ui("Cancel")}
              </button>
            </>
          ) : (
            <button
              className="primary"
              disabled={busy || !text.trim()}
              onClick={() => ask(true)}
            >
              {ui("Review request")}
            </button>
          )}
          {answer && <p role="status">{answer}</p>}
          <button
            disabled={busy}
            className="textbtn"
            onClick={() => {
              set([]);
              enter("");
              show("");
              write("");
              ask(false);
              warn(false);
            }}
          >
            {ui("Disconnect")}
          </button>
        </>
      )}
      {busy && <small role="status">{ui("Working…")}</small>}
      {error && (
        <small role="alert">
          {ui("Request failed. Check the provider, key and model.")}
        </small>
      )}
    </div>
  );
}
