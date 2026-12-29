import { useLanguage } from "./Language";
import { useState } from "react";
import type { Prompt } from "../lib/preflight";

export type PendingAsk = {
  ask: Prompt;
  proceed: (patch: Record<string, unknown>) => void;
};

export function Suggestions({
  choices,
  select,
  value,
}: {
  choices: string[];
  select: (x: string) => void;
  value: string;
}) {
  const { ui } = useLanguage();

  return (
    <div className="suggestions">
      {choices.map((choice, i) => (
        <button
          type="button"
          className="pill"
          key={i}
          aria-pressed={choice === value}
          onClick={() => select(choice)}
        >
          {ui(choice)}
        </button>
      ))}
    </div>
  );
}

export function Consent({
  pending,
  cancel,
}: {
  pending: PendingAsk;
  cancel: () => void;
}) {
  const { ui } = useLanguage();

  const { ask, proceed } = pending;
  const [choice, select] = useState("");
  const [topic, edit] = useState(
    ask.kind === "goal" &&
      !ask.missingTopic &&
      !/^(?:help|help me|do it|this|research)[?.!]*$/i.test(ask.original.trim())
      ? ask.original
      : "",
  );

  const back = (
    <button type="button" className="pill" onClick={cancel}>
      {ui("Go back")}
    </button>
  );
  if (ask.kind === "permission")
    return (
      <div className="permission">
        <ul>
          {ask.items.map((item, i) => (
            <li key={i}>
              {item.length > 500 ? (
                <>
                  {item.includes("paired-route-v2")
                    ? ui(
                        "Mobility lab · Question, assumptions, results and feedback",
                      )
                    : ui(item).slice(0, 100) + "…"}
                  <details>
                    <summary>{ui("Review shared inputs")}</summary>
                    {ui(item)}
                  </details>
                </>
              ) : (
                ui(item)
              )}
            </li>
          ))}
        </ul>
        <p>{ui(ask.detail)}</p>
        <div className="row">
          {back}
          <button
            className="primary"
            onClick={() => proceed({ permission: ask.token })}
          >
            {ui(ask.allow)}
          </button>
        </div>
      </div>
    );
  if (ask.studyDetail)
    return (
      <StudyQuestion
        key={ask.studyDetail}
        ask={ask}
        proceed={proceed}
        cancel={cancel}
      />
    );
  const template = !ask.choices.length;
  const question = template
    ? topic.trim()
      ? ask.original.trim() + " " + topic.trim()
      : ""
    : [choice, topic.trim()].filter(Boolean).join(" — ");
  return (
    <div className="permission">
      {template ? (
        <p>{ask.original} …</p>
      ) : (
        <Suggestions
          choices={ask.choices}
          value={choice}
          select={(s) => select(s === choice ? "" : s)}
        />
      )}
      <label>
        {template
          ? ui("Complete your question")
          : choice
            ? ui("Topic or details")
            : ui("Your request")}
        <textarea
          maxLength={4000}
          value={topic}
          placeholder={
            choice || template
              ? ui("What should the crew focus on?")
              : ui("Choose a goal or write your own request…")
          }
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      <small>{ui("Nothing has been sent to an AI service.")}</small>
      <div className="row">
        {back}
        <button
          className="primary"
          disabled={
            !question ||
            (ask.missingTopic && !topic.trim()) ||
            question === ask.original ||
            question.length > 4000
          }
          onClick={() => proceed({ question })}
        >
          {ui("Continue")}
        </button>
      </div>
    </div>
  );
}

function StudyQuestion({
  ask,
  proceed,
  cancel,
}: Omit<PendingAsk, "ask"> & {
  ask: Extract<Prompt, { kind: "goal" }>;
  cancel: () => void;
}) {
  const { ui, language } = useLanguage();

  const [brief, setBrief] = useState(ask.original);
  const delegate =
    brief.trim() +
    "\n" +
    (language === "en"
      ? "Let the crew propose the remaining comparison and measure for review."
      : "请团队建议其余比较条件和指标，供我审核。");
  const [answer, setAnswer] = useState("");
  const question = [
    brief.trim(),
    ui(ask.studyDetail || "") + ": " + answer.trim(),
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <div className="permission">
      <details>
        <summary>{ui("Review your idea")}</summary>
        <textarea
          aria-label={ui("Current brief")}
          value={brief}
          maxLength={4000}
          onChange={(e) => setBrief(e.target.value)}
        />
      </details>
      <Suggestions
        choices={ask.choices.map(ui)}
        value={answer}
        select={setAnswer}
      />
      <label>
        {ui(ask.studyDetail || "")}
        <textarea
          value={answer}
          maxLength={1000}
          placeholder={ui("Choose above or write your own…")}
          onChange={(e) => setAnswer(e.target.value)}
        />
      </label>
      <small>
        {question.length > 4000
          ? ui("Shorten your brief to 4,000 characters.")
          : ui(
              "Add any constraints here. Nothing goes to the crew until you approve.",
            )}
      </small>
      {ask.studyDetail !== "Topic" && !answer.trim() && (
        <button
          className="textbtn"
          disabled={!brief.trim() || delegate.length > 4000}
          onClick={() => proceed({ question: delegate })}
        >
          {ui("Let the crew decide")}
        </button>
      )}
      <div className="row">
        <button className="pill" onClick={cancel}>
          {ui("Cancel")}
        </button>
        <button
          className="primary"
          disabled={!answer.trim() || question.length > 4000}
          onClick={() => proceed({ question })}
        >
          {ui("Continue")}
        </button>
      </div>
    </div>
  );
}
