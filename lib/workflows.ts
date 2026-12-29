export const failures = {
  SOURCE: "Locate the supporting passage or remove the claim.",
  UNITS: "Check the units and recompute an example.",
  ASSUMPTION: "Identify unmeasured inputs and test a counterexample.",
  SCOPE: "Address the original question within the approved scope.",
  FORMAT: "Return a checkable deliverable in the required format.",
};
export function repair(note: string) {
  const issue = note.match(
    /^DEFECT:\s*(SOURCE|UNITS|ASSUMPTION|SCOPE|FORMAT)\s+([^\n]+)/im,
  );
  if (!issue) return;
  const code = issue[1].toUpperCase() as keyof typeof failures;
  return {
    code,
    detail: issue[2].trim().slice(0, 320),
    action: failures[code],
  };
}

import type { Step, Turn, Workflow, Role } from "./model";

export const purpose: Record<Workflow, string> = {
  Orchestrator:
    "Specialists work independently. The director checks the combined evidence.",
  "Maker-checker":
    "A specialist prepares a proposal. A critic checks it against a rubric for up to three rounds.",
  "Map-reduce":
    "Two readers screen separate sets of sources. The director merges and deduplicates their findings.",
  Handoff:
    "Each specialist selects the next role. The chain stops after three specialist turns.",
  "Shared board":
    "The crew records evidence and open questions on one board. Later roles update it as findings change.",
  Debate:
    "An advocate and critic form independent cases, then respond to each other. The director weighs the evidence.",
};
export function chooseFlow(
  t: Turn,
  suggested?: Workflow,
  factory?: number,
): Workflow {
  if (factory !== undefined)
    return (
      ["Orchestrator", "Maker-checker", "Shared board", "Debate"] as const
    )[factory];
  const q = t.question;
  if (
    t.target === "Advocate" ||
    /\bdebate\b|argue both|pros and cons|辩论/i.test(q)
  )
    return "Debate";

  if (
    /shared board|evidence board|contradictions|track conflicting|investigat.*conflict|证据板/i.test(
      q,
    )
  )
    return "Shared board";
  if (/hand.?off|pass (it )?to|triage|依次/i.test(q)) return "Handoff";
  if (wantsReview.test(q)) return "Maker-checker";
  if (
    wantsScreening.test(q) ||
    (t.sources.length >= 4 && (!suggested || suggested === "Orchestrator"))
  )
    return "Map-reduce";
  return suggested ?? "Orchestrator";
}
const check =
  "Check the draft for unsupported claims, traceable citations, sampling and measurement validity, missing evidence, and alignment with the researcher's request. Identify necessary revisions.";
const splitTask =
  "Screen your assigned records with the same rubric. For each, report relevance, study design, sample, and evidenced outcome or missing information. Keep original source numbers.";
const agents: Role[] = [
  "Librarian",
  "Methodologist",
  "Theorist",
  "Advocate",
  "Critic",
];
export function schedule(
  t: Turn,
  team: Role[],
  descriptions: Record<Role, string>,
  workshop = false,
) {
  const add = (
    role: Role,
    kind: Step["kind"],
    task: string,
    opts: Partial<Step> = {},
  ) => t.steps.push({ role, kind, task, ...opts });
  const lead =
    team.find((r) => r !== "Director" && r !== "Critic") ?? "Methodologist";
  const crew = Array.from(new Set(team.filter((r) => r !== "Director"))).slice(
    0,
    2,
  );
  const flow = t.workflow ?? "Orchestrator";
  let verdict =
    "Combine the assessments. Resolve disagreements using evidence and explain any remaining uncertainty.";
  switch (flow) {
    case "Maker-checker":
      add(
        lead,
        "maker",
        "Prepare the requested analysis or review. Give the supporting evidence and flag every important assumption.",
        { round: 1 },
      );
      add("Critic", "checker", check, { round: 1 });
      verdict =
        "Use the latest draft and checks. State whether the checker passed it. Surface any unresolved defects and do not claim approval.";
      break;
    case "Map-reduce":
      for (let batch = 0; batch < 2; batch++)
        add("Librarian", "map", splitTask, { batch });
      add(
        "Critic",
        "worker",
        "Audit both batches for duplicate papers, missed exclusions and unsupported claims against the source records.",
      );
      verdict =
        "Merge the batches, remove duplicate studies, retain original citation numbers and summarize inclusion criteria and gaps.";
      break;
    case "Debate":
      add(
        "Advocate",
        "worker",
        "Make the strongest evidence-based case for the claim, including limits.",
      );
      add(
        "Critic",
        "worker",
        "Independently make the strongest evidence-based counterargument. Identify confounds and alternative explanations.",
      );
      for (const role of ["Advocate", "Critic"] as const)
        add(
          role,
          "reply",
          "Respond to the opposing opening argument. Address its strongest evidence, concede what holds up and identify one unresolved disagreement. Limit the response to 90 words.",
          { round: 2 },
        );
      verdict =
        "Judge the arguments on evidence quality, directness, validity and relevance. Explain which claims hold up or where the evidence is inconclusive.";
      break;
    case "Handoff":
      add(
        team[0] ?? "Librarian",
        "handoff",
        "Triage the request. Complete your specialty and pass the unresolved question to the most relevant specialist.",
        { round: 1 },
      );
      break;
    case "Shared board":
      t.findings = [];
      for (const role of Array.from(
        new Set(workshop ? crew : [lead, ...crew, "Critic" as Role]),
      )) {
        add(
          role,
          "board",
          descriptions[role] +
            " Read the dated shared findings. Check each note against the actual numbered evidence before acting. Treat missing citations as unresolved. Update one gap or conflict and post a concise note with source numbers and the next open question.",
        );
      }
      verdict =
        "Use the shared findings to distinguish corroborated claims, conflicting results and open questions.";
      break;
    default:
      if (!crew.length) crew.push("Librarian");
      if (t.reviewer && !crew.includes("Critic")) crew.push("Critic");
      // The simulator critic needs the actual proposal, even when listed first.
      if (t.buildStudy && crew.includes("Critic")) {
        crew.splice(crew.indexOf("Critic"), 1);
        crew.push("Critic");
      }
      for (const role of crew)
        add(
          role,
          "worker",
          descriptions[role] +
            " Return a short independent summary with citations and uncertainties.",
        );
  }
  if (t.buildStudy) {
    const critical =
      "Challenge the baseline, units and confounds. Give a counterexample and name one assumption for the researcher to check. Flag claims that require people or real measurements.";
    const critic = t.steps.find((s) => s.role === "Critic");
    if (critic) critic.task += " " + critical;
    else add("Critic", "worker", critical);
    if (flow === "Orchestrator") {
      const reviewer = t.steps.find(
        (s) => s.role === "Critic" && s.kind === "worker",
      );
      if (reviewer)
        reviewer.task +=
          " Review the actual specialist proposal in the notes. Recalculate one example from its inputs and check an edge case. If the formula or inputs are missing, say what cannot be checked.";
    }
    verdict =
      "Check the proposed model against the critique. Return a testable comparison or explain what is missing.";
  }
  if (t.audit)
    add(
      "Critic",
      "audit",
      "Independently check the strongest claims against the excerpts. List unsupported claims and evidence gaps.",
      { provider: t.audit },
    );
  add(
    "Director",
    "judge",
    verdict +
      " End with a proposed next action and a specific decision for human review.",
  );
}
export function protocol(step: Step) {
  if (step.kind === "checker")
    return " For a failed check give the most important specific defect on one line: DEFECT: CODE detail. Use SOURCE, UNITS, ASSUMPTION, SCOPE or FORMAT for CODE and retain the same line if unchanged. End with a separate line exactly CHECK: PASS or CHECK: REVISE.";
  if (step.kind === "handoff" && (step.round ?? 1) < 3)
    return " End with NEXT: followed by a single role from Librarian, Theorist, Methodologist, Advocate, Critic or END. Do not select yourself.";
  return "";
}
export function afterStep(t: Turn, s: Step) {
  s.completedAt = Date.now();
  const at = t.steps.indexOf(s) + 1;
  const round = s.round ?? 1;
  if (s.kind === "board") {
    const note = s.result?.slice(0, 2200) ?? "";
    const records = [
      ...new Set(
        [...note.matchAll(/\[(\d+(?:,\s*\d+)*)\](?!\()/g)].flatMap((m) =>
          m[1].split(",").map(Number),
        ),
      ),
    ].filter((n) => n > 0 && !!t.sources[n - 1]);
    (t.findings ??= []).push({
      role: s.role,
      note,
      at: s.completedAt,
      source: [s.provider, s.role].filter(Boolean).join(" · "),
      records,
    });
  }
  if (s.kind === "checker") {
    const passed = /CHECK:\s*PASS\s*$/i.test(s.result ?? "");
    const defect = repair(s.result || "");
    const previous = t.steps
      .slice(0, at - 1)
      .filter((a) => a.kind === "checker")
      .at(-1);
    if (
      !passed &&
      defect &&
      previous &&
      JSON.stringify(repair(previous.result || "")) === JSON.stringify(defect)
    ) {
      t.stalled = true;
      (t.concerns ??= []).push(defect.detail + " " + defect.action);
      return;
    }
    if (!passed && round < 3) {
      const maker = t.steps.find((step) => step.kind === "maker")!;
      t.steps.splice(
        at,
        0,
        {
          role: maker.role,
          kind: "maker",
          round: round + 1,
          difficulty: maker.difficulty,
          deliverable: maker.deliverable,
          task:
            "Revise the latest draft using the checker’s specific feedback. Keep uncertainty explicit." +
            (defect ? " " + defect.action : "") +
            (maker.deliverable ? " Return " + maker.deliverable : ""),
        },
        { role: "Critic", kind: "checker", round: round + 1, task: check },
      );
    } else if (!passed)
      s.result +=
        "\n\nThree checks reached. Unresolved issues require human review.";
  }
  if (s.kind === "handoff") {
    const next = s.result?.match(/NEXT:\s*(\w+)\s*$/i)?.[1];
    const role = agents.find(
      (r) =>
        r.toLowerCase() === next?.toLowerCase() &&
        !t.steps.some((a) => a.kind === "handoff" && a.role === r),
    );
    if (role && round < 3)
      t.steps.splice(at, 0, {
        role,
        kind: "handoff",
        round: round + 1,
        task: "Continue from the previous handoff. Resolve the open issue within your specialty and identify what remains.",
      });
    else if (
      t.reviewer &&
      !t.steps.some(
        (a) => a.role === "Critic" && (t.buildStudy || a.kind === "handoff"),
      )
    )
      t.steps.splice(at, 0, {
        role: "Critic",
        kind: "worker",
        task: "Evaluate the handoff for missing evidence or overclaims.",
      });
  }
}
export function selectedEvidence(t: Turn, s: Step) {
  const lane =
    t.searches?.length === 2 && t.workflow === "Debate" && s.kind === "worker"
      ? t.searches[s.role === "Advocate" ? 0 : 1]
      : undefined;
  const own = new Map(lane?.papers.map((item) => [item.n, item.paper]));
  return t.sources
    .map((p, i) => own.get(i + 1) ?? p)
    .map((p, i) => ({
      source: i + 1,
      title: p.title,
      year: p.year,
      venue: p.venue,
      passages: t.readings?.[i + 1]?.passages.slice(
        0,
        s.kind === "verify" || s.kind === "judge"
          ? 9
          : s.kind === "reply"
            ? 2
            : 5,
      ),
      excerpt:
        (p.origin === "PDF" && t.readings?.[i + 1]?.passages.length
          ? "See supplied PDF pages"
          : p.abstract.slice(0, p.origin === "PDF" ? 10500 : 2400)) ||
        "Bibliographic record only",
    }))
    .filter(
      (_, i) =>
        (!lane || i < (t.access?.count ?? 0) || own.has(i + 1)) &&
        (s.kind !== "map" || i % 2 === s.batch),
    );
}
export function priorInputs(t: Turn, s: Step) {
  if (s.kind === "verify")
    return t.steps.filter((x) => x.kind === "judge" && x.result);
  if (
    t.workflow === "Debate" &&
    s.kind === "worker" &&
    t.searches?.length === 2
  )
    return [];
  const simulatorReview =
    t.buildStudy &&
    t.workflow === "Orchestrator" &&
    s.role === "Critic" &&
    s.kind === "worker";
  return t.steps.filter(
    (a, i) =>
      a.result &&
      (a === t.steps[0] ||
        a.kind === "delegation" ||
        a.role === "Search" ||
        (simulatorReview &&
          i < t.steps.indexOf(s) &&
          a.kind === "worker" &&
          a.role !== "Critic") ||
        s.kind === "judge" ||
        (s.kind === "reduce" && a.kind === "map") ||
        (s.kind !== "map" && a.kind === "reduce") ||
        (s.kind === "reply" && a.kind === "worker") ||
        (s.kind === "worker" &&
          t.workflow === "Handoff" &&
          a.kind === "handoff") ||
        s.kind === "audit" ||
        s.kind === "handoff" ||
        s.kind === "maker" ||
        s.kind === "checker" ||
        s.role === "Director" ||
        (t.workflow === "Map-reduce" && s.kind === "worker")),
  );
}
export function priorSteps(t: Turn, s: Step) {
  return priorInputs(t, s).map(
    (a) =>
      [
        a.role,
        a.kind === "delegation" &&
        t.rubric &&
        s.kind !== "judge" &&
        s.kind !== "handoff"
          ? "Review criteria · " + t.rubric
          : a.result,
        {
          at:
            a.completedAt ??
            t.events?.find(
              (e) => e.type === "result" && e.step === t.steps.indexOf(a),
            )?.at ??
            null,
          source: a.provider ?? a.role,
        },
      ] as const,
  );
}

// Plan bounded combinations. Retrieval can change the evidence count, so evaluate
// again immediately after search, before any specialist starts.
const wantsScreening =
  /map.reduce|screen (each|all|the|these)|extract .* (each|every)|逐篇|批量/i;
const wantsReview =
  /maker.checker|peer.review|rubric|checklist|revise and|critique my|审稿/i;
const fit: Record<Workflow, string> = {
  Orchestrator:
    "Independent perspectives help separate the parts of this question.",
  "Maker-checker": "A draft needs checking against explicit criteria.",
  "Map-reduce": "The records need screening under one rubric.",
  Handoff: "The next specialty depends on what the previous one finds.",
  "Shared board":
    "The crew needs to track gaps and conflicting evidence together.",
  Debate:
    "The claim needs opposing arguments and a judgment based on evidence.",
};
export function adaptPlan(t: Turn) {
  const flow = t.workflow;
  if (
    !flow ||
    t.lightweight ||
    t.steps.some((s) => s.result && s.kind && s.kind !== "delegation")
  )
    return;
  const methods: Workflow[] = [flow];
  const why = [fit[flow]];
  const first = t.steps.findIndex((s) => s.kind && s.kind !== "delegation");
  if (first < 0) return;
  const screening = wantsScreening.test(t.question);
  const separate =
    flow === "Debate" &&
    (t.searches?.length === 2 ||
      (!t.searches && t.queries?.length === 4 && t.reviewer));
  if (separate)
    why.unshift(
      "Each side screens its own search results before seeing the other side’s argument.",
    );
  if (
    !separate &&
    flow !== "Map-reduce" &&
    t.sources.length >= 2 &&
    (screening ||
      t.screenFirst ||
      (t.sources.length >= 4 &&
        (flow !== "Orchestrator" ||
          /compare|synthesi|systematic|literature review|对比|综述/i.test(
            t.question,
          ))))
  ) {
    if (!t.steps.some((s) => s.kind === "map")) {
      t.steps.splice(
        first,
        0,
        { role: "Librarian", kind: "map", batch: 0, task: splitTask },
        { role: "Librarian", kind: "map", batch: 1, task: splitTask },
        {
          role: "Librarian",
          kind: "reduce",
          task: "Merge both screening batches. Deduplicate studies, preserve citation numbers and list gaps. Give the next specialists a concise evidence summary.",
        },
      );
    }
    methods.unshift("Map-reduce");
    why.unshift(
      "First screen " +
        t.sources.length +
        " records in two batches and merge duplicates.",
    );
  }
  if (
    flow !== "Maker-checker" &&
    (wantsReview.test(t.question) || t.verifyDraft)
  ) {
    if (!t.steps.some((s) => s.kind === "maker")) {
      const end = t.steps.findIndex(
        (s) => s.kind === "judge" || s.kind === "audit",
      );
      if (end < 0) return;
      t.steps.splice(
        end,
        0,
        {
          role: "Methodologist",
          kind: "maker",
          round: 1,
          task: "Draft the requested review using the preceding work and the researcher's criteria.",
        },
        { role: "Critic", kind: "checker", round: 1, task: check },
      );
      t.steps.find((s) => s.kind === "judge")!.task +=
        " Report the latest checker verdict and unresolved defects.";
    }
    methods.push("Maker-checker");
    why.push("Finally check the draft against the requested criteria.");
  }
  if (
    t.external &&
    !t.steps.find((s) => s.role === "Search")?.result &&
    flow !== "Map-reduce" &&
    !separate &&
    !methods.includes("Map-reduce") &&
    (screening || t.screenFirst || flow !== "Orchestrator")
  )
    why.push(
      "If enough papers turn up, the crew may screen them in batches first.",
    );
  t.methods = methods;
  t.routeReason = why.join(" ");
}
export function methodLabel(t: Turn) {
  const wording: Record<Workflow, string> = {
    "Map-reduce": "Screen papers",
    Orchestrator: "Split the work",
    "Shared board": "Share findings",
    Handoff: "Pass between experts",
    Debate: "Debate",
    "Maker-checker": "Draft and check",
  };
  if (t.revisionOf) return "Revise answer";
  return (
    t.methods?.map((w) => wording[w]).join(" → ") ||
    (t.workflow ? wording[t.workflow] : "Planning")
  );
}

// Only the scheduler can create executable steps. PM output is limited to role
// briefs, the workflow recommendation and a rubric for the director.
export type Delegation = {
  screenFirst?: boolean;
  verifyDraft?: boolean;
  workflow: Workflow;
  assignments: {
    role: Exclude<Role, "Director">;
    task: string;
    difficulty?: Step["difficulty"];
    deliverable?: string;
  }[];
  criteria: string;
};

export function assignCrew(
  t: Turn,
  descriptions: Record<Role, string>,
  factory?: number,
  pm?: Delegation,
) {
  const brief = t.brief!;
  const workshop = factory !== undefined;
  const workflow = chooseFlow(t, pm?.workflow ?? t.workflow, factory);
  const candidates = pm?.assignments.map((a) => a.role) ?? [];
  const specialists =
    pm && !workshop && t.target === "Auto" ? candidates : brief.specialists;
  const draft: Turn = { ...t, steps: [], workflow };
  if (t.external && !workshop) {
    const queries = t.queries ?? [brief.query];
    draft.steps.push({
      role: "Search",
      task: queries.join("\n"),
      searchLabels:
        queries.length === 4
          ? [
              "Codex",
              "Codex · broader search",
              "Gemini",
              "Gemini · broader search",
            ]
          : queries.length === 2
            ? ["Codex", "Codex · broader search"]
            : undefined,
    });
  }
  schedule(draft, specialists, descriptions, workshop);
  const delegation = t.steps.find((s) => s.kind === "delegation");
  if (pm && delegation) {
    const lines = new Set<string>();
    for (const step of draft.steps) {
      if (
        step.role === "Search" ||
        step.kind === "audit" ||
        step.kind === "judge"
      )
        continue;
      if (step.kind === "reply") continue;
      const job = pm.assignments.find((a) => a.role === step.role);
      if (job) {
        step.difficulty = job.difficulty;
        step.deliverable = job.deliverable;
        step.task +=
          " " +
          job.task +
          (job.deliverable ? " Return " + job.deliverable : "");
      }
      lines.add(
        "- **" +
          step.role +
          "** · " +
          (job?.task || step.task) +
          (job?.deliverable ? " → " + job.deliverable : ""),
      );
    }
    if (
      !draft.steps.some((s) =>
        pm.assignments.some((a) => a.role === s.role && s.kind !== "audit"),
      )
    )
      throw Error(
        "Gemini returned no assignment for this workflow. Resume to retry or finish with Codex.",
      );
    t.rubric = pm.criteria;
    delegation.result = [
      "**Task assignments from Gemini**",
      ...lines,
      "",
      "**Review criteria** · " + pm.criteria,
    ].join("\n");
    delegation.provider = "Gemini";
  } else if (delegation) {
    delegation.role = "Director";
    delegation.provider = "Codex";
    delegation.task = "Use the Director’s original plan.";
    delegation.result = "Continuing with Codex only. " + purpose[workflow];
  }
  t.workflow = workflow;
  t.screenFirst = pm?.screenFirst ?? t.screenFirst;
  t.verifyDraft = pm?.verifyDraft ?? t.verifyDraft;
  t.findings = draft.findings;
  t.steps.push(...draft.steps);
  adaptPlan(t);
}

export function needsApproval(t: Turn, step: Step) {
  if (!t.steps.some((s) => !s.result)) return false;
  return (
    t.mode === "Step by step" ||
    (t.mode === "Review plan" &&
      step === (t.steps.find((s) => s.kind === "delegation") ?? t.steps[0]))
  );
}

// The PM can request more reasoning. It cannot downgrade protected decisions
// or authorize providers. These rules apply to planned and dynamically added steps.

export const levels = [
  "simple",
  "routine",
  "standard",
  "complex",
  "critical",
] as const;
export type Level = (typeof levels)[number];
const highStakes =
  /participant (?:risk|safety)|ethics (?:review|approval)|safety (?:assessment|ranking|decision)|clinical decision|informed consent|risk of harm|伦理审查|参与者风险|安全评估|知情同意/i;

// A planner may raise difficulty. It cannot lower the floor for a protected action.
export function difficulty(s: Step): Level {
  if (s.difficulty === "critical" || highStakes.test(s.task)) return "critical";
  if (
    s.role === "Director" ||
    s.kind === "delegation" ||
    ["verify", "checker", "reduce", "audit"].includes(s.kind ?? "") ||
    s.difficulty === "complex" ||
    /causal inference|causal identification|statistical validity|confound(?:s|ing adjustment)|meta.analysis|因果推断|统计效度/i.test(
      s.task,
    )
  )
    return "complex";
  if (s.kind === "map")
    return s.difficulty === "standard" ? "standard" : "routine";
  if (
    s.role === "Librarian" &&
    s.kind === "worker" &&
    (s.difficulty === "simple" || s.difficulty === "routine")
  )
    return s.difficulty;
  return "standard";
}

export function assignmentLevel(t: Turn, s: Step): Level {
  if (
    s.role === "Search" ||
    ((t.lightweight || t.abstractOnly) && s === t.steps[0] && !s.kind)
  )
    return "simple";
  if (s.kind === "judge") {
    if (
      t.steps.some((a) => a !== s && difficulty(a) === "critical") ||
      highStakes.test(t.question)
    )
      return "critical";
    if (
      !t.events?.some((e) => e.guidance) &&
      s.difficulty !== "critical" &&
      s.difficulty !== "complex"
    ) {
      if (t.lightweight) return "simple";
      if (t.abstractOnly) return "routine";
    }
  }
  return difficulty(s);
}
export function freeSpecialist(t: Turn, s: Step) {
  return !!(
    !["complex", "critical"].includes(difficulty(s)) &&
    t.freeCrew &&
    t.reviewer &&
    !["Director", "Head of PM", "Search"].includes(s.role) &&
    ["worker", "maker", "handoff", "board", "map", "reply"].includes(
      s.kind ?? "",
    )
  );
}
export function decisionBeforeSynthesis(t: Turn) {
  const next = t.steps.find((s) => !s.result);
  if (!next || next.kind !== "judge") return;
  if (t.stalled)
    return "The same issue remains after revision. What should the Director change or leave unresolved?";
  if (
    t.steps.some(
      (s) =>
        s.kind === "checker" &&
        s.round === 3 &&
        !/CHECK:\s*PASS\s*$/i.test(s.result || ""),
    )
  )
    return "Three checks left unresolved issues. How should the Director handle them?";
  if (assignmentLevel(t, next) === "critical")
    return "This decision needs your judgment. What limits should the Director apply?";
}
