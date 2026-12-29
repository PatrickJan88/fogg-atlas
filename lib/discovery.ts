import type { Paper, SearchLane, SearchLog, Turn, Voyage } from "./model";

export type Lookup = (
  index: string,
  query: string,
  signal?: AbortSignal,
) => Promise<Paper[]>;
const indexes = ["Crossref", "OpenAlex", "Europe PMC"];
export function doi(p: Paper) {
  return (
    p.url
      .match(/^https?:\/\/(?:dx\.)?doi\.org\/(10\.\d{4,9}\/.+)$/i)?.[1]
      ?.toLowerCase()
      .trim() || ""
  );
}
const title = (p: Paper) =>
  p.title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
export const key = (p: Paper) => doi(p) || title(p);
export function same(a: Paper, b: Paper) {
  if (doi(a) && doi(a) === doi(b)) return true;
  return (
    title(a) === title(b) &&
    (!doi(a) || !doi(b) || !a.year || !b.year || a.year === b.year)
  );
}
function combine(a: Paper, b: Paper) {
  const rich = b.abstract.length > a.abstract.length ? b : a;
  return {
    ...rich,
    pmcid: a.pmcid ?? b.pmcid,
    id: a.id,
    url: doi(a) ? a.url : doi(b) ? b.url : rich.url,
    year: rich.year || a.year || b.year,
  };
}
const words = (s: string) =>
  Array.from(
    new Set(
      (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
        .filter(
          (w) =>
            w.length > 2 &&
            !/^(and|for|the|not|does|with|without|effect|effects|study|studies|research|experiment|experimental|using|impact|human|how|from|are|has|can|that|performance|behavioral|controlled)$/.test(
              w,
            ),
        )
        .map((w) => w.replace(/ies$/, "y").replace(/s$/, "").slice(0, 7)),
    ),
  );
const boilerplate =
  /^(supplement(?:al|ary)?\b|correction to|erratum|retraction|fig(?:ure)?\.?\s*\d|table\s*\d|appendix\b|peer review)/i;
export function rankPapers(
  items: Paper[],
  terms: string[],
  exclude = new Set<string>(),
  question = "",
) {
  // The user's wording may include concepts missing from short index queries.
  // Use only the question for local ranking, never for a new network request.
  const focus = words(question.split(/[.!?\n]/, 1)[0]).slice(0, 32);
  const candidates: { paper: Paper; rank: number; matches: number }[] = [];
  for (const p of items) {
    if (exclude.has(p.id) || boilerplate.test(p.title)) continue;
    const hit = candidates.find((x) => same(x.paper, p));
    if (hit) {
      hit.paper = combine(hit.paper, p);
      hit.matches++;
      continue;
    }
    candidates.push({ paper: p, rank: candidates.length, matches: 1 });
  }
  const scored = candidates
    .map(({ paper: p, rank, matches }) => {
      const t = words(p.title),
        a = words(p.abstract);
      let score = 0,
        usable = false;
      for (const q of terms) {
        const qs = words(q);
        if (!qs.length) continue;
        const h = qs.filter((x) => t.includes(x)).length;
        const all = qs.filter((x) => t.includes(x) || a.includes(x)).length;
        const related =
          all >= Math.min(qs.length, Math.max(2, Math.ceil(qs.length * 0.5))) &&
          h >= 1;
        if (related && p.abstract.length >= 120) usable = true;
        score = Math.max(
          score,
          (4 * h) / qs.length + all / qs.length + Math.min(h, 3),
        );
      }
      const overlap = focus.reduce(
        (sum, w) => sum + (t.includes(w) ? 1 : a.includes(w) ? 0.5 : 0),
        0,
      );
      const observed =
        /\b(we (found|observed)|results? (showed|indicated|revealed)|significantly|was associated|were associated|participants (were|completed)|did not (find|differ))\b/i.test(
          p.abstract,
        );
      const proposal =
        !observed &&
        /\b(preregistration|pre-registration|will (test|assess|investigate|examine)|project is to|attempt to replicate|study protocol)\b/i.test(
          p.title + " " + p.abstract,
        );
      const evidence = usable
        ? Math.min(5, overlap) + (observed ? 1.5 : 0) - (proposal ? 3 : 0)
        : 0;
      return {
        p,
        usable,
        score:
          score +
          evidence +
          (usable ? 4 : 0) +
          Math.min(1, (matches - 1) * 0.35) +
          1 / (2 + rank),
      };
    })
    .sort((a, b) => b.score - a.score);
  return scored;
}

// Each lane owns its own responses, ranking and expansion decision. Only merge
// the shortlists after both searches have finished.
export async function collect(
  agent: string,
  queries: string[],
  lookup: Lookup,
  signal?: AbortSignal,
  excluded = new Set<string>(),
  robust = false,
  limit = 7,
  question = "",
) {
  const logs: SearchLog[] = [],
    pool: Paper[] = [];
  async function round(query: string, providers = indexes) {
    const responses = await Promise.all(
      providers.map(async (index) => {
        const log: SearchLog = { index, query, at: Date.now(), hits: [] };
        let hits: Paper[] = [];
        try {
          hits = await lookup(index, query, signal);
          log.hits = hits.map(key);
        } catch (error) {
          signal?.throwIfAborted();
          log.error =
            error instanceof Error && /^HTTP \d+$/.test(error.message)
              ? error.message
              : "Unavailable";
        }
        return { log, hits };
      }),
    );
    signal?.throwIfAborted();
    for (const { log, hits } of responses) {
      logs.push(log);
      pool.push(...hits);
    }
  }
  await round(queries[0]);
  const primary = rankPapers(pool, [queries[0]], excluded);
  const thin =
    primary.filter((x) => x.usable).length < 3 ||
    logs.filter((x) => x.hits.length).length < 2;
  const expanded = !!queries[1] && (thin || robust);
  const primaryCount = pool.length;
  if (expanded) await round(queries[1]);
  const broader = pool.slice(primaryCount);
  const used = expanded ? queries : queries.slice(0, 1);
  let ranked = rankPapers(pool, used, excluded, question);
  // Only re-query public identifiers returned by these indexes.
  const ids = ranked
    .filter(
      (x) =>
        !x.p.abstract &&
        x.score >= 2 &&
        /^10\.\d{4,9}\/[a-z0-9._/-]+$/.test(doi(x.p)),
    )
    .slice(0, 6)
    .map((x) => doi(x.p));
  if (ids.length) {
    await round(ids.join(" "), ["Europe PMC DOI"]);
    ranked = rankPapers(pool, used, excluded, question);
  }
  // Resolve article availability before the cutoff, even for complete abstracts.
  // Only follow public DOIs with at least two topic terms in the title.
  const topic = words(used.join(" "));
  const titleHits = (p: Paper) =>
    words(p.title).filter((w) => topic.includes(w)).length;
  const subjects = used
    .map((q) => words(q).slice(0, 2))
    .filter((q) => q.length === 2);
  const central = (p: Paper) =>
    subjects.some((pair) => pair.every((w) => words(p.title).includes(w)));
  if (robust || question) {
    const start = pool.length;
    const resolve = ranked
      .filter(
        (x) =>
          titleHits(x.p) >= 2 &&
          !x.p.pmcid &&
          !ids.includes(doi(x.p)) &&
          /^10\.\d{4,9}\/[a-z0-9._/-]{1,140}$/.test(doi(x.p)),
      )
      .sort(
        (a, b) =>
          Number(central(b.p)) - Number(central(a.p)) || b.score - a.score,
      )
      .slice(0, 36)
      .map((x) => doi(x.p));
    for (let i = 0; i < resolve.length; i += 18)
      await round(resolve.slice(i, i + 18).join(" "), ["Europe PMC DOI"]);
    // Enrich existing records in place. A repeated DOI lookup should never
    // count as another independent search hit or push a paywalled study out.
    const matches = new Map(pool.slice(start).map((p) => [doi(p), p]));
    for (const x of ranked) {
      const meta = matches.get(doi(x.p));
      if (meta && doi(x.p)) x.p = combine(x.p, meta);
    }
  }
  // Keep coverage of alternative vocabulary within the same reading budget.
  // Only reserve places for distinct, relevant abstracts unique to expansion.
  const candidates = ranked.filter((x) => x.usable || x.score >= 2);
  const reserve = expanded
    ? candidates
        .filter(
          (x) =>
            x.usable &&
            broader.some((p) => same(p, x.p)) &&
            !primary.some((a) => same(a.p, x.p)),
        )
        .slice(0, Math.floor(limit / 3))
    : [];
  const selected = new Set([...reserve, ...candidates].slice(0, limit));
  // Protect the original shortlist. Add up to three relevant abstracts
  // from underrepresented query/index combinations within this lane.
  const extra: typeof candidates = [];
  if (robust && limit >= 7) {
    const coverage = logs
      .filter((l) => !l.index.endsWith(" DOI") && l.hits.length)
      .map((l) => new Set(l.hits));
    const keys = new Map(candidates.map((x) => [x, key(x.p)]));
    while (extra.length < 3) {
      const sorted = coverage
        .map((hits) => ({
          hits,
          count: [...selected].filter((x) => hits.has(keys.get(x)!)).length,
        }))
        .sort((a, b) => a.count - b.count);
      const pick = sorted
        .map(({ hits }) =>
          candidates.find(
            (x) =>
              !selected.has(x) &&
              x.usable &&
              hits.has(keys.get(x)!) &&
              x.score >= (candidates[0]?.score ?? 0) * 0.55,
          ),
        )
        .find((x) => !!x);
      if (!pick) break;
      selected.add(pick);
      extra.push(pick);
    }
  }
  if (robust || question) {
    // Include a few high-specificity open papers without ejecting earlier
    // commercial or paywalled matches. Do not privilege a result direction.
    const recovery = candidates
      .filter((x) => !selected.has(x) && x.p.pmcid && titleHits(x.p) >= 2)
      .sort(
        (a, b) =>
          Number(central(b.p)) - Number(central(a.p)) || b.score - a.score,
      )
      .slice(0, 4);
    for (const x of recovery) {
      selected.add(x);
      extra.push(x);
    }
  }
  const list = candidates.filter((x) => selected.has(x));
  return {
    agent,
    added: extra.map((x) => x.p.id),
    reserve: candidates
      .filter((x) => !selected.has(x) && x.usable)
      .slice(0, 12)
      .map(({ p }) => ({ title: p.title, url: p.url })),
    logs,
    unique: ranked.length,
    usable: list.filter((x) => x.usable).length,
    expanded,
    papers: list.map((x) => ({ n: 0, paper: x.p })),
  } satisfies SearchLane;
}
export function consolidate(lanes: SearchLane[], sources: Paper[]) {
  const start = sources.length;
  for (const lane of lanes)
    for (const item of lane.papers) {
      let i = sources.findIndex((p) => same(p, item.paper));
      if (i < 0) {
        i = sources.length;
        sources.push(item.paper);
      } else if (i >= start) sources[i] = combine(sources[i], item.paper);
      item.n = i + 1;
    }
}
// A source number must come from this turn's search, not just its attachments.
export function gemCandidates(turn: Turn) {
  const numbers = new Set(
    turn.searches?.flatMap((lane) => lane.papers.map((item) => item.n)),
  );
  return turn.sources.filter(
    (p, index) =>
      numbers.has(index + 1) &&
      p.origin !== "PDF" &&
      p.url &&
      p.abstract.trim(),
  );
}

export function searchReward(voyage: Voyage, saved: Paper[]) {
  const turn = voyage.turns.at(-1);
  if (voyage.factory != null || turn?.status !== "done" || !turn.gem) return;
  const { paperId, why } = turn.gem;
  if (!why.trim() || voyage.board?.[paperId]?.decision === "Exclude") return;
  const paper = gemCandidates(turn).find((p) => p.id === paperId);
  if (paper && !saved.some((p) => p.id === paper.id || same(p, paper))) {
    return { paper, why };
  }
}

export function reportSearch(lanes: SearchLane[]) {
  return lanes
    .map((l) => {
      const terms = [
        ...new Set(
          l.logs
            .filter((x) => x.index !== "Europe PMC DOI")
            .map((x) => x.query),
        ),
      ];
      const lines = terms.map(
        (q) =>
          "• " +
          q +
          " — " +
          l.logs
            .filter((x) => x.query === q)
            .map((x) => x.index + " " + (x.error || x.hits.length))
            .join(", "),
      );
      for (const extra of l.logs.filter((x) => x.index === "Europe PMC DOI"))
        lines.push(
          "• Abstract and article lookup by DOI — " +
            (extra.error || extra.hits.length + " matches"),
        );
      return (
        "**" +
        l.agent +
        " search**\n\n" +
        lines.join("\n\n") +
        "\n\n" +
        l.unique +
        " distinct candidates after filtering. " +
        l.usable +
        " shortlisted abstracts matched the search terms. Selected records " +
        (l.papers.map((x) => x.n).join(", ") || "none") +
        "."
      );
    })
    .join("\n\n");
}

export function lookupTerm(p: Paper) {
  const id = doi(p);
  return /^10\.\d{4,9}\/[a-z0-9._/-]{1,140}$/i.test(id) ? id : p.title.trim();
}

// Only the displayed identifier goes online. Never substitute a similar paper.
export async function findAbstract(
  p: Paper,
  signal: AbortSignal,
  lookup: Lookup,
) {
  const term = lookupTerm(p);
  const exact = !!term && term === doi(p);
  const indexes = exact
    ? ["Crossref", "OpenAlex DOI", "Europe PMC DOI"]
    : ["Crossref", "OpenAlex", "Europe PMC"];
  const results = await Promise.allSettled(
    indexes.map((index) => lookup(index, term, signal)),
  );
  signal.throwIfAborted();
  if (results.every((r) => r.status === "rejected"))
    throw Error("Indexes unavailable. Try again or attach the PDF.");
  const matched = results
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter((x) =>
      exact ? doi(x) === term : same(p, x) && (!p.year || x.year === p.year),
    )
    .filter((x) => x.abstract.trim().length > 0);
  if (!exact && new Set(matched.map(doi).filter(Boolean)).size > 1) return;
  return matched.sort((a, b) => b.abstract.length - a.abstract.length)[0];
}
