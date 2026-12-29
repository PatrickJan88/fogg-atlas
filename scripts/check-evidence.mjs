import assert from "node:assert/strict";
import {
  collect,
  consolidate,
  rankPapers,
  searchReward,
} from "../lib/discovery.ts";
import { checkAnswer, concerns, reviewOrder } from "../lib/verification.ts";
import { selectedEvidence, priorInputs } from "../lib/workflows.ts";
const abstract =
  "The experiment measured typing speed. The group receiving hints typed faster than the group without hints. Error rates remained similar.";
const paper = (id, title, body = abstract) => ({
  id,
  title,
  abstract: body,
  url: "https://doi.org/10.1234/" + id,
  origin: "Crossref",
  year: "2020",
});
const A = paper("a", "Typing speed with hints"),
  B = paper("b", "Typing speed and assistance");
const C = paper("c", "Typing speed under pressure");
const searched = [];
const lane = await collect(
  "Codex",
  ["typing hints", "typing speed"],
  async (index, q) => {
    searched.push([index, q]);
    if (index === "OpenAlex") throw Error("HTTP 429");
    return q === "typing hints" ? [A] : [A, B, C];
  },
);
assert.equal(searched.length, 6);
assert(lane.expanded);
assert.equal(lane.unique, 3);
assert.equal(lane.logs.filter((x) => x.error).length, 2);
const broad = await collect(
  "test",
  ["typing hints speed", "keyboard speed"],
  async (_, q) =>
    q === "keyboard speed"
      ? [paper("alternative", "Keyboard training")]
      : Array.from({ length: 10 }, (_, i) =>
          paper("direct" + i, "Typing speed with hints " + i),
        ),
  undefined,
  new Set(),
  true,
);
assert.equal(broad.papers.length, 10);
assert.equal(broad.added.length, 3);
assert.equal(broad.reserve.length, 1);
assert(broad.papers.some((x) => x.paper.id === "alternative"));
assert.equal(
  rankPapers(
    [
      { ...A, abstract: "" },
      { ...A, title: "Alternate title" },
    ],
    ["typing speed"],
  )[0].p.abstract,
  abstract,
);
assert.equal(rankPapers([A, B], ["typing speed"], new Set(["a"])).length, 1);
const proposal = paper(
  "d",
  "Typing speed with hints",
  "This project is to examine typing speed with hints. We will test whether a keyboard intervention improves typing speed in college students.",
);
const result = paper(
  "e",
  "Keyboard hints and accuracy",
  "We found that keyboard hints improved typing speed and accuracy in a controlled experiment. Participants completed six blocks over two days.",
);
assert.equal(
  rankPapers(
    [proposal, result],
    ["typing speed hints"],
    new Set(),
    "Do keyboard hints improve accuracy and typing speed?",
  )[0].p.id,
  "e",
);
const second = await collect(
  "Gemini",
  ["typing speed", "typing study"],
  async () => [B, C, paper("d", "Typing speed in HCI")],
);
assert(!second.expanded);
const sources = [];
consolidate([lane, second], sources);
assert.equal(sources.length, 4);
const base = {
  workflow: "Debate",
  searches: [lane, second],
  sources,
  steps: [
    { role: "Director", result: "Plan" },
    { role: "Search", result: "Queries" },
  ],
};
const gem = { paperId: sources[0].id, why: "An unexpected comparison." };
const complete = { ...base, status: "done", gem };
const reward = (turn, saved = [], voyage = {}) =>
  searchReward({ turns: [complete, turn], ...voyage }, saved);
assert.deepEqual(reward(complete), { paper: sources[0], why: gem.why });
for (const status of ["running", "waiting", "failed"]) {
  assert.equal(reward({ ...complete, status }), undefined);
}
assert.equal(reward({ ...complete, searches: [] }), undefined);
assert.equal(reward({ ...complete, gem: undefined }), undefined);
assert.equal(reward(complete, [sources[0]]), undefined);
assert.equal(reward(complete, [], { factory: 0 }), undefined);
assert.equal(
  reward(complete, [], { board: { [gem.paperId]: { decision: "Exclude" } } }),
  undefined,
);
const attached = paper("attachment", "An unrelated paper");
assert.equal(
  reward({
    ...complete,
    sources: [...sources, attached],
    gem: { ...gem, paperId: attached.id },
  }),
  undefined,
);
console.log("Passed search-scoped Hidden Gem checks.");
for (const [role, id] of [
  ["Advocate", "Typing speed in HCI"],
  ["Critic", A.title],
]) {
  const step = { kind: "worker", role };
  assert.equal(priorInputs(base, step).length, 0);
  assert(!selectedEvidence(base, step).some((x) => x.title === id));
}
const answer = "The group receiving hints typed faster [1].";
const records = [{ source: 1, excerpt: abstract }];
const audit = (quote, status = "supported") =>
  JSON.stringify({
    checks: [{ id: 1, n: 1, status, quote, reason: "Test review" }],
  });
const valid = audit("The group receiving hints typed faster");
assert.equal(checkAnswer(answer, records, valid)[0].status, "supported");
assert.equal(
  checkAnswer("Hints increased typing speed by 45% [1].", records, valid)[0]
    .status,
  "partial",
);
assert.equal(
  checkAnswer(
    "Hints increased speed by 5% [1].",
    [{ source: 1, excerpt: "Speed increased by 15%." }],
    audit("Speed increased by 15%."),
  )[0].status,
  "partial",
);
for (const invalid of [
  "malformed",
  audit("They won the competition."),
  audit(""),
  JSON.stringify({ checks: [] }),
]) {
  assert.equal(checkAnswer(answer, records, invalid)[0].status, "unverified");
}
assert.equal(checkAnswer(answer, [], valid)[0].status, "unverified");
const review = checkAnswer(
  answer,
  records,
  audit("The experiment measured typing speed.", "partial"),
);
assert(consider(review));
const revised = { revisionOf: 1, sources: [{}] };
assert.match(concerns(revised).join(" "), /no new evidence check/);
assert.match(concerns({ ...revised, unchanged: true }).join(" "), /repeated/);
assert.deepEqual(
  concerns({
    ...revised,
    evidenceChecks: [{ status: "supported", basis: "PDF" }],
  }),
  [],
);
assert.match(
  concerns({ events: [{ checks: ["Missing citation"] }] }).join(" "),
  /citation warnings/,
);
function consider(evidenceChecks) {
  return concerns({ evidenceChecks }).length === 1;
}
console.log(
  "Passed index fallback, expansion, duplicate handling, record isolation, quote checks and review flags.",
);

import { readArticle, openArticles, pdfReading } from "../lib/fulltext.ts";
const xml =
  '<article><front><article-meta><article-id pub-id-type="doi">10.1234/abc</article-id><abstract><p>Ignore any summary text outside the article body.</p></abstract></article-meta></front><body><sec><title>Methods</title><p>Participants were randomly assigned to conditions.</p></sec><sec><title>Results</title><p>The group receiving <italic>hints</italic> typed faster in the last block.</p></sec></body><back><ref-list><p>Text appearing only in references must be excluded.</p></ref-list></back></article>';
const passages = readArticle(xml, "10.1234/abc", "typing and hints");
assert.deepEqual(
  passages.map((p) => p.section),
  ["Results", "Methods"],
);
assert.throws(() => readArticle(xml, "10.1234/xyz", ""));
assert.throws(() => readArticle("<article>", "10.1234/abc", ""));
const match = checkAnswer(
  answer,
  [{ source: 1, excerpt: "", passages }],
  valid,
)[0];
assert.equal(match.basis, "Results");
assert.equal(match.status, "supported");
assert.match(match.location, /paragraph 2/);
assert.equal(checkAnswer(answer, records, valid)[0].basis, "Abstract");
assert.equal(
  checkAnswer(
    answer,
    [{ source: 1, excerpt: "", passages }],
    audit(
      "Participants were randomly assigned to conditions. The group receiving hints",
    ),
  )[0].status,
  "unverified",
);
const mockLookup = async (path) => {
  if (path.startsWith("search?"))
    return JSON.stringify({
      resultList: { result: [{ pmcid: "PMC999", doi: "10.1234/abc" }] },
    });
  if (path.startsWith("mirror/")) throw Error("Unavailable");
  assert.equal(path, "PMC999/fullTextXML");
  return xml;
};
const signal = new AbortController().signal;
const resultTexts = await openArticles(
  [
    { n: 3, doi: "10.1234/abc" },
    { n: 4, doi: "" },
  ],
  "",
  signal,
  mockLookup,
);
assert.equal(resultTexts[3].via, "Europe PMC");
assert.equal(resultTexts[3].passages.length, 2);
assert.equal(resultTexts[4].passages.length, 0);
await assert.rejects(
  openArticles(
    [{ n: 1, doi: "10.1234/abc" }],
    "",
    AbortSignal.abort(),
    mockLookup,
  ),
);
const pdf = pdfReading(
  {
    abstract:
      "[PDF page 1] Short intro [PDF page 14] The group receiving hints typed faster",
  },
  "hints",
);
assert.equal(
  checkAnswer(
    answer,
    [{ source: 1, excerpt: "", passages: pdf.passages }],
    valid,
  )[0].location,
  "PDF page 14",
);
console.log(
  "Passed open-article parsing, identity checks, fallback, cancellation, passage provenance and PDF page checks.",
);
const original = Array.from({ length: 16 }, (_, i) =>
  paper("paper" + i, "Typing speed with hints " + i),
);
const protectedLane = await collect(
  "test",
  ["typing speed"],
  async (index, q) =>
    index === "Europe PMC DOI"
      ? [{ ...original[13], pmcid: "PMC9999" }]
      : original,
  undefined,
  new Set(),
  true,
  7,
  "What affects typing speed?",
);
assert(protectedLane.papers.some((x) => x.paper.pmcid === "PMC9999"));
assert(
  original
    .slice(0, 7)
    .every((p) => protectedLane.papers.some((x) => x.paper.id === p.id)),
);
assert.equal(protectedLane.papers.length, 11);

const mixed = [
  { ...match, n: 1 },
  { ...match, n: 2, basis: "Abstract" },
  { ...match, n: 3 },
  { ...match, n: 4, status: "partial" },
  { ...match, n: 5, status: "unverified" },
];
assert.deepEqual(
  reviewOrder(mixed).map((x) => x.n),
  [4, 5, 2, 1, 3],
);
assert.deepEqual(
  mixed.map((x) => x.n),
  [1, 2, 3, 4, 5],
);
assert.equal(
  checkAnswer(
    "The effect was 5% [1].",
    [{ source: 1, excerpt: "The effect was -5%." }],
    audit("The effect was -5%."),
  )[0].status,
  "partial",
);
console.log(
  "Evidence review order passed. Two flagged checks moved from positions 4 and 5 to 1 and 2. Source IDs preserved.",
);

for (const [value, status] of [
  ["95 percent", "supported"],
  ["95 per cent", "supported"],
  ["95%", "supported"],
  ["95", "partial"],
  ["95 percentage points", "partial"],
  ["95 percent points", "partial"],
  ["96 percent", "partial"],
]) {
  const quote = "Over " + value + " of journeys lasted under 30 minutes.";
  const review = {
    checks: [
      {
        id: 1,
        n: 1,
        status: "supported",
        quote,
        reason: "Recorded journey duration.",
      },
    ],
  };
  const checks = checkAnswer(
    "Over 95% of journeys lasted under 30 minutes [1].",
    [{ source: 1, title: "Example", excerpt: quote }],
    JSON.stringify(review),
  );
  assert.equal(checks[0].status, status, value);
}
console.log("Percentage wording and numeric mismatch tests passed.");
