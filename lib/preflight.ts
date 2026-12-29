import { createHash, randomBytes } from "node:crypto";
import type { Paper, Turn, Voyage } from "./model";

export type Prompt =
  | {
      kind: "goal";
      question: string;
      choices: string[];
      original: string;
      missingTopic: boolean;
      studyDetail?: string;
    }
  | {
      kind: "permission";
      token: string;
      title: string;
      items: string[];
      detail: string;
      allow: string;
    };

export function blockSecrets(text: string) {
  if (
    /(?:\b(?:sk-|xai-|mstrl_|ghp_|AIza)[A-Za-z0-9_-]{18,}|-----BEGIN [\w ]*PRIVATE KEY-----|(?:password|api[ _-]?key|access[ _-]?token)\s*(?:is|[=:])\s*\S{6,})/i.test(
      text,
    )
  )
    throw Error(
      "This looks like a password or access key. Remove it before continuing.",
    );
}

export function sensitive(text: string) {
  return /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[\s().-]*){10}|\b\d{3}-\d{2}-\d{4}\b|\b\d{1,5} [\w ]{1,36} (street|st|avenue|ave|road|rd|lane|ln)\b|(?:\/Users\/|\/home\/|[a-z]:\\Users\\)|\b(private|confidential|identifiable|unpublished|sensitive|personal data|medical records?|patient data|raw data|interview (?:notes|transcripts?)|consent forms?|(?:my|our|these|attached) (?:interview notes|files?|documents?|draft|data(?:set)?|notes|participants?|transcripts?|interviews?|diary)|(?:participant|student|patient) (?:name|id|number|#?\d+)|my (?:name is|address|phone number))\b|隐私|机密|我的文件|访谈记录|未发表|身份证|受访者编号/i.test(
    text,
  );
}

export function needsMaterial(question: string) {
  return (
    !/[:：\n]\s*\S.{4}/u.test(question) &&
    /(?:\/Users\/|\/home\/|[a-z]:\\Users\\|\b(?:read|open|scan|search|check|review|summari[sz]e|use|compare|analy[sz]e) (?:my |the |our |these )?(?:local |attached )?(?:files?|folder|desktop|downloads|pdfs?|documents?|zotero library|interview (?:notes|transcripts?)|transcripts?|unpublished draft)\b)/i.test(
      question,
    )
  );
}

export function missingText(question: string, sources: Paper[]) {
  // Bibliographic tasks can be completed using metadata alone.
  if (
    /^(?:please )?(?:format|sort|export|deduplicate|cite)\b|^(?:who (?:wrote|authored)|(?:when|where) was .*published|what (?:is|are) (?:the )?(?:doi|authors?|title|publication year))\b/i.test(
      question.trim(),
    )
  )
    return -1;
  return sources.findIndex(
    (p) =>
      !p.abstract.replace(/\[PDF page \d+\]/gi, "").trim() ||
      /^(?:no abstract(?: available)?|abstract unavailable|bibliographic record only|n\/a)[. ]*$/i.test(
        p.abstract.trim(),
      ),
  );
}

export function clarify(
  original: string,
  hasContext: boolean,
  templates: string[],
): Prompt | undefined {
  const q = original
    .trim()
    .replace(/[.?!。？！]+$/, "")
    .trim();
  const template = templates.some((x) => x.trim() === q);
  const missing =
    !q ||
    template ||
    (q.length < 120 &&
      q
        .split(/\s+/)
        .every((word) =>
          /^(?:please|can|you|could|i|want|need|help|with|my|a|the|some|do|to|start|find|research|papers?|studies|study|topic|project|review|literature|design|analy[sz]e|compare|summari[zs]e|this|it|that|something|help|me|about|on|hi|hello|more|tell|anything|write|for|and|explain)$/i.test(
            word,
          ),
        ));
  const vague =
    !q.includes(" — ") &&
    !/^(?:can you |please )?help me (?:with )?(?:find|compare|analy[sz]e|design|summari[zs]e|review) /i.test(
      q,
    ) &&
    /\b(?:not sure (?:what|whether|how) to|you decide|do something|whatever you think|help me (?:with|research)|what should i (?:do|research)|figure it out for me)\b|^帮我研究|^做研究|^我不确定/i.test(
      q,
    );
  const shortTopic =
    !hasContext &&
    q.length < 85 &&
    (!/[?？]/.test(original) || !q.includes(" ")) &&
    !/\b(?:what|why|which|how|when|who|where|is|can|does|do|did|are|should|could|would|simplify|show|give|explain|design|compare|contrast|find|locate|search|list|explore|identify|assess|debate|rewrite|translate|shorten|proofread|revise|review|check|test|rank|define|propose|suggest|screen|plan|analy[sz]e|evaluate|summari[zs]e|outline|track|draft|write|investigate|describe|critique|extract|brainstorm|map|format|synthesi[zs]e|papers|studies|literature|focus|measure|audit|recommend)\b|[\u3400-\u9fff]/i.test(
      q,
    );
  if (
    !template &&
    !(missing && !hasContext) &&
    !vague &&
    !shortTopic &&
    !(hasContext && /^(?:help|help me|do it|this|research)$/i.test(q))
  )
    return;
  return {
    kind: "goal",
    original,
    missingTopic: template || (!hasContext && missing),
    question: template ? "Choose a topic" : "Choose a goal",
    choices: template
      ? []
      : hasContext
        ? [
            "Summarize the main findings",
            "Check the evidence",
            "Compare the methods",
          ]
        : ["Find papers", "Explain a topic", "Design a study"],
  };
}

// The browser receives a random reference. Only hashes remain in memory,
// and a response works once for the exact request and saved context.
const grants = new Map<string, { hash: string; until: number }>();
function hash(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
type RequestInfo = {
  permission?: string;
  action: string;
  notes: string;
  q: string;
  privateInput?: boolean;
};
function confirm(
  d: RequestInfo,
  scope: unknown,
  info: Omit<Extract<Prompt, { kind: "permission" }>, "kind" | "token">,
): Prompt | undefined {
  const { permission, ...request } = d;
  const now = Date.now();
  for (const [key, value] of grants) if (value.until <= now) grants.delete(key);
  const fingerprint = hash([request, scope]);
  if (permission) {
    const issued = grants.get(permission);
    grants.delete(permission);
    if (issued?.hash === fingerprint) return;
    throw Error(
      "Permission expired or the task changed. Please try again and review the new request.",
    );
  }
  if (grants.size >= 256) grants.delete(grants.keys().next().value!);
  const token = randomBytes(24).toString("hex");
  grants.set(token, { hash: fingerprint, until: now + 5 * 60_000 });
  return { kind: "permission", token, ...info };
}
export function abstractPermission(
  source: Paper,
  term: string,
  permission?: string,
) {
  blockSecrets(term);
  return confirm(
    { action: "findText", notes: "", q: term, permission },
    source,
    {
      title: "Find the abstract?",
      items: [term],
      detail:
        "Send only this DOI or title to Crossref, OpenAlex and Europe PMC.",
      allow: "Search online once",
    },
  );
}
export function acceptLimits(d: RequestInfo, t: Turn) {
  if (t.accepted || !t.concerns?.length) return;
  const item = t.evidenceChecks?.find((x) => x.status !== "supported");
  const source = item && t.sources[item.n - 1];
  const items = [...t.concerns];
  if (item) {
    if (item.line !== "Answer") items.push("“" + item.line + "”");
    if (source)
      items.push(
        "[" +
          item.n +
          "] " +
          source.title +
          (item.location ? " · " + item.location : ""),
      );
    if (item.reason) items.push(item.reason);
  }
  return confirm(d, [t.time, t.events?.length, items], {
    title: "Accept with limits?",
    items,
    detail: "This records your decision. The evidence stays flagged.",
    allow: "Accept with limits",
  });
}
export function lookupPermission(d: RequestInfo, owner = "local") {
  blockSecrets(d.q);
  if (d.action === "zotero")
    return confirm(d, owner, {
      title: "Read from Zotero?",
      items: [d.q ? "Search for “" + d.q + "”" : "Load a page of records"],
      detail:
        "Read titles, authors, dates, links and abstracts from Zotero on this computer. No PDFs or AI services are involved. This applies to one page of results.",
      allow: "Read this page",
    });
  if (sensitive(d.q))
    return confirm(d, owner, {
      title: "Send this search online?",
      items: [d.q],
      detail:
        "Your search may include personal details. Search terms go to Crossref, OpenAlex and Europe PMC. You can go back and remove identifying details.",
      allow: "Send search once",
    });
}
export function authorize(
  d: RequestInfo,
  v: Voyage,
  t: Turn,
  paid?: { label: string; token: string; role: string },
) {
  const fresh = d.action === "start" || d.action === "revise";
  const previous = (fresh ? v.turns : v.turns.slice(0, -1)).slice(-3);
  const board = Object.entries(v.board ?? {}).filter(
    ([, entry]) => entry.decision === "Include",
  );
  const inputs = fresh
    ? t.sources
    : t.sources.slice(0, t.access?.count ?? t.sources.length);
  const guidance = [
    ...(t.events ?? []).map((e) => e.guidance).filter(Boolean),
    ...(!fresh && d.notes.trim() ? [d.notes.trim()] : []),
  ].filter((x) => sensitive(x!));
  const history = previous.map((r) => [
    r.question,
    r.steps.filter((s) => s.result && s.kind !== "verify").at(-1)?.result,
  ]);
  const isPrivate =
    d.privateInput ||
    t.access?.private ||
    sensitive(t.question) ||
    guidance.length > 0 ||
    inputs.some(
      (p) => !["OpenAlex", "Crossref", "Europe PMC"].includes(p.origin),
    ) ||
    v.notes.trim() ||
    board.length ||
    previous.some(
      (r) =>
        r.access?.private ||
        r.sources.some((p) => ["PDF", "Zotero"].includes(p.origin)),
    ) ||
    history.some((pair) => pair.some((x) => x && sensitive(x)));
  blockSecrets(
    [
      t.question,
      d.notes,
      v.notes,
      JSON.stringify(board),
      JSON.stringify(history),
      ...inputs.map((p) => p.title + "\n" + p.abstract),
    ].join("\n"),
  );
  const scope = hash([
    v.notes,
    board,
    inputs,
    history,
    guidance,
    t.question,
    !!isPrivate,
    !!t.freeCrew,
  ]);
  if (isPrivate) {
    t.external = false;
    for (const step of t.steps)
      if (step.role === "Search" && !step.result)
        step.result = "Online search disabled to protect private information.";
  }
  if (paid) {
    const ask = confirm(d, [v.id, t.time, t.events?.length, scope, paid], {
      title: "Approve one paid request?",
      items: [
        paid.label + " · " + paid.role,
        t.steps.find((s) => !s.result)?.task || t.question,
      ],
      detail:
        "This provider may charge you. It will receive the question, relevant excerpts, notes and crew replies. No automatic retries.",
      allow: "Approve one request",
    });
    if (!ask) t.access = { scope, count: inputs.length, private: !!isPrivate };
    return ask;
  }
  if (!isPrivate && !inputs.length && !t.freeCrew) {
    t.access = { scope, count: 0, private: false };
    return;
  }
  if (t.access?.scope === scope) return;
  const ask = confirm(
    d,
    [
      fresh ? null : t.time,
      v.updated && v.turns.length ? v.updated : null,
      scope,
    ],
    {
      title: "Share with the crew?",
      items: [
        "Your request · “" + t.question + "”",
        ...(t.freeCrew
          ? [
              "OpenRouter and its free model providers may see your question, guidance, notes, excerpts and team replies. One other free model may retry each failed step. No paid fallback.",
            ]
          : []),
        ...(guidance.length ? ["Additional guidance in this task"] : []),
        ...inputs.map((p) => p.origin + " · " + p.title),
        ...(previous.length
          ? ["Earlier questions and answers in this task"]
          : []),
        ...(v.notes.trim() ? ["Your saved task notes"] : []),
        ...(board.length ? ["Your included paper assessments"] : []),
      ],
      detail:
        (t.reviewer ? "Codex and Gemini" : "Codex") +
        " may receive these items" +
        (inputs.length ? ", including excerpts" : "") +
        "." +
        (t.audit ? " A local reviewer may also check excerpts." : "") +
        " Saved on this computer. " +
        (t.external
          ? "Search terms may go to Crossref, OpenAlex and Europe PMC."
          : "Online paper search is off.") +
        " Remove identifying details if needed.",
      allow: "Allow for this request",
    },
  );
  if (ask) return ask;
  t.access = { scope, count: inputs.length, private: !!isPrivate };
}
