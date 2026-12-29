import { fieldFor } from "../../lib/fields";
import { pendingVersion, resolveVersion } from "../../lib/version";
import { revisionPrefix } from "../../lib/studyBrief";
import { labInput } from "../../lib/labHistory";
import { concerns } from "../../lib/verification";
import { lookupTerm, findAbstract } from "../../lib/discovery";
import { fields } from "../../lib/fields";
import { inWorkspace, localTools, workspace } from "../../lib/access";
import { checkTask, recordEvent } from "../../lib/activity";
import { accounts, login } from "../../lib/accounts";
import { outsideAgent } from "../../lib/model";
import {
  connected,
  routerCookie,
  specialistSession,
} from "../../lib/cloud-review";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import {
  authorize,
  acceptLimits,
  missingText,
  abstractPermission,
  blockSecrets,
  clarify,
  lookupPermission,
  needsMaterial,
  sensitive,
} from "../../lib/preflight";
import {
  presets,
  scenes,
  vehicles,
  continents,
  localModels,
  cities,
  transport,
  factories,
  modes,
  roles,
  type Voyage,
  type Turn,
} from "../../lib/model";
import {
  save,
  remove,
  execute,
  getVoyage,
  pause,
  state,
} from "../../lib/engine";
import chinese from "../../lib/zh-CN.json";
import { studyGap } from "../../lib/studyBrief";
import { directAbstract } from "../../lib/routing";
import { record, search, zotero, parsePDF, lookup } from "../../lib/sources";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function checkParent(id: string, field: string) {
  const parent = getVoyage(id);
  if (
    fieldFor(parent.field) !== field ||
    !parent.turns.some((t) => t.buildStudy && t.simulation)
  )
    throw Error("Check the original experiment and field.");
}
const requestSchema = z.object({
  field: z.enum(fields).default(fields[0]),
  permission: z.string().max(48).optional(),
  privateInput: z.boolean().optional(),
  language: z.enum(["en", "zh-CN"]).default("en"),
  buildStudy: z.boolean().optional(),
  parentTask: z.uuid().optional(),
  audit: z.enum(localModels).optional(),
  taskTime: z.number().int().optional(),
  cursor: z.number().int().nonnegative().optional(),
  supervise: z.boolean().optional(),
  region: z.enum(continents).optional(),
  vehicle: z.enum(vehicles).default("balloon"),
  factory: z
    .number()
    .int()
    .min(0)
    .max(factories.length - 1)
    .optional(),
  provider: z.enum(["agy", "codex"]).optional(),
  snapshot: z.unknown().optional(),
  decision: z.enum(["keep", "approve"]).optional(),
  action: z.enum([
    "decideVersion",
    "saveLab",
    "deleteLab",
    "draft",
    "accounts",
    "accept",
    "revise",
    "connect",
    "state",
    "start",
    "pause",
    "resume",
    "solo",
    "plans",
    "skip",
    "rename",
    "notes",
    "board",
    "delete",
    "search",
    "findText",
    "zotero",
    "save",
    "forget",
    "forgetResult",
  ]),
  id: z.string().max(80).optional(),
  question: z.string().trim().max(4000).default(""),
  mode: z.enum(modes).default("Autonomous"),
  scene: z
    .number()
    .int()
    .min(0)
    .max(scenes.length - 1)
    .default(0),
  sources: z.array(record).max(5).default([]),
  external: z.boolean().default(true),
  reviewer: z.boolean().default(false),
  assignments: z
    .object({
      Librarian: z
        .string()
        .max(400)
        .regex(
          /^(Codex|Gemini|Grok|Mistral|[a-zA-Z0-9.-]+ · [a-zA-Z0-9._:/-]{1,140})$/,
        )
        .optional(),
      Theorist: z
        .string()
        .max(400)
        .regex(
          /^(Codex|Gemini|Grok|Mistral|[a-zA-Z0-9.-]+ · [a-zA-Z0-9._:/-]{1,140})$/,
        )
        .optional(),
      Methodologist: z
        .string()
        .max(400)
        .regex(
          /^(Codex|Gemini|Grok|Mistral|[a-zA-Z0-9.-]+ · [a-zA-Z0-9._:/-]{1,140})$/,
        )
        .optional(),
      Critic: z
        .string()
        .max(400)
        .regex(
          /^(Codex|Gemini|Grok|Mistral|[a-zA-Z0-9.-]+ · [a-zA-Z0-9._:/-]{1,140})$/,
        )
        .optional(),
      Advocate: z
        .string()
        .max(400)
        .regex(
          /^(Codex|Gemini|Grok|Mistral|[a-zA-Z0-9.-]+ · [a-zA-Z0-9._:/-]{1,140})$/,
        )
        .optional(),
    })
    .strict()
    .optional(),
  freeCrew: z.boolean().default(false),
  target: z.enum(["Auto", ...Object.keys(roles)]).default("Auto"),
  q: z.string().max(804).default(""),
  board: z
    .record(
      z.string().regex(/^[a-z0-9]{1,60}$/),
      z.object({
        decision: z.enum(["Review", "Include", "Exclude"]),
        finding: z.string().max(800),
        method: z.string().max(300),
      }),
    )
    .optional(),
  offset: z.number().nonnegative().int().default(0),
  notes: z.string().max(10000).default(""),
});
const reply = (object: object, status = 200) =>
  Response.json(object, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(req: Request) {
  return inWorkspace(req, handle);
}
async function handle(req: Request) {
  try {
    if (Number(req.headers.get("content-length")) > 21 * 1024 * 1024)
      return reply({ error: "File too large." }, 413);
    if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
      if (!localTools())
        return reply(
          { error: "Document upload is disabled for this account." },
          403,
        );
      const form = await req.formData();
      if (form.get("permission") !== "read-pdf")
        return reply({ error: "Please confirm before reading this PDF." }, 403);
      const file = form.get("pdf");
      if (!(file instanceof File)) throw Error("Choose a PDF.");
      return reply({ paper: await parsePDF(file) });
    }
    const d = requestSchema.parse(await req.json());
    if (!localTools()) {
      // No inherited credentials, local files or inference in account workspaces.
      if (
        ![
          "state",
          "save",
          "forget",
          "forgetResult",
          "delete",
          "rename",
          "notes",
          "board",
          "draft",
          "search",
        ].includes(d.action)
      )
        return reply(
          { error: "This action requires the private local workspace." },
          403,
        );
      if (d.action === "draft") {
        if (!d.question || d.id)
          return reply({ error: "Enter a new research question." }, 400);
        blockSecrets(d.question);
        const now = Date.now();
        const draft: Voyage = {
          id: randomUUID(),
          field: d.field,
          title: d.question.slice(0, 72),
          scene: d.scene,
          vehicle: transport(d.scene),
          updated: now,
          notes: "",
          turns: [
            {
              time: now,
              question: d.question,
              events: [],
              sources: d.sources,
              steps: [],
              status: "paused",
              mode: "Step by step",
              target: "Auto",
              external: false,
              reviewer: false,
              message: "Saved as a draft. No agent has received this task.",
            },
          ],
        };
        save("voyage", draft);
        return reply({ ...state(), id: draft.id });
      }
    } else if (d.action === "draft")
      return reply({ error: "Use the task composer." }, 400);
    const router =
      req.headers
        .get("cookie")
        ?.match(
          new RegExp("(?:^|;\\s*)" + routerCookie() + "=([a-f0-9]{64})(?:;|$)"),
        )?.[1] ?? "";
    const id = d.id || "";
    if (d.action === "search" || d.action === "zotero") {
      const ask = lookupPermission(d, workspace());
      if (ask) return reply({ ask });
    }
    if (
      id &&
      [
        "start",
        "resume",
        "pause",
        "skip",
        "solo",
        "plans",
        "accept",
        "revise",
      ].includes(d.action)
    ) {
      const last = getVoyage(id).turns.at(-1);
      if (last && pendingVersion(last))
        throw Error("Review the proposed changes before continuing.");
    }
    switch (d.action) {
      case "decideVersion": {
        const v = getVoyage(id),
          t = v.turns.at(-1);
        if (!t || !d.decision) throw Error("Choose a version.");
        resolveVersion(t, d.decision, d.taskTime, d.cursor);
        recordEvent(t, {
          type: "control",
          detail:
            d.decision === "keep" ? "Baseline kept" : "New version approved",
        });
        v.updated = Date.now();
        save("voyage", v);
        break;
      }
      case "saveLab": {
        const run = labInput.parse(d.snapshot);
        blockSecrets(JSON.stringify(run));
        if (run.kind === "builder" && run.parentTask)
          checkParent(run.parentTask, run.field);
        const title =
          run.kind === "mobility"
            ? run.design.question
            : run.kind === "quick"
              ? run.setup.question
              : run.idea || run.study.title;
        save("lab", {
          ...run,
          updated: Date.now(),
          id: randomUUID(),
          title: title.slice(0, 160),
        });
        break;
      }
      case "deleteLab":
        remove("lab", id);
        break;
      case "accounts":
        return reply(await accounts());
      case "connect":
        if (!d.provider) throw Error("Choose a provider.");
        await login(d.provider);
        return reply({ ok: true });
      case "findText": {
        const source = d.sources[0];
        if (
          !source ||
          d.sources.length !== 1 ||
          !d.permission ||
          abstractPermission(source, lookupTerm(source), d.permission)
        )
          throw Error("Review the search first.");
        const match = await findAbstract(source, req.signal, lookup);
        return reply({
          match: match && missingText(d.question, [match]) < 0 ? match : null,
        });
      }
      case "search": {
        const papers = await search(d.q);
        for (const p of papers) save("found", p);
        return reply({ ...state(), papers });
      }
      case "forgetResult":
        remove("found", id);
        break;
      case "zotero":
        return reply({ papers: await zotero(d.q, d.offset) });
      case "save":
        for (const p of d.sources) save("paper", p);
        break;
      case "forget":
        remove("paper", id);
        break;
      case "delete":
        remove("voyage", id);
        break;
      case "pause":
        checkTask(getVoyage(id).turns.at(-1)!, d.taskTime, d.cursor);
        pause(id);
        break;
      case "start": {
        if (!d.question) throw Error("Enter a research question.");
        blockSecrets(d.question);
        if (!id && !d.sources.length && needsMaterial(d.question))
          return reply({ material: true });
        const goal = d.buildStudy
          ? studyGap(d.question, d.field)
          : clarify(
              d.question,
              !!id || !!d.sources.length,
              presets.flatMap((p) => [
                p[1],
                (chinese as Record<string, string>)[p[1].trim()] || p[1],
              ]),
            );
        if (goal) return reply({ ask: goal });

        const v: Voyage = id
          ? getVoyage(id)
          : {
              id: randomUUID(),
              field: d.field,
              title: d.question.slice(0, 72),
              scene: d.scene,
              region: d.factory == null ? d.region : undefined,
              vehicle:
                d.factory == null
                  ? cities.includes(d.scene)
                    ? transport(d.scene)
                    : d.vehicle
                  : undefined,
              factory: d.factory,
              turns: [],
              updated: Date.now(),
              notes: "",
            };
        if (v.turns.at(-1)?.status === "running")
          throw Error("Pause the current run first.");
        const workshop = v.factory == null ? null : factories[v.factory];
        const sources =
          workshop && !d.sources.length
            ? v.turns.at(-1)?.sources || []
            : d.sources;
        if (workshop && !sources.length)
          throw Error("Choose at least one paper.");
        const missing = missingText(d.question, sources);
        if (missing >= 0) {
          const source = sources[missing];
          const term = lookupTerm(source);
          const consent =
            source.origin !== "PDF" && term
              ? abstractPermission(source, term)
              : undefined;
          return reply({ missing: { index: missing, sources, consent } });
        }
        for (const label of Object.values(d.assignments ?? {})) {
          if (
            label &&
            !["Codex", "Gemini"].includes(label) &&
            !specialistSession(req.headers, label)
          )
            throw Error(
              "Reconnect " + label + " or change the specialist in Crew.",
            );
        }
        const t: Turn = {
          language: d.language,
          audit: d.audit,
          assignments: d.assignments as Turn["assignments"],
          freeCrew: !d.assignments && d.freeCrew && d.reviewer,
          question: d.question,
          events: [],
          mode: d.mode,
          steps: [
            {
              role: "Director",
              provider: "Codex",
              task: workshop
                ? workshop.name + " · Plan the analysis."
                : "Define the research question, scope and evidence needed.",
            },
          ],
          sources,
          status: "waiting",
          message: "",
          external: workshop ? false : d.external,
          reviewer: d.reviewer,
          target: d.target as Turn["target"],
          time: Date.now(),
        };
        if (d.buildStudy) {
          if (
            id ||
            d.sources.length ||
            workshop ||
            d.audit ||
            d.external ||
            !d.privateInput ||
            d.mode === "Autonomous" ||
            d.target !== "Auto"
          )
            throw Error(
              "Start a separate simulator task with private input, plan review and search off.",
            );
          t.buildStudy = true;
          if (d.question.startsWith(revisionPrefix)) {
            const snapshot = labInput.parse({
              ...JSON.parse(d.question.slice(revisionPrefix.length)),
              kind: "builder",
            });
            if (snapshot.kind !== "builder" || snapshot.field !== d.field)
              throw Error("Check the original experiment and field.");
            const { study, at, feedback, idea } = snapshot;
            t.baseline = { study, at, feedback, idea };
            if (d.parentTask) {
              checkParent(d.parentTask, d.field);
              v.parentTask = d.parentTask;
            }
          }
          t.steps[0].task =
            "Define conditions, variables, units and a comparison for your review.";
        } else if (directAbstract(v, t)) {
          t.abstractOnly = true;
          t.freeCrew = false;
          t.workflow = "Orchestrator";
          t.routeReason =
            "One abstract. Summarize it directly, then check every citation.";
          t.steps[0].task = "Use the supplied abstract only.";
        }
        if (t.freeCrew && !connected("openrouter", router))
          throw Error("Connect OpenRouter in Other agents or turn it off.");
        const ask = authorize(d, v, t);
        if (ask) return reply({ ask });
        if (workshop && !id)
          v.title = workshop.name + " · " + sources[0].title.slice(0, 66);
        v.turns.push(t);
        execute(v, true, router);
        return reply({ ...state(), id: v.id });
      }
      case "revise": {
        const v = getVoyage(id),
          previous = v.turns.at(-1);
        if (
          !previous ||
          previous.status !== "done" ||
          !d.taskTime ||
          !d.question
        )
          throw Error("Choose a completed answer and describe your change.");
        checkTask(previous, d.taskTime, d.cursor);
        const goal = clarify(d.question, true, []);
        if (goal) return reply({ ask: goal });
        const t: Turn = {
          time: Date.now(),
          revisionOf: previous.time,
          language: d.language,
          question: d.question,
          status: "waiting",
          message: "",
          mode: d.mode,
          external: false,
          reviewer: false,
          target: "Director",
          events: [],
          sources: previous.sources.filter(
            (p) => v.board?.[p.id]?.decision !== "Exclude",
          ),
          steps: [
            {
              role: "Director",
              provider: "Codex",
              kind: "judge",
              task: "Revise the previous answer to address the researcher's change. Start with what changed. If the records cannot answer the new question, explicitly identify the missing information. Do not silently repeat the previous answer.",
            },
          ],
        };
        const ask = authorize(d, v, t);
        if (ask) return reply({ ask });
        recordEvent(t, {
          type: "control",
          detail:
            "Requested a revision with the existing evidence. No new search.",
        });
        v.turns.push(t);
        execute(v, true);
        return reply({ ...state(), id: v.id });
      }
      case "accept": {
        const v = getVoyage(id),
          t = v.turns.at(-1);
        if (!t || t.status !== "done")
          throw Error("Wait for a complete outcome.");
        checkTask(t, d.taskTime, d.cursor);
        t.concerns = concerns(t);
        const ask = acceptLimits(d, t);
        if (ask) return reply({ ask });
        if (t.concerns?.length) t.limitsAccepted = true;
        if (!t.accepted)
          recordEvent(t, {
            type: "control",
            detail: t.limitsAccepted
              ? "Accepted with evidence limits."
              : "Accepted the outcome.",
          });
        t.accepted = true;
        save("voyage", v);
        break;
      }
      case "skip":
      case "resume":
      case "solo":
      case "plans":
      case "rename":
      case "board":
      case "notes": {
        const v = getVoyage(id),
          t = v.turns.at(-1)!;
        if (t.status === "running") throw Error("Pause before editing.");
        checkTask(t, d.taskTime, d.cursor);
        if (d.action === "board") {
          recordEvent(t, {
            type: "control",
            detail: "Updated the evidence board.",
          });
          const papers = new Set(
            v.turns.flatMap((turn) => turn.sources.map((p) => p.id)),
          );
          v.board = Object.fromEntries(
            Object.entries(d.board ?? {}).map(([id, row]) => {
              if (!papers.has(id))
                throw Error("This paper is no longer in the voyage.");
              const old = v.board?.[id];
              const unchanged =
                old &&
                old.decision === row.decision &&
                old.method === row.method &&
                old.finding === row.finding;
              return [
                id,
                unchanged
                  ? old
                  : {
                      ...row,
                      stamp: { at: Date.now(), source: "Researcher · " + id },
                    },
              ];
            }),
          );
          save("voyage", v);
        } else if (d.action === "notes") {
          blockSecrets(d.notes);
          recordEvent(t, {
            type: "control",
            detail: "Updated the voyage notes.",
          });
          v.notes = d.notes;
          v.noteStamp = { at: Date.now(), source: "Researcher · Voyage notes" };
          save("voyage", v);
        } else if (d.action === "rename") {
          if (!d.q.trim()) throw Error("Enter a title.");
          v.title = d.q.trim().slice(0, 120);
          save("voyage", v);
        } else {
          if (d.action === "plans") {
            if (
              !t.routerFailed ||
              t.status !== "error" ||
              !t.reviewer ||
              !t.freeCrew
            )
              throw Error("No stopped OpenRouter step to resume.");
            t.freeCrew = false;
          }
          if (d.action === "solo") {
            t.assignments = {};
            t.reviewer = false;
            t.freeCrew = false;
          }
          const step = t.steps.find((s) => !s.result);
          if (!step) throw Error("No pending action.");
          if ((t.clarify || t.checkpoint) && !d.notes.trim())
            throw Error(
              "Choose an option or write your answer before continuing.",
            );
          const labelForStep = outsideAgent(t, step);
          const token =
            labelForStep && specialistSession(req.headers, labelForStep);
          if (labelForStep && !token)
            throw Error("Reconnect " + labelForStep + " or finish with Codex.");
          const approval =
            labelForStep && token
              ? { label: labelForStep, token, role: step.role }
              : undefined;
          const ask = authorize(d, v, t, approval);
          if (ask) return reply({ ask });
          if (step.role === "Search" && !step.result && d.action !== "skip") {
            const terms = d.q || step.task;
            const lines = terms.split("\n");
            if (
              lines.length !== (step.searchLabels?.length ?? 1) ||
              lines.some((x) => x.trim().length < 2 || x.length > 200)
            )
              throw Error("Enter 2–200 characters per search field.");
            blockSecrets(terms);
            if (sensitive(terms))
              throw Error(
                "Remove private details from the search terms or skip the search.",
              );
          }
          if (
            d.action === "skip" &&
            step.role !== "Search" &&
            step.kind !== "audit"
          )
            throw Error("This step cannot be skipped.");
          const label = t.checkpoint
            ? "Provided direction after reviewing evidence."
            : t.clarify
              ? "Answered the planning question."
              : step.result
                ? "Continuing without online search."
                : d.action === "plans"
                  ? "Continued with Codex and Gemini. OpenRouter off for this task."
                  : d.action === "solo"
                    ? "Switched to Codex for remaining agent work."
                    : d.action === "skip"
                      ? "Skipped " +
                        (step.role === "Search"
                          ? "online search."
                          : "local review.")
                      : t.status === "waiting"
                        ? t.mode === "Review plan"
                          ? "Approved the plan."
                          : "Approved " + step.role + "."
                        : "Resumed at " + step.role + ".";
          delete t.clarify;
          delete t.checkpoint;
          const query =
            step.role === "Search" &&
            !step.result &&
            d.q.trim() &&
            d.action !== "skip"
              ? d.q.trim()
              : "";
          recordEvent(t, {
            type: "control",
            step: t.steps.indexOf(step),
            detail:
              label +
              (query && query !== step.task
                ? " Changed search to “" + query + "”."
                : ""),
            guidance: d.notes.trim() || undefined,
          });
          if (d.supervise && t.mode !== "Step by step") {
            t.mode = "Step by step";
            recordEvent(t, {
              type: "control",
              detail: "Requested approval before every remaining step.",
            });
          }
          if (query) step.task = query;
          if (step?.role === "Search" && d.action === "skip")
            step.result = "Online search skipped by researcher.";
          if (step?.kind === "audit" && d.action === "skip")
            step.result = "Optional local review skipped by researcher.";
          if (
            d.action === "skip" &&
            t.mode === "Step by step" &&
            t.steps.some((s) => !s.result)
          ) {
            t.status = "waiting";
            t.message = "Approve the next step to continue.";
            recordEvent(t, { type: "system", detail: t.message });
            save("voyage", v);
          } else
            execute(
              v,
              false,
              router,
              approval && { step, token: approval.token },
            );
        }
        break;
      }
    }
    return reply(state());
  } catch (e) {
    return reply(
      {
        error:
          e instanceof z.ZodError
            ? "Invalid request or unsupported record."
            : localTools()
              ? (e as Error).message
              : "Unable to complete this request. Check the task and try again.",
      },
      400,
    );
  }
}
