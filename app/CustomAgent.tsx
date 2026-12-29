import { useEffect, useState } from "react";
import { useLanguage } from "./Language";
export async function customCall(body: object) {
  const r = await fetch("/api/custom", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-fogg": "atlas" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error();
  return r.json();
}
export default function CustomAgent({ added }: { added: () => void }) {
  const { ui } = useLanguage();
  const [urls, list] = useState<string[]>([]),
    [name, rename] = useState(""),
    [key, enter] = useState(""),
    [models, set] = useState<string[]>([]),
    [model, pick] = useState(""),
    [text, write] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState(false),
    [answer, show] = useState(""),
    [confirm, ask] = useState(false);
  useEffect(() => {
    customCall({ action: "options" })
      .then((r) => {
        list(r.urls);
      })
      .catch(() => warn(true));
  }, []);
  const provider = name.trim().toLowerCase().replace(/\/+$/, "");
  const [endpoint, setEndpoint] = useState("");
  const known =
    urls.find(
      (url) =>
        url.toLowerCase() === provider ||
        new URL(url).hostname.split(".").at(-2) === provider,
    ) ?? "";
  const base =
    known || (name.trim() && urls.includes(endpoint) ? endpoint : "");
  async function run() {
    if (busy) return;
    wait(true);
    warn(false);
    show("");
    ask(false);
    try {
      if (!models.length) {
        const r = await customCall({ action: "connect", base, key });
        set(r.models);
        pick(r.models[0]);
      } else if (confirm) {
        const r = await customCall({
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
        {ui(
          "Add a model to Crew for up to 8 hours. Each request needs approval.",
        )}
      </small>
      <label>
        {ui("API provider")}
        <input
          disabled={busy || !!models.length}
          placeholder={ui("Provider name or API base URL")}
          value={name}
          onChange={(e) => {
            rename(e.target.value);
            setEndpoint("");
            enter("");
            warn(false);
          }}
        />
      </label>
      {!models.length ? (
        <>
          {!known && provider && (
            <label>
              {ui("API base URL")}
              <input
                type="url"
                disabled={busy}
                value={endpoint}
                placeholder="https://…"
                onChange={(e) => {
                  setEndpoint(e.target.value.trim().replace(/\/+$/, ""));
                  enter("");
                  warn(false);
                }}
              />
            </label>
          )}
          <small>
            {base ||
              (endpoint
                ? ui(
                    "Unknown provider. Set FOGG_CUSTOM_BASE_URL locally and restart.",
                  )
                : ui(
                    "Enter OpenAI, Groq, Together, Fireworks or your configured URL.",
                  ))}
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
          <button
            className="primary"
            disabled={busy || confirm}
            onClick={async () => {
              wait(true);
              try {
                await customCall({ action: "add", base, model, key });
                added();
              } catch {
                warn(true);
              } finally {
                wait(false);
              }
            }}
          >
            {ui("Add to crew")}
          </button>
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
