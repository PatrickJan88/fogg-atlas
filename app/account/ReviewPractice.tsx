import { useLanguage } from "../Language";
import { useState } from "react";
import { EvidenceReview } from "../Evidence";
import { checkAnswer } from "../../lib/verification";
import type { Turn } from "../../lib/model";

// A repeatable teaching example. It never writes to the library or contacts a model.
const quote = "Readers took longer to resume reading after an alert.";
const passage = {
  text: quote + " The experiment did not measure comprehension.",
  location: "Practice study, paragraph 1",
  section: "Results" as const,
};
const answer =
  "Alerts delayed the return to reading [1].\nAlerts reduced comprehension by 30% [1].";
const review = JSON.stringify({
  checks: [1, 2].map((id) => ({
    id,
    n: 1,
    status: "supported",
    quote,
    reason: "The study recorded time to resume reading.",
  })),
});
const evidenceChecks = checkAnswer(
  answer,
  [{ source: 1, title: "Practice study", excerpt: "", passages: [passage] }],
  review,
);
const practice: Turn = {
  question: "If readers take longer to resume, do they understand less?",
  sources: [
    {
      id: "sample",
      title: "Practice study of reading and phone alerts",
      year: "",
      url: "",
      abstract: passage.text,
      venue: "",
      authors: "",
      origin: "Fictional example",
    },
  ],
  time: 0,
  steps: [],
  target: "Auto",
  mode: "Review plan",
  status: "done",
  message: "",
  external: false,
  reviewer: false,
  evidenceChecks,
};
export default function ReviewPractice() {
  const { ui } = useLanguage();

  const [decision, decide] = useState(""),
    [show, view] = useState(false);
  return (
    <section className="deskList practice">
      <small>{ui("Practice example · No AI calls")}</small>
      <h2>{practice.question}</h2>
      <p>{ui("Check the evidence before choosing.")}</p>
      <EvidenceReview t={practice} inspect={() => view(!show)} />
      {show && <blockquote>{passage.text}</blockquote>}
      <div className="row">
        <button
          className="deskBtn"
          onClick={() =>
            decide("Correct. The study didn’t measure comprehension.")
          }
        >
          {ui("Keep only the delay finding")}
        </button>
        <button
          className="deskBtn"
          onClick={() => decide("Did the study measure comprehension?")}
        >
          {ui("Keep both claims")}
        </button>
      </div>
      {decision && (
        <p className="deskNotice" role="status">
          {decision}
        </p>
      )}
    </section>
  );
}
