import { SaxesParser } from "saxes";
import type { Passage, Reading, Paper } from "./model";

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
const terms = (s: string) =>
  new Set(
    (s.toLowerCase().match(/[\p{L}\d]{4,}/gu) ?? [])
      .filter(
        (w) =>
          !/^(that|this|with|from|when|were|which|about|their|using|only|there|than|research|study|studies|evidence|each)$/.test(
            w,
          ),
      )
      .map((w) => w.slice(0, 6)),
  );

export function selectPassages(rows: Passage[], question: string) {
  const wanted = terms(question);
  const ranked = rows
    .map((p, i) => {
      const words = terms(p.text);
      const overlap = [...wanted].filter((w) => words.has(w)).length;
      const statistic =
        /\b(p\s*[<=>]|CI\b|significant|effect size|participants|randomly|confidence interval|compared)/i.test(
          p.text,
        );
      return { p, i, score: overlap + Number(statistic) * 2 };
    })
    .sort((a, b) => b.score - a.score);
  const kept = new Set<number>();
  for (const [section, n] of [
    ["Methods", 3],
    ["Results", 5],
    ["Discussion", 1],
    ["PDF", 8],
  ] as const) {
    for (const x of ranked.filter((r) => r.p.section === section).slice(0, n))
      kept.add(x.i);
  }
  for (const x of ranked) if (kept.size < 9) kept.add(x.i);
  const selected = rows.filter((_, i) => kept.has(i));
  // Give even a short reader budget both design and outcome passages.
  const ordered: Passage[] = [];
  for (const section of [
    "Results",
    "Methods",
    "Results",
    "Methods",
    "Discussion",
  ]) {
    const best = ranked.find(
      (x) => kept.has(x.i) && x.p.section === section && !ordered.includes(x.p),
    );
    if (best) ordered.push(best.p);
  }
  return [...ordered, ...selected.filter((x) => !ordered.includes(x))];
}

// Only article-body paragraphs are evidence. Exclude abstracts, references,
// captions and embedded articles. Verify article identity from front matter.
export function readArticle(xml: string, doi: string, question: string) {
  const parser = new SaxesParser();
  const stack: string[] = [],
    headings: string[] = [],
    rows: Passage[] = [];
  let found = "",
    buffer = "",
    capture = "",
    depth = 0,
    paragraph = 0;
  parser.on("doctype", (s) => {
    if (s.includes("[")) throw Error("Internal subset");
  });
  parser.on("opentag", (tag) => {
    const name = tag.name,
      parent = stack.at(-1);
    stack.push(name);
    if (stack.length > 100) throw Error("Too deep");
    if (stack[0] !== "article" || stack.includes("sub-article")) return;
    if (
      name === "article-id" &&
      parent === "article-meta" &&
      tag.attributes["pub-id-type"] === "doi"
    )
      capture = "doi";
    if (stack[1] === "body") {
      if (name === "sec")
        headings.push(String(tag.attributes["sec-type"] ?? ""));
      if (name === "title" && parent === "sec") capture = "title";
      if (
        name === "p" &&
        !capture &&
        !stack.some((s) =>
          [
            "ref-list",
            "table-wrap",
            "caption",
            "fig",
            "fn",
            "boxed-text",
            "disp-quote",
            "abstract",
          ].includes(s),
        )
      )
        capture = "p";
    }
    if (capture && !depth) {
      depth = stack.length;
      buffer = "";
    }
  });
  const append = (s: string) => {
    if (depth) buffer += s;
  };
  parser.on("text", append);
  parser.on("cdata", append);
  parser.on("closetag", (tag) => {
    if (stack.length === depth) {
      const text = tidy(buffer);
      if (capture === "doi") found = text.toLowerCase();
      if (capture === "title")
        headings[headings.length - 1] = text.slice(0, 110);
      if (capture === "p") {
        paragraph++;
        const path = headings.filter(Boolean).join(" › ");
        const section = /discussion|conclusion|limitation/i.test(path)
          ? "Discussion"
          : /results?|findings|outcomes?|analyses of/i.test(path)
            ? "Results"
            : /method|materials|procedure|design|participants|sample|measure|experiment setup/i.test(
                  path,
                )
              ? "Methods"
              : "Body";
        if (text.length >= 35)
          for (let i = 0; i < Math.min(text.length, 4200); i += 900) {
            rows.push({
              section,
              location: (path || "Article body") + " · paragraph " + paragraph,
              text: text.slice(i, i + 1000),
            });
          }
      }
      capture = "";
      depth = 0;
    }
    if (
      tag.name === "sec" &&
      stack[1] === "body" &&
      !stack.includes("sub-article")
    )
      headings.pop();
    stack.pop();
  });
  parser.write(xml).close();
  if (!doi || found !== doi.toLowerCase()) throw Error("Mismatched identifier");
  return selectPassages(rows, question);
}

export function pdfReading(p: Paper, question: string): Reading {
  const rows: Passage[] = [];
  for (const m of p.abstract.matchAll(
    /\[PDF page (\d+)\]([\s\S]*?)(?=\[PDF page \d+\]|$)/g,
  )) {
    const text = tidy(m[2]);
    for (let i = 0; i < text.length; i += 850)
      rows.push({
        section: "PDF",
        location: "PDF page " + m[1],
        text: text.slice(i, i + 1000),
      });
  }
  // An overview needs both the author's opening argument and the conclusion.
  if (
    rows.length > 9 &&
    /main (?:idea|point|argument)|summari[sz]|overview|what is .* about/i.test(
      question,
    )
  ) {
    const body = rows.filter((r) => r.text.length >= 250);
    if (body.length > 9) {
      const passages = Array.from(
        { length: 9 },
        (_, i) => body[Math.round((i * (body.length - 1)) / 8)],
      );
      return { at: Date.now(), passages };
    }
  }
  return { at: Date.now(), passages: selectPassages(rows, question) };
}

const base = "https://www.ebi.ac.uk/europepmc/webservices/rest/";
async function request(path: string, signal: AbortSignal) {
  const url = path.startsWith("mirror/")
    ? "https://pmc-oa-opendata.s3.amazonaws.com/" + path.slice(7)
    : base + path;
  const res = await fetch(url, {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.any([signal, AbortSignal.timeout(19000)]),
  });
  if (!res.ok || !res.body) throw Error("Unavailable");
  const reader = res.body.getReader(),
    chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if ((size += value.length) > 4500000) {
      await reader.cancel();
      throw Error("Oversized");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function openArticles(
  records: { n: number; doi: string; pmcid?: string }[],
  question: string,
  signal: AbortSignal,
  load = request,
) {
  const out: Record<number, Reading> = {};
  const ids = new Map<string, string>();
  const valid = records.filter((r) =>
    /^10\.\d{4,9}\/[a-z0-9._/-]{1,140}$/i.test(r.doi),
  );
  for (const r of records)
    out[r.n] = {
      at: Date.now(),
      passages: [],
      issue: "No open article located",
    };
  for (const r of valid)
    if (r.pmcid && /^PMC\d+$/.test(r.pmcid)) ids.set(r.doi, r.pmcid);
  const missing = valid.filter((r) => !ids.has(r.doi));
  for (let i = 0; i < missing.length; i += 10) {
    const batch = missing.slice(i, i + 10);
    const q = batch.map((r) => 'DOI:"' + r.doi + '"').join(" OR ");
    try {
      const data = JSON.parse(
        await load(
          "search?format=json&pageSize=50&query=" + encodeURIComponent(q),
          signal,
        ),
      );
      for (const row of data.resultList.result) {
        if (/^PMC\d+$/.test(row.pmcid) && typeof row.doi === "string")
          ids.set(row.doi.toLowerCase(), row.pmcid);
      }
    } catch {
      signal.throwIfAborted();
      for (const r of batch) out[r.n].issue = "Full-text lookup unavailable";
    }
  }
  let next = 0;
  async function worker() {
    while (next < valid.length) {
      signal.throwIfAborted();
      const { doi, n } = valid[next++],
        pmcid = ids.get(doi);
      if (!pmcid) continue;
      try {
        const version = pmcid + ".1";
        let via = "PMC Open Data · version 1";
        const xml = await load(
          "mirror/" + version + "/" + version + ".xml",
          signal,
        ).catch(() => {
          signal.throwIfAborted();
          via = "Europe PMC";
          return load(pmcid + "/fullTextXML", signal);
        });
        const passages = readArticle(xml, doi, question);
        if (!passages.length) throw Error();
        out[n] = { at: Date.now(), doi, pmcid, passages, via };
      } catch {
        signal.throwIfAborted();
        out[n].issue = "Article unavailable or identity could not be verified";
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  signal.throwIfAborted();
  return out;
}

// Reuse only within this voyage, after permission for the current inputs.
// Keep the original reading timestamp. Never reuse claim judgments.
export function priorPdf(
  turns: import("./model").Turn[],
  current: import("./model").Turn,
  p: Paper,
) {
  if (p.origin !== "PDF" || !current.access?.private) return;
  const end = turns.indexOf(current);
  for (let i = end - 1; i >= 0; i--) {
    const old = turns[i];
    if (old.question !== current.question || !old.access?.private) continue;
    const idx = old.sources.findIndex(
      (prev) =>
        prev.origin === "PDF" &&
        prev.id === p.id &&
        prev.abstract === p.abstract &&
        prev.title === p.title,
    );
    const reading = idx >= 0 ? old.readings?.[idx + 1] : undefined;
    if (
      reading?.passages.length &&
      reading.passages.every((row) => row.section === "PDF")
    )
      return structuredClone(reading);
  }
}
