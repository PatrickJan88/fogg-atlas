import { useLanguage } from "./Language";
import { concerns, reviewOrder } from "../lib/verification";
import { Suggestions } from "./Consent";
import type { Step, Turn, Paper } from "../lib/model";

export function SearchTerms({
  step,
  value,
  set,
}: {
  step: Step;
  value: string;
  set: (q: string) => void;
}) {
  const { ui } = useLanguage();

  const labels = step.searchLabels || ["Search terms"];
  const terms = value.split("\n");
  return (
    <div className="indexTerms">
      <small>
        {ui(
          "Public search · Crossref, OpenAlex, Europe PMC and PubMed Central",
        )}
      </small>
      {labels.map((label, i) => (
        <label key={label}>
          {ui(label)}
          <input
            maxLength={200}
            value={terms[i] ?? ""}
            onChange={(e) =>
              set(
                labels
                  .map((_, n) => (n === i ? e.target.value : (terms[n] ?? "")))
                  .join("\n"),
              )
            }
          />
        </label>
      ))}
    </div>
  );
}
export function SearchTrail({
  t,
  inspect,
}: {
  t: Turn;
  inspect: (p: Paper) => void;
}) {
  const { ui } = useLanguage();

  if (!t.searches?.length) return null;
  return (
    <details className="evidenceDetail">
      <summary>{ui("Who found which papers?")}</summary>
      {t.readings && (
        <p>
          {Object.values(t.readings).filter((r) => r.passages.length).length}{" "}
          {ui("of")} {t.sources.length}{" "}
          {ui("sources have article or PDF excerpts.")}
        </p>
      )}
      {t.searches.map((l) => (
        <div key={l.agent}>
          <b>
            {l.agent} · {l.usable} {ui("abstracts matched")}
          </b>
          {l.logs.map((log, i) => (
            <small key={i}>
              {new Date(log.at).toLocaleTimeString()} · {log.index} ·{" "}
              {log.error ?? log.hits.length + " results"}
              {log.index.endsWith(" DOI") ? "" : " · " + log.query}
            </small>
          ))}
          {l.papers.map((x) => (
            <div key={x.n}>
              <button className="ref" onClick={() => inspect(x.paper)}>
                [{x.n}] {x.paper.title} · {x.paper.origin}
                {l.added?.includes(x.paper.id) && " · Additional match"}
              </button>
              <ReadingDetails t={t} n={x.n} />
            </div>
          ))}
          {!!l.reserve?.length && (
            <details>
              <summary>
                {ui("Other matches outside the reading list (")}
                {l.reserve.length})
              </summary>
              <p>{ui("Another agent may have selected these papers.")}</p>
              {l.reserve.map((p, i) => (
                <p key={i}>
                  {/^https?:\/\//i.test(p.url) ? (
                    <a href={p.url} target="_blank" rel="noopener noreferrer">
                      {p.title}
                    </a>
                  ) : (
                    p.title
                  )}
                </p>
              ))}
            </details>
          )}
        </div>
      ))}
    </details>
  );
}
function ReadingDetails({ t, n }: { t: Turn; n: number }) {
  const { ui } = useLanguage();

  const r = t.readings?.[n];
  if (!r) return null;
  if (!r.passages.length)
    return (
      <small>
        {r.issue} ·{" "}
        {t.sources[n - 1]?.abstract ? ui("Abstract only") : ui("Citation only")}
      </small>
    );
  return (
    <details>
      <summary>
        {r.passages.length} {ui("selected passages ·")} {r.via || "PDF"}
      </summary>
      <small>
        {new Date(r.at).toLocaleString()}{" "}
        {r.pmcid && (
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={"https://pmc.ncbi.nlm.nih.gov/articles/" + r.pmcid + "/"}
          >
            {ui("Read article ·")} {r.pmcid}
          </a>
        )}
      </small>
      {r.passages.map((p, i) => (
        <div key={i}>
          <b>{p.location}</b>
          <p>{p.text}</p>
        </div>
      ))}
    </details>
  );
}
export function EvidenceReview({
  t,
  inspect,
}: {
  t: Turn;
  inspect: (p: Paper) => void;
}) {
  const { ui } = useLanguage();

  if (!t.evidenceChecks?.length) return null;
  const rows = reviewOrder(t.evidenceChecks);
  const n = rows.filter((x) => x.status === "supported").length;
  return (
    <details className="evidenceDetail">
      <summary>
        {ui("Evidence checks ·")}{" "}
        {n === rows.length
          ? ui("All passages matched")
          : rows.length -
            n +
            (rows.length - n === 1 ? ui(" needs review") : ui(" need review"))}
      </summary>
      {rows.map((x, i) => (
        <div key={i}>
          <strong>
            {x.status === "supported"
              ? ui("Supported")
              : ui("Needs review · ") + x.status}
          </strong>
          <p>{x.line}</p>
          {x.basis && (
            <small>
              {x.basis === "Abstract"
                ? ui("Abstract only")
                : x.location || x.basis}
            </small>
          )}
          {x.quote && <blockquote>“{x.quote}”</blockquote>}
          {x.context && (
            <details>
              <summary>{ui("Read in context")}</summary>
              <p>{x.context}</p>
              <ReadingDetails t={t} n={x.n} />
            </details>
          )}
          <small>{x.reason}</small>
          {t.sources[x.n - 1] && (
            <button className="ref" onClick={() => inspect(t.sources[x.n - 1])}>
              [{x.n}] {t.sources[x.n - 1].title}
            </button>
          )}
        </div>
      ))}
    </details>
  );
}

export function needsReview(t: Turn) {
  return !t.accepted && concerns(t).length > 0;
}

export function taskLabel(t: Turn) {
  switch (t.status) {
    case "done":
      return t.accepted
        ? "Accepted"
        : needsReview(t)
          ? "Review needed"
          : "Ready to review";
    case "waiting":
      return "Waiting for you";
    case "error":
      return "Needs attention";
    case "paused":
      return "Paused";
    case "running":
      return "In progress";
  }
}

function issueFor(t: Turn) {
  return reviewOrder(t.evidenceChecks ?? []).find(
    (x) => x.status !== "supported" || x.basis === "Abstract",
  );
}

export function ReviewCue({ t }: { t: Turn }) {
  const { ui } = useLanguage();

  const issue = issueFor(t);
  const paper = issue && t.sources[issue.n - 1];
  const limits = concerns(t).filter(
    (x) => !issue || !/^(?:One claim needs|\d+ claims need) review\.$/.test(x),
  );
  if (!issue && !limits.length) return null;
  return (
    <div className="sameAnswer reviewCue">
      <strong>
        {t.accepted ? ui("Accepted with limits") : ui("Check the evidence")}
      </strong>
      {issue && (
        <>
          {issue.line && issue.line !== "Answer" && <span>“{issue.line}”</span>}
          {paper && (
            <span>
              [{issue.n}] {paper.title}
              {issue.location && " · " + issue.location}
            </span>
          )}
          {issue.status !== "supported" && (
            <span>{issue.reason || "This claim lacks support."}</span>
          )}
        </>
      )}
      {limits.map((x, i) => (
        <span key={i}>{x}</span>
      ))}
    </div>
  );
}

export function RevisionChoices({
  t,
  change,
  setChange,
}: {
  t: Turn;
  change: string;
  setChange: (s: string) => void;
}) {
  const issue = issueFor(t);
  const edits: [string, string][] = [
    ...(issue && issue.status !== "supported"
      ? [
          [
            "Check this claim",
            "Recheck “" +
              issue.line.slice(0, 350) +
              "” against the available sources. Correct or remove it if unsupported. Cite the passage for any claim you keep.",
          ] as [string, string],
        ]
      : []),
    [
      "Explain limits",
      "Separate supported findings from uncertainty. Explain what the evidence cannot establish.",
    ],
    [
      "Shorten answer",
      "Keep the main finding, citations and key limitations. Remove repetition.",
    ],
  ];
  return (
    <div className="revisionChoices">
      <b>{t.question}</b>
      <ReviewCue t={t} />
      <Suggestions
        choices={edits.map(([label]) => label)}
        value={edits.find(([, text]) => text === change)?.[0] ?? ""}
        select={(label) =>
          setChange(edits.find(([name]) => name === label)![1])
        }
      />
    </div>
  );
}

export function checkpointTitle(t: Turn) {
  if (!t.checkpoint) return t.clarify?.question || t.message;
  if (/independent readings/i.test(t.checkpoint))
    return "The reviewers are unsure or disagree. What next?";
  if (/fewer than two/i.test(t.checkpoint))
    return "Evidence is limited. What next?";
  return t.checkpoint;
}
export function Guidance({
  t,
  value,
  select,
}: {
  t: Turn;
  value: string;
  select: (s: string) => void;
}) {
  const positions = t.steps.filter((s) => s.stance).slice(-2);
  return (
    <>
      {positions.length > 0 && (
        <small>
          {positions.map((s) => s.role + " · " + s.stance).join("  /  ")}
        </small>
      )}
      <Suggestions
        choices={
          /needs your judgment/i.test(t.checkpoint || "")
            ? ["List risks only", "Leave the decision to me"]
            : /Three checks/i.test(t.checkpoint || "")
              ? ["List unresolved issues", "Omit disputed claims"]
              : /fewer than two/i.test(t.checkpoint || "")
                ? ["Use only supported findings", "List gaps in the search"]
                : ["Keep findings separate", "Compare and explain gaps"]
        }
        value={value}
        select={select}
      />
    </>
  );
}
