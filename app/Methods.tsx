import { useLanguage } from "./Language";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, CaretRight } from "@phosphor-icons/react";
import { workflows, type Workflow, type Turn } from "../lib/model";
import { purpose } from "../lib/workflows";
import "./methods.css";

// Diagram coordinates share a 320 × 126 viewBox. Each directed link carries
// its own activation phase, so the timeline also works without animation.
type Node = [label: string, x: number, y: number, avatar?: number];
type Link = [from: number, to: number, phase: number, curve?: number];
type Demo = {
  fit: string;
  example: string;
  decision: string;
  nodes: Node[];
  links: Link[];
  steps: string[];
};
const demos: Record<Workflow, Demo> = {
  Orchestrator: {
    fit: "Explore a topic from several angles",
    example: "How could older adults use voice interfaces more comfortably?",
    decision: "Choose which barrier to investigate first.",
    nodes: [
      ["Director", 160, 16, 0],
      ["Papers", 60, 63, 1],
      ["Methods", 160, 63, 3],
      ["Critic", 260, 63, 4],
      ["Summary", 160, 110],
    ],
    links: [
      [0, 1, 0],
      [0, 2, 0],
      [0, 3, 0],
      [1, 4, 2],
      [2, 4, 2],
      [3, 4, 2],
    ],
    steps: [
      "The Director splits the question.",
      "Specialists investigate independently.",
      "Each returns a short summary.",
      "The Director compares the findings.",
    ],
  },
  "Maker-checker": {
    fit: "Test a draft against a checklist",
    example: "Does this interview guide avoid leading questions?",
    decision: "Accept the revision or identify a remaining problem.",
    nodes: [
      ["Maker", 65, 62, 3],
      ["Checker", 255, 62, 4],
      ["Review", 160, 109],
    ],
    links: [
      [0, 1, 0, -85],
      [1, 0, 1, -45],
      [0, 1, 2, -85],
      [1, 2, 3],
    ],
    steps: [
      "The maker drafts an interview guide.",
      "The checker flags a leading question.",
      "The maker revises and resubmits.",
      "Pass or stop after three checks.",
    ],
  },
  "Map-reduce": {
    fit: "Screen a collection of papers",
    example:
      "Extract participant counts and study methods from a set of papers.",
    decision: "Verify uncertain matches and potential duplicates.",
    nodes: [
      ["Papers", 160, 16],
      ["Batch A", 79, 63, 1],
      ["Batch B", 241, 63, 1],
      ["Merge", 160, 110, 0],
    ],
    links: [
      [0, 1, 0],
      [0, 2, 0],
      [1, 3, 2],
      [2, 3, 2],
    ],
    steps: [
      "Divide the papers into two batches.",
      "Both readers apply the same criteria.",
      "Combine results and flag duplicates.",
      "Check the merged list against sources.",
    ],
  },
  Handoff: {
    fit: "Follow a question across specialties",
    example:
      "Find how trust was defined, then check whether the measures match.",
    decision: "Decide whether the measures capture your construct.",
    nodes: [
      ["Papers", 54, 63, 1],
      ["Theory", 160, 63, 2],
      ["Methods", 266, 63, 3],
    ],
    links: [
      [0, 1, 1],
      [1, 2, 2],
    ],
    steps: [
      "The first specialist checks what is needed.",
      "The librarian passes on a definition.",
      "The theorist requests a methods check.",
      "Stop at a resolution or three turns.",
    ],
  },
  "Shared board": {
    fit: "Investigate conflicting findings",
    example: "Why do two studies disagree about the effect of interruptions?",
    decision: "Check the source of each note before accepting an explanation.",
    nodes: [
      ["Papers", 59, 18, 1],
      ["Theory", 261, 18, 2],
      ["Board", 160, 63],
      ["Methods", 59, 108, 3],
      ["Critic", 261, 108, 4],
    ],
    links: [
      [0, 2, 0],
      [2, 1, 1],
      [1, 2, 1, 24],
      [2, 3, 2],
      [3, 2, 2, 24],
      [2, 4, 3],
    ],
    steps: [
      "Log a finding with its source and time.",
      "Check the note against a second study.",
      "Add a possible difference in methods.",
      "Review unresolved conflicts together.",
    ],
  },
  Debate: {
    fit: "Weigh competing explanations",
    example:
      "Do AI explanations improve decisions or simply increase confidence?",
    decision: "Choose the claim that the evidence supports, or defer judgment.",
    nodes: [
      ["Advocate", 65, 34, 5],
      ["Critic", 255, 34, 4],
      ["Judge", 160, 105, 0],
    ],
    links: [
      [0, 1, 1, -43],
      [1, 0, 1, -49],
      [0, 2, 2],
      [1, 2, 2],
    ],
    steps: [
      "Each side forms an independent case.",
      "Both respond to the opposing argument.",
      "The Director checks the evidence.",
      "You decide which claims hold up.",
    ],
  },
};
function Diagram({ demo, phase }: { demo: Demo; phase: number }) {
  const { ui } = useLanguage();

  const active = demo.links
    .filter((l) => l[2] === phase)
    .flatMap((l) => l.slice(0, 2));
  return (
    <svg className="methodGraph" viewBox="0 0 320 126" aria-hidden="true">
      {demo.links.map(([from, to, p, curve = 0], i) => {
        const [, x, y] = demo.nodes[from],
          [, u, v] = demo.nodes[to];
        const midX = (x + u) / 2,
          midY = (y + v) / 2 + curve * (u < x ? -1 : 1);
        const path =
          "M" + x + " " + y + " Q" + midX + " " + midY + " " + u + " " + v;
        return (
          <g key={i}>
            <path
              d={path}
              fill="none"
              stroke="currentColor"
              opacity={p === phase ? 0.86 : 0.23}
              strokeWidth={p === phase ? 2 : 1.55}
              strokeDasharray={curve ? "4 3" : undefined}
            />
            {phase === p && (
              <circle
                key={phase}
                className="signalDot"
                r="4"
                style={{ offsetPath: 'path("' + path + '")' }}
              />
            )}
          </g>
        );
      })}
      {demo.nodes.map(([label, x, y, avatar], i) => {
        const lit =
          active.includes(i) ||
          (!active.length &&
            (phase === 3
              ? i === demo.nodes.length - 1
              : demo.nodes[i][3] != null));
        return (
          <g
            key={label}
            transform={"translate(" + x + "," + y + ")"}
            className={lit ? "lit" : ""}
          >
            <rect
              x="-45"
              y="-13"
              width="90"
              height="26"
              rx="8"
              className="graphNode"
            />
            {avatar != null && (
              <image
                href={avatar ? "/crew-" + avatar + ".png" : "/person0.png"}
                x="-40"
                y="-10"
                width="20"
                height="20"
              />
            )}
            <text x={avatar != null ? 10 : 0} y="4.3" textAnchor="middle">
              {ui(label)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
export default function Methods({
  task,
  settings,
}: {
  task?: Turn;
  settings: () => void;
}) {
  const { ui } = useLanguage();

  const [chosen, select] = useState<Workflow | undefined>(
    task?.methods?.[0] ?? task?.workflow,
  );
  const [phase, set] = useState(0);
  const view = useRef<HTMLDivElement>(null);
  const [reduced, reduce] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => reduce(media.matches);
    changed();
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);
  useEffect(() => {
    if (reduced) return;
    const timer = setInterval(() => {
      if (!document.hidden) set((s) => (s + 1) % 4);
    }, 2500);
    return () => clearInterval(timer);
  }, [reduced, chosen]);
  function open(w?: Workflow) {
    select(w);
    set(0);
    requestAnimationFrame(() => {
      const selector = w
        ? ".methodBar button"
        : '[aria-label="Explore ' + chosen + '"]';
      view.current?.querySelector<HTMLButtonElement>(selector)?.focus();
      if (w) view.current?.closest(".dialogbody")?.scrollTo(0, 0);
    });
  }
  const demo = chosen && demos[chosen];
  return (
    <div className="methodView" ref={view}>
      {chosen && (
        <div className="methodBar">
          <button className="textbtn" onClick={() => open()}>
            <ArrowLeft />
            {ui("All six methods")}
          </button>
        </div>
      )}
      {task?.workflow && (
        <div className="methodWhy">
          <b>{ui("Your task")}</b>{" "}
          {(task.methods ?? [task.workflow]).map((w, i) => (
            <span key={w}>
              {i > 0 && " → "}
              <button aria-pressed={chosen === w} onClick={() => open(w)}>
                {ui(w)}
              </button>
            </span>
          ))}
          <p>{task.routeReason || purpose[task.workflow]}</p>
        </div>
      )}
      {chosen && demo ? (
        <div className="methodFocus">
          <div>
            <h3>{ui(chosen)}</h3>
            <p>{ui(purpose[chosen])}</p>
            <Diagram demo={demo} phase={phase} />
            <div className="phaseTabs" aria-label={ui("Example steps")}>
              {demo.steps.map((line, i) => (
                <button
                  key={line}
                  aria-label={ui("Step ") + (i + 1) + " · " + ui(line)}
                  aria-pressed={phase === i}
                  onClick={() => set(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <b className="phaseText">{ui(demo.steps[phase])}</b>
          </div>
          <div className="exampleText">
            <small>{ui("Best for")}</small>
            <b>{ui(demo.fit)}</b>
            <small>{ui("Example question")}</small>
            <p>{ui(demo.example)}</p>
            <small>{ui("Your decision")}</small>
            <p>{ui(demo.decision)}</p>
            <button
              className="pill"
              onClick={() =>
                open(workflows[(workflows.indexOf(chosen) + 1) % 6])
              }
            >
              {ui("Next method")} <CaretRight />
            </button>
          </div>
        </div>
      ) : (
        <>
          <p>{ui("The crew can combine methods as evidence changes.")}</p>
          <div className="methodGrid">
            {workflows.map((w, i) => (
              <button key={w} className="methodCard" onClick={() => open(w)}>
                <span className="methodTitle">
                  <small>0{i + 1}</small>
                  <strong>{ui(w)}</strong>
                  <ArrowUpRight />
                </span>
                <span className="fit">{ui(demos[w].fit)}</span>
                <Diagram demo={demos[w]} phase={phase} />
                <span className="methodCaption">
                  <span>{phase + 1}/4</span>
                  {ui(demos[w].steps[phase])}
                </span>
              </button>
            ))}
          </div>
          <div className="methodFooter">
            <small>{ui("Examples only · No AI calls")}</small>
            <button className="textbtn" onClick={settings}>
              {ui("Settings")} <CaretRight />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
