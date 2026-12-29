import { collect } from "./discovery";
import type { Paper } from "./model";
import { createHash } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
export const record = z.object({
  id: z.string().max(120),
  title: z.string().min(1).max(700),
  authors: z.string().max(500),
  year: z.string().max(30),
  venue: z.string().max(350),
  url: z
    .string()
    .max(1300)
    .refine((u) => !u || /^https?:\/\//i.test(u)),
  abstract: z.string().max(60000),
  origin: z.string().max(60),
  pmcid: z
    .string()
    .regex(/^PMC\d+$/)
    .optional(),
});
export const clean = (s: unknown, n = 500) =>
  String(s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);
export function paper(data: Omit<Paper, "id">) {
  const title = clean(data.title, 700);
  return record.parse({
    ...data,
    title,
    id: createHash("sha256")
      .update(title.toLowerCase().replace(/[^\p{L}\d]/gu, ""))
      .digest("hex")
      .slice(0, 20),
  });
}
async function request(url: string, signal?: AbortSignal) {
  const timer = AbortSignal.timeout(16000);
  const res = await fetch(url, {
    headers: { "User-Agent": "FoggAtlas/0.1 (personal academic research)" },
    cache: "no-store",
    redirect: "error",
    signal: signal ? AbortSignal.any([signal, timer]) : timer,
  });
  if (!res.ok) throw Error("HTTP " + res.status);
  return res.json();
}
function rows(list: any[], make: (x: any) => Omit<Paper, "id">) {
  return list.flatMap((x) => {
    try {
      return [paper(make(x))];
    } catch {
      return [];
    }
  });
}
// Keep independent searches from competing for the same public request slot.
let crossrefQueue: Promise<void> = Promise.resolve();
function crossrefRequest(url: string, signal?: AbortSignal) {
  const result = crossrefQueue.then(() => {
    signal?.throwIfAborted();
    return request(url, signal);
  });
  crossrefQueue = result.then(
    () => delay(500),
    () => delay(1000),
  );
  return result;
}
export async function lookup(
  index: string,
  q: string,
  signal?: AbortSignal,
): Promise<Paper[]> {
  if (index === "Crossref") {
    const data = await crossrefRequest(
      "https://api.crossref.org/works?rows=18&select=title,author,published,container-title,DOI,abstract&query.bibliographic=" +
        encodeURIComponent(q),
      signal,
    );
    return rows(
      data.message.items.filter((p: any) => p.title?.[0] && p.DOI),
      (p) => ({
        title: p.title[0],
        authors: clean(
          p.author
            ?.slice(0, 8)
            .map((a: any) => [a.given, a.family].filter(Boolean).join(" "))
            .join(", "),
          480,
        ),
        url: "https://doi.org/" + p.DOI,
        year: clean(p.published?.["date-parts"]?.[0]?.[0], 15),
        venue: clean(p["container-title"]?.[0], 345),
        abstract: clean(p.abstract, 5000),
        origin: index,
      }),
    );
  }
  if (index === "OpenAlex" || index === "OpenAlex DOI") {
    const data = await request(
      "https://api.openalex.org/works?per_page=20&select=id,doi,title,authorships,publication_year,primary_location,abstract_inverted_index" +
        (index === "OpenAlex DOI" ? "&filter=doi:" : "&search=") +
        encodeURIComponent(q),
      signal,
    );
    return rows(
      data.results.filter((p: any) => p.title),
      (p) => {
        const words: string[] = [];
        for (const [word, pos] of Object.entries(
          p.abstract_inverted_index || {},
        ))
          for (const i of pos as number[])
            if (i >= 0 && i < 2500) words[i] = word;
        return {
          title: p.title,
          authors: clean(
            p.authorships
              ?.slice(0, 8)
              .map((a: any) => a.author.display_name)
              .join(", "),
            480,
          ),
          url: p.doi || p.id,
          year: clean(p.publication_year, 15),
          venue: clean(p.primary_location?.source?.display_name, 340),
          abstract: clean(words.join(" "), 5000),
          origin: "OpenAlex",
        };
      },
    );
  }
  const terms =
    q
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu)
      ?.filter(
        (w) => w.length >= 2 && !/^(and|for|the|of|in|to|on|with|or)$/.test(w),
      )
      .slice(0, 7) ?? [];
  if (!terms.length) return [];
  const expr =
    index === "Europe PMC DOI"
      ? q
          .split(" ")
          .map((x) => 'DOI:"' + x + '"')
          .join(" OR ")
      : terms
          .map(
            (x) =>
              "TITLE_ABS:" + (x.length > 5 ? x.replace(/s$/, "") + "*" : x),
          )
          .join(" AND ");
  const data = await request(
    "https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=core&pageSize=20&query=" +
      encodeURIComponent(expr),
    signal,
  );
  return rows(
    data.resultList.result.filter((p: any) => p.title && p.id),
    (p) => ({
      title: p.title,
      authors: clean(p.authorString, 480),
      year: clean(p.pubYear, 15),
      url: p.doi
        ? "https://doi.org/" + p.doi
        : "https://europepmc.org/article/" + p.source + "/" + p.id,
      pmcid: /^PMC\d+$/.test(p.pmcid) ? p.pmcid : undefined,
      venue: clean(p.journalInfo?.journal?.title, 340),
      abstract: clean(p.abstractText, 5000),
      origin: "Europe PMC",
    }),
  );
}
export async function search(
  q: string,
  signal?: AbortSignal,
): Promise<Paper[]> {
  const lane = await collect(
    "Library",
    [q],
    lookup,
    signal,
    new Set(),
    false,
    16,
  );
  if (lane.logs.every((log) => log.error))
    throw Error("The literature indexes are unavailable. Try again later.");
  return lane.papers.map((x) => x.paper);
}

export async function zotero(q: string, offset: number) {
  try {
    const data = await request(
      "http://127.0.0.1:23119/api/users/0/items/top?limit=30&start=" +
        offset +
        "&q=" +
        encodeURIComponent(q),
    );
    return data
      .map((x: any) => x.data)
      .filter((d: any) => d?.title)
      .map((d: any) =>
        paper({
          title: d.title,
          authors: clean(
            d.creators
              ?.map((a: any) => a.name || [a.firstName, a.lastName].join(" "))
              .join(", "),
          ),
          url: d.DOI
            ? "https://doi.org/" + d.DOI
            : /^https?:\/\//i.test(d.url)
              ? d.url.slice(0, 1200)
              : "",
          year: d.date?.match(/\d{4}/)?.[0] || "",
          venue: clean(
            d.publicationTitle || d.conferenceName || d.publisher,
            345,
          ),
          abstract: clean(d.abstractNote, 5500),
          origin: "Zotero",
        }),
      );
  } catch {
    throw Error(
      "Open Zotero and enable “Allow other applications on this computer to communicate with Zotero” under Settings → Advanced. Then retry.",
    );
  }
}
export async function parsePDF(file: File) {
  if (file.size > 20 * 1024 * 1024)
    throw Error("Please use a PDF smaller than 20 MB.");
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const loading = getDocument({
    data: bytes,
    isEvalSupported: false,
    useSystemFonts: true,
    verbosity: 0,
  });
  try {
    const doc = await loading.promise;
    let text = "";
    for (
      let i = 1;
      i <= Math.min(doc.numPages, 45) && text.length < 59000;
      i++
    ) {
      const page = await doc.getPage(i),
        items = await page.getTextContent();
      text +=
        "[PDF page " +
        i +
        "] " +
        items.items.map((item) => ("str" in item ? item.str : "")).join(" ") +
        "\n";
    }
    if (text.replace(/\[PDF page \d+\]/g, "").trim().length < 100)
      throw Error();
    return paper({
      title: file.name.replace(/\.pdf$/i, ""),
      authors: "",
      year: "",
      venue: "",
      url: "",
      abstract: text.slice(0, 60000),
      origin: "PDF",
    });
  } catch {
    throw Error(
      "Could not extract text. Use an unlocked PDF with selectable text.",
    );
  } finally {
    await loading.destroy();
  }
}
