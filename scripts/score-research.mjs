// Read-only, local evaluation. Never import the reference set into the application.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { claims } from "../lib/verification.ts";
import { doi } from "../lib/discovery.ts";
const [file, ...ids] = process.argv.slice(2);
if (!file || !ids.length)
  throw Error(
    "Provide a reference JSON file and one or more completed task IDs.",
  );
const bytes = readFileSync(file);
const spec = JSON.parse(bytes);
const gold = [...new Set(spec.ids.map((x) => x.toLowerCase()))];
if (
  !gold.length ||
  gold.length !== spec.ids.length ||
  gold.some((x) => !/^10\.\d{4,9}\/\S+$/.test(x))
)
  throw Error("Expected distinct DOI strings.");
const db = new DatabaseSync(".atlas/local.sqlite", { readOnly: true });
const tidy = (s) => s.replace(/\s+/g, " ").trim();
const cited = (step, n) =>
  claims(step?.result || "").some((c) => c.refs.includes(n));
const score = (id) => {
  const row = db
    .prepare("select data from records where id=? and kind='voyage'")
    .get(id);
  const t = JSON.parse(row.data).turns.find(
    (x) => x.question === spec.question && x.status === "done",
  );
  if (!t?.searches?.length || !t.evidenceChecks)
    throw Error(
      "Expected a completed, checked search with the exact benchmark question.",
    );
  const judge = t.steps.find((s) => s.kind === "judge");
  const checks = t.evidenceChecks.map(
    ({ n, status, basis, location, quote, reason, line }) => {
      const paper = t.sources[n - 1],
        passages = t.readings?.[n]?.passages ?? [];
      const match =
        !!quote &&
        (basis === "Abstract"
          ? tidy(paper.abstract.slice(0, 2400)).includes(quote)
          : passages.some(
              (p) =>
                p.location === location &&
                p.section === basis &&
                tidy(p.text).includes(quote),
            ));
      return { n, status, basis, location, line, reason, match };
    },
  );
  const starts = t.events.filter((e) => e.type === "start");
  const reference = gold.map((key) => {
    const n = 1 + t.sources.findIndex((p) => doi(p) === key);
    const lanes = t.searches.map((l, i) => {
      const opening = t.steps.filter((s) => s.kind === "worker")[i];
      const seen = l.logs.filter(
        (g) => !g.index.endsWith(" DOI") && g.hits.includes(key),
      );
      return {
        agent: l.agent,
        raw: seen.map((g) => ({
          index: g.index,
          term: g.query,
          position: g.hits.indexOf(key) + 1,
        })),
        retained: l.papers.some((x) => doi(x.paper) === key),
        citedInOpening: !!n && cited(opening, n),
      };
    });
    return {
      doi: key,
      n: n || null,
      lanes,
      cited: !!n && cited(judge, n),
      fullText: !!t.readings?.[n]?.passages.length,
      resultsMatch:
        !!n &&
        checks.some(
          (x) =>
            x.n === n &&
            x.basis === "Results" &&
            x.status === "supported" &&
            x.match,
        ),
    };
  });
  const count = (f) => reference.filter(f).length;
  return {
    id,
    started: new Date(t.time).toISOString(),
    durationSeconds: Math.round((t.events.at(-1).at - t.time) / 1000),
    byAgent: t.searches.map((l, i) => ({
      agent: l.agent,
      queries: l.logs
        .filter((g) => !g.index.endsWith(" DOI"))
        .map((g) => ({
          query: g.query,
          index: g.index,
          hits: g.hits.length,
          error: g.error,
        })),
      candidates: l.unique,
      shortlist: l.papers.length,
      raw: count((x) => x.lanes[i].raw.length),
      retained: count((x) => x.lanes[i].retained),
      opening: count((x) => x.lanes[i].citedInOpening),
    })),
    metrics: {
      total: gold.length,
      raw: count((x) => x.lanes.some((l) => l.raw.length)),
      retained: count((x) => x.n),
      cited: count((x) => x.cited),
      fullText: count((x) => x.fullText),
      resultsMatch: count((x) => x.resultsMatch),
    },
    reference,
    stages: starts.map(({ provider, step, from, records }) => ({
      provider,
      step,
      from,
      records,
    })),
    interventions: t.events
      .filter((e) => e.type === "control")
      .map(({ detail, guidance }) => ({ detail, guidance })),
    sources: t.sources.map((p, i) => ({
      n: i + 1,
      title: p.title,
      url: p.url,
      via: t.readings?.[i + 1]?.via,
      pmcid: t.readings?.[i + 1]?.pmcid,
      passages: t.readings?.[i + 1]?.passages.length,
      issue: t.readings?.[i + 1]?.issue,
    })),
    checks,
  };
};
console.log(
  JSON.stringify(
    {
      referenceHash: createHash("sha256").update(bytes).digest("hex"),
      runs: ids.map(score),
    },
    null,
    2,
  ),
);
db.close();
