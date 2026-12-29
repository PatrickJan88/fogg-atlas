import { useLanguage } from "./Language";
import { useState } from "react";
import { ArrowSquareOut, Check } from "@phosphor-icons/react";
import type { Board, Paper, Assessment } from "../lib/model";
const empty: Assessment = { decision: "Review", finding: "", method: "" };
export default function EvidenceBoard({
  initial,
  papers,
  save,
  open,
  locked,
}: {
  initial?: Board;
  papers: Paper[];
  save: (b: Board) => void;
  open: (p: Paper) => void;
  locked: boolean;
}) {
  const { ui } = useLanguage();

  const [rows, setRows] = useState<Board>(initial || {});
  const [filter, setFilter] = useState("All");
  const included = papers.filter(
    (p) => rows[p.id]?.decision === "Include",
  ).length;
  function update(id: string, patch: Partial<Assessment>) {
    setRows((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || empty), ...patch },
    }));
  }
  return (
    <div className="board">
      <p>
        {ui(
          "Include shares your notes with the crew. Exclude hides the paper from future searches in this task.",
        )}
      </p>
      <div className="row spread boardhead">
        <select
          aria-label={ui("Filter decisions")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All", "Review", "Include", "Exclude"].map((x) => (
            <option key={x} value={x}>
              {x === "Review" ? ui("Undecided") : x}
            </option>
          ))}
        </select>
        <span>
          {included} {ui("included")}
        </span>
        <button
          className="primary"
          disabled={locked}
          onClick={() => save(rows)}
        >
          <Check />
          {ui("Save decisions")}
        </button>
      </div>
      {locked && <p>{ui("Pause the active run before making changes.")}</p>}
      {papers.map((p, i) => {
        const row = rows[p.id] || empty;
        if (filter !== "All" && row.decision !== filter) return null;
        return (
          <div className="assessment" key={p.id}>
            <div>
              <button className="plain" onClick={() => open(p)}>
                {i + 1}. {p.title} <ArrowSquareOut size={15} />
              </button>
              <small>
                {[p.year, p.venue, p.abstract ? "" : "No abstract"]
                  .filter(Boolean)
                  .join(" · ")}
                {row.stamp &&
                  " · You · " + new Date(row.stamp.at).toLocaleString()}
              </small>
            </div>
            <select
              aria-label={ui("Decision ") + (i + 1)}
              disabled={locked}
              value={row.decision}
              onChange={(e) =>
                update(p.id, {
                  decision: e.target.value as Assessment["decision"],
                })
              }
            >
              {["Review", "Include", "Exclude"].map((v) => (
                <option key={v} value={v}>
                  {v === "Review" ? ui("Undecided") : v}
                </option>
              ))}
            </select>
            <input
              aria-label={ui("Method ") + (i + 1)}
              maxLength={300}
              placeholder={ui("How was the study run?")}
              disabled={locked}
              value={row.method}
              onChange={(e) => update(p.id, { method: e.target.value })}
            />
            <textarea
              aria-label={ui("Evidence ") + (i + 1)}
              placeholder={ui(
                "What did you find? Add a page number or explain an exclusion.",
              )}
              maxLength={800}
              disabled={locked}
              value={row.finding}
              onChange={(e) => update(p.id, { finding: e.target.value })}
            />
          </div>
        );
      })}
    </div>
  );
}
