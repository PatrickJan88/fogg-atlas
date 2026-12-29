"use client";
import { subjective } from "./Survey";
import { useLanguage, LanguagePicker } from "./Language";

import {
  SearchTerms,
  SearchTrail,
  EvidenceReview,
  Guidance,
  checkpointTitle,
  needsReview,
  ReviewCue,
  RevisionChoices,
  taskLabel,
} from "./Evidence";
import React, { useEffect, useRef, useState } from "react";
import "./atlas.css";

import "./screen.css";
import Portrait from "./Portrait";
import CustomAgent, { customCall } from "./CustomAgent";
import { framework } from "../lib/framework";
import { fields, fieldFor, type Field } from "../lib/fields";
import EmptyState from "./EmptyState";
import { ExperimentLab } from "./ExperimentLab";
import { Dictation } from "./Dictation";
import {
  timingProposal,
  initialDesign,
  routeBrief,
  isMobility,
} from "../lib/routes";
import { taskGroups } from "../lib/taskGroups";
import TaskVersions from "./TaskVersions";
import { VersionReview } from "./VersionReview";
import { pendingVersion } from "../lib/version";
import { simulationRequest } from "../lib/experiment";
import {
  cloud,
  providers,
  reviewers,
  CloudSettings,
  useConnection,
  CloudReview,
  GrokScout,
  ScoutReport,
} from "./Cloud";
import Crew, { IndividualLink, IndividualAPIs } from "./Crew";
import {
  Appearance,
  Backgrounds,
  useAppearance,
  useHomeScene,
} from "./Appearance";
import { methodLabel, freeSpecialist } from "../lib/workflows";
import Methods from "./Methods";
import { type LocalModel, localModels } from "../lib/model";
import { MapRoom, Discovery, Connections } from "./Travel";
import { searchReward } from "../lib/discovery";
import {
  stops,
  usesGemini,
  outsideAgent,
  cargo,
  cities,
  continents,
  transport,
  backdrop,
  roleName,
} from "../lib/model";
import EvidenceBoard from "./Board";
import Rich from "./Rich";
import TaskChat from "./TaskChat";
import { Consent, Suggestions, type PendingAsk } from "./Consent";
import { Chats } from "@phosphor-icons/react";
import {
  Question,
  Compass,
  MapTrifold,
  Books,
  UsersThree,
  CaretDown,
  CaretRight,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Check,
  Lightning,
  Path,
  HandPalm,
  Globe,
  Paperclip,
  X,
  MagnifyingGlass,
  BookmarkSimple,
  ArrowLeft,
  Pause,
  Play,
  ArrowUp,
  Shuffle,
  DownloadSimple,
  Trash,
  FilePdf,
  Notebook,
  Flag,
  Clock,
  CheckCircle,
  SpinnerGap,
  Stack,
  ArrowSquareOut,
  WarningCircle,
  DotsThree,
  MapPin,
  Microphone,
} from "@phosphor-icons/react";
import {
  modes,
  modeTips,
  modeName,
  roles,
  presets as englishPresets,
  fleet,
  vehicleArt,
  type Mode,
  type Paper,
  type Role,
  type State,
  type Turn,
  type Voyage,
} from "../lib/model";
const pages = ["Explore", "Voyages", "Library", "Crew"] as const;
const icons = [Compass, MapTrifold, Books, UsersThree],
  modeIcons = [Lightning, Path, HandPalm];
const team = Object.keys(roles) as Role[];
const blank: State = { library: [], voyages: [], codex: false, agy: false };

const unique = (papers: Paper[]) => [
  ...new Map(papers.map((p) => [p.id, p])).values(),
];
async function api(data: Record<string, unknown> | FormData) {
  const form = data instanceof FormData;
  const r = await fetch("/api", {
    method: "POST",
    headers: {
      "X-Fogg": "atlas",
      ...(form ? {} : { "Content-Type": "application/json" }),
    },
    body: form ? data : JSON.stringify(data),
  });
  if (!r.headers.get("content-type")?.includes("application/json"))
    throw Error("Local service unavailable. Restart Fogg Atlas.");
  const json = await r.json();
  if (!r.ok) throw Error(json.error);
  return json;
}
function Popup({
  parent,
  back,
  title,
  close,
  children,
}: {
  parent?: string;
  back?: () => void;
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const { ui } = useLanguage();

  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={ui(title)}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogbody" key={title}>
        <div className="row spread">
          <div className="row">
            {parent && (
              <button
                className="round"
                aria-label={ui("Back to ") + ui(parent)}
                title={ui("Back to ") + ui(parent)}
                onClick={back}
              >
                <ArrowLeft />
              </button>
            )}
            <h2 className={title.length > 22 ? "longTitle" : undefined}>
              {ui(title)}
            </h2>
          </div>
          <button className="round" aria-label={ui("Close")} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Scenery({
  scene,
  night,
  small = false,
  openMap,
}: {
  scene: number;
  night?: boolean;
  small?: boolean;
  openMap?: () => void;
}) {
  const { ui } = useLanguage();
  const balloon = vehicleArt(scene);
  return (
    <div className={small ? "scenery mini" : "scenery"} aria-hidden={!openMap}>
      <img src={backdrop(scene, night)} className="land" alt="" />
      {openMap ? (
        <button
          className="mapRide balloon"
          aria-haspopup="dialog"
          aria-label={
            ui("World map · Set research region") + " · " + ui(fleet.balloon)
          }
          title={ui("World map")}
          onClick={openMap}
        >
          <img src={balloon} alt="" />
        </button>
      ) : (
        <img src={balloon} className="balloon" alt="" />
      )}
    </div>
  );
}
export default function Home() {
  const { ui, language } = useLanguage();
  const sourceCount = (n: number) => n + ui(n === 1 ? " source" : " sources");
  const presets = englishPresets.map(
    ([label, prefix, role]) =>
      [label, ui(prefix), role] as [string, string, Role],
  );

  const [field, setField] = useState<Field>(framework.field);
  const [minimal, setMinimal] = useState<boolean>(
    framework.style === "minimal",
  );
  const [pendingAsk, askUser] = useState<PendingAsk>();
  const [missing, setMissing] = useState<{
    index: number;
    sources: Paper[];
    consent?: { items: string[]; detail: string; allow: string; token: string };
    match?: Paper;
    proceed: (sources: Paper[]) => void;
  }>();
  const [fileToRead, setFileToRead] = useState<File>();
  const [comparison, compare] = useState("");
  const [measure, measureBy] = useState("");
  const [privateInput, setPrivateInput] = useState(false);
  const [methodTask, inspectMethods] = useState<number>();
  function explain(t?: Turn) {
    inspectMethods(t?.time);
    setModal("How the crew works");
  }
  const [data, setData] = useState<State>(blank),
    [page, setPage] = useState<string>("Explore"),
    [id, setId] = useState(""),
    [question, setQuestion] = useState(""),
    [mode, setMode] = useState<Mode>("Review plan"),
    [audit, setAudit] = useState<LocalModel | undefined>(),
    [background, setBackground] = useState<number | null>(null),
    [region, setRegion] = useState(""),
    [mobilePane, showPane] = useState("Research"),
    [external, setExternal] = useState(true),
    [reviewer, setReviewer] = useState(false),
    [assignments, assign] = useState<Record<string, string>>({}),
    [labMode, setLabMode] = useState(false),
    [target, setTarget] = useState<Turn["target"]>("Auto");
  const [menu, setMenu] = useState(""),
    [views, setViews] = useState<string[]>([]),
    modal = views.at(-1) ?? "",
    setModal = (name: string) => setViews(name ? [name] : []),
    drillDown = (name: string) => setViews((path) => [...path, name]),
    [preferredEmail, setPreferredEmail] = useState<string>(),
    [issue, setIssue] = useState(""),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false);
  const grok = useConnection("grok", modal + page),
    mistral = useConnection("mistral", modal + page);
  const [extras, setExtras] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    function list() {
      customCall({ action: "list" })
        .then((r) => {
          if (live) setExtras(r.labels ?? []);
        })
        .catch(() => {
          if (live) setExtras([]);
        });
    }
    list();
    const interval = setInterval(list, 60000);
    return () => {
      live = false;
      clearInterval(interval);
    };
  }, [modal, page]);
  const available = [
    ...(grok.ready ? ["Grok"] : []),
    ...(mistral.ready ? ["Mistral"] : []),
    ...extras,
  ];
  const currentAssignments = Object.fromEntries(
    Object.entries(assignments).filter(
      ([, name]) =>
        name === "Codex" || name === "Gemini" || available.includes(name),
    ),
  );
  const [attached, setAttached] = useState<Paper[]>([]),
    [paper, setPaper] = useState<Paper>(),
    [results, setResults] = useState<Paper[]>([]),
    [lib, setLib] = useState("Papers"),
    [q, setQ] = useState(""),
    [offset, setOffset] = useState(0),
    [searched, setSearched] = useState(false);
  const [chatTime, setChatTime] = useState<number>();
  const [panel, setPanel] = useState("Activity"),
    [text, setText] = useState(""),
    [guide, setGuide] = useState(""),
    [changeQuery, setChangeQuery] = useState(""),
    [shift, setShift] = useState(0),
    [filter, setFilter] = useState("");
  const input = useRef<HTMLTextAreaElement>(null),
    file = useRef<HTMLInputElement>(null),
    generation = useRef(0);
  const { theme, night, choose } = useAppearance();
  const scene = useHomeScene(background),
    ride = transport(scene);
  const [paperBack, backTo] = useState("");

  const trips = data.voyages.filter((v) => v.factory == null);
  const labTask = (v: Voyage) =>
    v.turns.some(
      (t) =>
        t.buildStudy ||
        t.simulation ||
        t.question.startsWith("Review the mobility study comparing") ||
        t.question.startsWith("Critique this simulated design comparison."),
    );
  const query = filter.trim().toLowerCase();
  const { byId, groups } = React.useMemo(() => taskGroups(data), [data]);
  const family = byId.get(id);
  const historyRows = groups
    .filter((rows) =>
      rows.some(
        (v) =>
          v.title.toLowerCase().includes(query) ||
          (query === ui("Lab").toLowerCase() &&
            (!("turns" in v) || labTask(v))),
      ),
    )
    .map((rows) => {
      const latest = rows.filter((v) => "turns" in v).at(-1) ?? rows[0];
      return {
        ...latest,
        title: rows[0].title,
        updated: Math.max(...rows.map((v) => v.updated)),
      };
    })
    .sort((a, b) => b.updated - a.updated);
  function openPaper(p: Paper) {
    const from = location.hash;
    backTo(from);
    history.pushState(
      { atlasSource: true },
      "",
      location.pathname + "#paper/" + encodeURIComponent(p.id),
    );
    setPaper(p);
  }
  function closePaper() {
    if (location.hash.startsWith("#paper/"))
      history.replaceState(null, "", location.pathname + paperBack);
    setPaper(undefined);
  }
  const voyage = data.voyages.find((v) => v.id === id),
    turn = voyage?.turns.at(-1),
    running = turn?.status === "running";
  const reward = voyage && searchReward(voyage, data.library);
  const chat = voyage?.turns.find((t) => t.time === chatTime);
  function openChat(time?: number) {
    history.pushState(
      null,
      "",
      location.pathname + "#voyage/" + id + (time ? "/chat/" + time : ""),
    );
    setChatTime(time);
    setMenu("");
    setIssue("");
  }
  const [writing, setWriting] = useState<number>();
  const [change, setChange] = useState("");
  function requestRevision(t: Turn) {
    if (t !== turn) return;
    if (
      t.sources.length &&
      t.sources.length <= 5 &&
      t.sources.every((p) => !p.abstract.trim()) &&
      !t.readings
    ) {
      void act(
        {
          action: "start",
          field: fieldFor(voyage?.field ?? field),
          question: t.question,
          mode,
          external: false,
          reviewer: reviewer && data.agy,
          assignments: currentAssignments,
          sources: t.sources,
          target: t.target,
          scene,
        },
        (r) => route("Voyages", r.id),
      );
      return;
    }
    setChange("");
    setModal("Request revision");
  }
  function newResearch(t: Turn) {
    setWriting(t.time);
    setModal("");
    if (chatTime) openChat();
    showPane("Research");
    setQuestion("Please revise the previous answer. Focus on " + change);
    setAttached(
      t.sources
        .filter((p) => voyage?.board?.[p.id]?.decision !== "Exclude")
        .slice(0, 5),
    );
    requestAnimationFrame(() => input.current?.focus());
  }
  const active = data.voyages.some((v) => v.turns.at(-1)?.status === "running");
  const collection = unique(voyage?.turns.flatMap((t) => t.sources) || []);
  const returned = unique(
    voyage?.turns
      .filter((t) => t.status === "done")
      .flatMap((t) => t.sources)
      .filter((p) => voyage.board?.[p.id]?.decision !== "Exclude") || [],
  );
  const next = turn?.steps.find((s) => !s.result);
  const status = turn?.status;
  function report(e: unknown) {
    setIssue(
      e instanceof Error ? e.message : "Something went wrong. Please retry.",
    );
  }
  async function refresh() {
    const ticket = ++generation.current;
    try {
      const res = await api({ action: "state" });
      if (ticket === generation.current) {
        setData(res);
        setLoaded(true);
      }
    } catch (e) {
      if (ticket === generation.current) report(e);
    }
  }
  useEffect(() => {
    const prefs = JSON.parse(localStorage.getItem("atlas-prefs") || "{}");
    setField(fieldFor(prefs.field ?? framework.field));
    if (typeof prefs.minimal === "boolean") setMinimal(prefs.minimal);
    if (modes.includes(prefs.mode)) setMode(prefs.mode);
    if (localModels.includes(prefs.audit)) setAudit(prefs.audit);
    // The old city field was an automatic rotation index, not an explicit preference.
    if (prefs.background === 41) setBackground(17);
    else if (cities.includes(prefs.background)) setBackground(prefs.background);
    if (continents.includes(prefs.region)) setRegion(prefs.region);
    function locate(event?: HashChangeEvent) {
      const fragment = location.hash.slice(1);
      if (fragment.startsWith("paper/")) return;
      if (document.querySelector('dialog[aria-label="Source details"]')) {
        setPaper(undefined);
        return;
      }
      // A task and its history share a draft. Browser navigation to another
      // workspace must clear it just as navigation through the app does.
      if (
        event &&
        new URL(event.oldURL).hash.split("/chat/")[0] !==
          location.hash.split("/chat/")[0]
      ) {
        clearDraft();
        setIssue("");
      }
      showPane("Research");
      askUser(undefined);
      setMissing(undefined);
      setFileToRead(undefined);
      setMenu("");
      setModal("");
      setPaper(undefined);
      setPanel("Activity");
      setId("");
      setChatTime(undefined);
      if (fragment.startsWith("voyage/")) {
        setPage("Voyages");
        const [voyageId, task] = fragment.slice(7).split("/chat/");
        setId(voyageId);
        if (task) setChatTime(Number(task));
      } else setPage(pages.some((x) => x === fragment) ? fragment : "Explore");
    }
    locate();
    window.addEventListener("hashchange", locate);
    setExternal(prefs.external !== false);
    setReviewer(prefs.teamMode !== false);
    if (prefs.assignments) assign(prefs.assignments);
    refresh();
    function onPress(e: KeyboardEvent) {
      if (e.key === "Escape") {
        document
          .querySelector<HTMLElement>('.anchor > button[aria-expanded="true"]')
          ?.focus();
        setMenu("");
      }
    }
    window.addEventListener("keydown", onPress);
    function outside(e: PointerEvent) {
      if (e.target instanceof Element && !e.target.closest(".anchor"))
        setMenu("");
    }
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", onPress);
      window.removeEventListener("hashchange", locate);
    };
  }, []);
  useEffect(() => {
    if (loaded)
      localStorage.setItem(
        "atlas-prefs",
        JSON.stringify({
          mode,
          field,
          minimal,
          background,
          region,
          external,
          teamMode: reviewer,
          assignments,
          audit,
        }),
      );
  }, [
    field,
    minimal,
    mode,
    background,
    region,
    external,
    reviewer,
    assignments,
    audit,
    loaded,
  ]);
  useEffect(() => {
    if (!loaded || paper || !location.hash.startsWith("#paper/")) return;
    const target = location.hash.slice(7);
    const match = [
      ...data.library,
      ...(data.found ?? []),
      ...data.voyages.flatMap((v) => v.turns.flatMap((t) => t.sources)),
    ].find((p) => encodeURIComponent(p.id) === target);
    if (match) setPaper(match);
    else {
      history.replaceState(null, "", location.pathname);
      setIssue(
        "This source is no longer available. Open it again from your search results.",
      );
    }
  }, [loaded, data, paper]);
  useEffect(() => {
    if (active && !busy) {
      const t = setInterval(refresh, 1800);
      return () => clearInterval(t);
    }
  }, [active, busy]);
  useEffect(() => {
    setChangeQuery(next?.role === "Search" ? next.task : "");
    setGuide("");
  }, [id, turn?.time, status, next?.task]);
  useEffect(() => {
    if (!voyage || running) return;
    setText(voyage.notes);
  }, [id, running, voyage?.notes]);
  useEffect(() => {
    if (id && voyage && voyage.turns.length > 1)
      document.getElementById("latest")?.scrollIntoView({ block: "start" });
  }, [status, id, turn?.time]);
  function route(p: string, newId = "") {
    history.pushState(
      null,
      "",
      location.pathname +
        (newId ? "#voyage/" + newId : p === "Explore" ? "" : "#" + p),
    );
    window.dispatchEvent(new Event("atlas-lab-close"));
    setPage(p);
    setChatTime(undefined);
    showPane("Research");
    setId(newId);
    setModal("");
    setMenu("");
    setPanel("Activity");
    setFilter("");
    setIssue("");
    clearDraft();
    window.scrollTo(0, 0);
  }
  function clearDraft() {
    setChange("");
    setQuestion("");
    compare("");
    measureBy("");
    setLabMode(false);
    setWriting(undefined);
    setPrivateInput(false);
    setAttached([]);
    setTarget("Auto");
  }
  async function act(payload: Record<string, unknown>, fn?: (r: any) => void) {
    if (busy) return;
    setBusy(true);
    setIssue("");
    setMenu("");
    ++generation.current;
    try {
      const scoped =
        turn &&
        payload.id === id &&
        [
          "revise",
          "resume",
          "skip",
          "solo",
          "plans",
          "pause",
          "accept",
          "notes",
          "board",
        ].includes(String(payload.action));
      const request = scoped
        ? {
            taskTime: turn.time,
            cursor:
              payload.action === "pause"
                ? undefined
                : (turn.events?.length ?? 0),
            ...payload,
          }
        : payload;
      const res = await api({ ...request, language });
      if (res.missing) {
        setMissing({
          ...res.missing,
          proceed: (sources: Paper[]) => {
            setMissing(undefined);
            void act(
              { ...request, permission: undefined, external: false, sources },
              fn,
            );
          },
        });
        return;
      }
      if (res.material) {
        if (typeof payload.question === "string") setQuestion(payload.question);
        setModal("Choose your material");
        return;
      }
      if (res.ask) {
        askUser({
          ask: res.ask,
          proceed: (patch) => {
            askUser(undefined);
            void act({ ...request, ...patch }, fn);
          },
        });
        return;
      }
      if (res.voyages) setData(res);
      fn?.(res);
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  function reviewSimulation(
    brief: string,
    buildStudy = false,
    studyField = field,
    parentTask?: string,
  ) {
    act(
      {
        action: "start",
        field: studyField,
        buildStudy,
        parentTask,
        question: brief,
        privateInput: true,
        external: false,
        mode: mode === "Step by step" ? mode : "Review plan",
        reviewer: reviewer && data.agy,
        assignments: currentAssignments,
        scene,
        target: "Auto",
        sources: [],
      },
      (r) => {
        route("Voyages", r.id);
        window.dispatchEvent(new Event("atlas-lab-close"));
      },
    );
  }
  function begin() {
    if (busy || running) return;
    if (
      page === "Explore" &&
      !id &&
      !attached.length &&
      (simulationRequest(question) ||
        (isMobility(question) &&
          /\b(?:simulate|simulator|simulation|model a street|run a test|how long would|test a route)\b|模拟|仿真/i.test(
            question,
          )))
    ) {
      if (/^open\b|^打开|\blocal (?:lab|simulation)\b/i.test(question.trim())) {
        window.dispatchEvent(new Event("atlas-lab"));
      } else if (isMobility(question)) {
        const brief = routeBrief({
          design: initialDesign(question),
          decision: "Revise",
          feedback: "Check assumptions before testing.",
          at: new Date().toISOString(),
        });
        if (brief.length <= 4000) reviewSimulation(brief);
        else window.dispatchEvent(new Event("atlas-lab"));
      } else reviewSimulation(question, true);
      return;
    }
    if (!question.trim()) {
      setIssue("Enter a research question or choose a quick start.");
      input.current?.focus();
      return;
    }
    act(
      {
        action: "start",
        field,
        question,
        privateInput,
        audit,
        mode,
        external,
        reviewer: reviewer && data.agy,
        assignments: currentAssignments,
        target,
        id,
        scene,
        region: !id && region ? region : undefined,
        vehicle: ride,
        sources: attached,
      },
      (r) => {
        route("Voyages", r.id);
        if (id)
          setTimeout(
            () =>
              document
                .getElementById("latest")
                ?.scrollIntoView({ block: "start" }),
            90,
          );
      },
    );
  }
  function prefer(role: Role | "Auto", prompt = "") {
    setLabMode(false);
    if (page !== "Explore") route("Explore");
    setQuestion(prompt);
    setTarget(role);
    setIssue("");
    setMenu("");
    setModal("");
    setTimeout(() => {
      input.current?.focus();
      input.current?.setSelectionRange(prompt.length, prompt.length);
    }, 70);
  }
  function attach(p: Paper) {
    if (attached.some((a) => a.id === p.id)) {
      setAttached(attached.filter((a) => a.id !== p.id));
      return;
    }
    if (attached.length >= 5) {
      setIssue("Choose at most five papers per request.");
      return;
    }
    closePaper();
    if (!voyage && page !== "Explore") {
      history.pushState(null, "", location.pathname);
      setPage("Explore");
      setId("");
    }
    if (turn?.status === "done") setWriting(turn.time);
    setAttached((a) => unique([...a, p]));
    setTimeout(() => input.current?.focus(), 50);
    setModal("");
    setPaper(undefined);
    setMenu("");
  }
  async function upload(f: File) {
    setBusy(true);
    setIssue("");
    setMenu("");
    try {
      const fd = new FormData();
      fd.append("permission", "read-pdf");
      fd.append("pdf", f);
      const r = await api(fd);
      if (missing) {
        setMissing({ ...missing, match: r.paper });
      } else if (page === "Library" && !modal) {
        setData(await api({ action: "save", sources: [r.paper] }));
        changeLib("Papers");
        setQ("");
      } else attach(r.paper);
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  }
  function changeLib(name: string) {
    setLib(name);
    setQ("");
    setResults([]);
    setSearched(false);
    setOffset(0);
    setIssue("");
  }
  function lookup(n = 0) {
    if (lib !== "Zotero" && !q.trim()) return;
    act(
      {
        action: lib === "Zotero" ? "zotero" : "search",
        q: q.trim(),
        offset: n,
      },
      (r) => {
        setResults(r.papers);
        setOffset(n);
        setSearched(true);
      },
    );
  }
  const allPapers = React.useMemo(
    () => [
      ...new Map(
        [...(data.found ?? []), ...cargo(data)].map((p) => [p.id, p]),
      ).values(),
    ],
    [data],
  );
  const listed =
    lib === "Zotero"
      ? results
      : unique([
          ...(lib === "Search history" ? results : []),
          ...(lib === "Papers" ? data.library : allPapers).filter((p) =>
            [p.title, p.authors, p.year, p.origin]
              .join(" ")
              .toLowerCase()
              .includes(q.trim().toLowerCase()),
          ),
        ]);
  function paperRow(p: Paper, i: number) {
    const saved = data.library.some((x) => x.id === p.id);
    return (
      <div className="record" key={p.id + "-" + i}>
        <button className="plain grow" onClick={() => openPaper(p)}>
          <span className="tagline">
            <b>{p.origin || ui("Search")}</b> {saved && <>{ui("Saved")} </>}{" "}
            {p.year && " · " + p.year} {p.abstract ? "" : ui(" · No abstract")}
          </span>
          <b>{p.title}</b>
          <small>{p.authors || p.venue}</small>
        </button>
        <button
          className={"round " + (saved ? "saved" : "")}
          title={saved ? ui("Saved · Open paper") : ui("Save to library")}
          aria-label={
            (saved
              ? ui("Saved in library · Open ")
              : ui("Save to library · ")) + p.title
          }
          onClick={() =>
            saved ? openPaper(p) : act({ action: "save", sources: [p] })
          }
        >
          <BookmarkSimple weight={saved ? "fill" : "regular"} />
        </button>
        <button
          className="round"
          title={
            attached.some((x) => x.id === p.id)
              ? ui("Remove from question")
              : ui("Attach to question")
          }
          aria-label={
            (attached.some((x) => x.id === p.id)
              ? ui("Remove from question · ")
              : ui("Attach to question · ")) + p.title
          }
          onClick={() => attach(p)}
        >
          {attached.some((x) => x.id === p.id) ? <Check /> : <Plus />}
        </button>
      </div>
    );
  }
  function library() {
    return (
      <>
        <div className="tabs libraryTabs">
          {["Papers", "Search history", "Zotero"].map((name) => (
            <button
              key={name}
              disabled={busy}
              aria-pressed={lib === name}
              className={lib === name ? "active" : ""}
              onClick={() => changeLib(name)}
            >
              {ui(name)}
            </button>
          ))}
        </div>
        <form
          className="search row"
          onSubmit={(e) => {
            e.preventDefault();
            if (lib !== "Papers") lookup();
          }}
        >
          <MagnifyingGlass />
          <input
            maxLength={260}
            aria-label={ui("Search papers")}
            placeholder={ui(
              lib === "Zotero"
                ? "Search your local Zotero library…"
                : "Search papers",
            )}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setResults([]);
              setSearched(false);
              setOffset(0);
            }}
          />
          {lib !== "Papers" && (
            <button
              type="submit"
              className="dark"
              disabled={busy || (lib !== "Zotero" && !q.trim())}
            >
              {ui(
                lib === "Search history"
                  ? "Search online"
                  : q
                    ? "Search"
                    : "Load items",
              )}
            </button>
          )}
        </form>
        {lib === "Zotero" && (
          <p className="muted">
            {ui("Open Zotero and enable local access in Advanced settings.")}
          </p>
        )}
        <div className="frame results" key={lib + offset}>
          {busy ? (
            <div className="empty">
              <SpinnerGap className="spin" /> {ui("Working…")}
            </div>
          ) : listed.length ? (
            listed.map(paperRow)
          ) : (
            <EmptyState
              icon="/gem.png"
              title={ui(
                lib === "Zotero" && !searched
                  ? "Browse Zotero"
                  : !q && !searched
                    ? lib === "Search history"
                      ? "No search history"
                      : "No papers yet"
                    : "No matching papers",
              )}
              detail={
                lib === "Zotero" && !searched
                  ? "Choose papers to import."
                  : !q
                    ? lib === "Search history"
                      ? "Search online to find papers."
                      : "Save a paper from a search or add a PDF."
                    : "Try another title, author or keyword."
              }
            >
              {(searched || q) && (
                <button
                  className="pill"
                  onClick={() => {
                    setQ("");
                    setSearched(false);
                    setResults([]);
                    setOffset(0);
                  }}
                >
                  {ui("Clear search")}
                </button>
              )}
            </EmptyState>
          )}
        </div>
        {lib === "Zotero" && searched && (
          <div className="row">
            <button
              className="pill"
              disabled={!offset}
              onClick={() => lookup(offset - 30)}
            >
              {ui("Previous")}
            </button>
            <button
              className="pill"
              disabled={results.length < 30}
              onClick={() => lookup(offset + 30)}
            >
              {ui("Next")}
            </button>
          </div>
        )}
      </>
    );
  }
  const ModeIcon = modeIcons[modes.indexOf(mode)];
  const menuButton = (key: string) => () => setMenu(menu === key ? "" : key);
  const selectedStart =
    page === "Explore"
      ? presets.find(
          ([, prefix, role]) => question.startsWith(prefix) && target === role,
        )
      : undefined;
  function chooseStart(start: (typeof presets)[number]) {
    const topic = question.slice(selectedStart?.[1].length ?? 0);
    const clear = selectedStart === start;
    const prompt = clear ? topic : start[1] + topic;
    if (prompt.length > 4000) {
      setIssue("Shorten your question before adding a quick start.");
      return;
    }
    prefer(clear ? "Auto" : start[2], prompt);
  }
  function dailyTask() {
    const draft =
      !labMode &&
      !!(
        question.trim() ||
        attached.length ||
        privateInput ||
        target !== "Auto"
      );
    const recent =
      !labMode && !draft && data.voyages.find((v) => v.turns.length);
    const last = recent ? recent.turns.at(-1) : undefined;
    const example = ui(
      "Compare three white canes: traditional, sensor-assisted and computer vision",
    );
    const recentTitle =
      recent && recent.turns.some((t) => t.access?.private)
        ? "Private task"
        : recent
          ? recent.title
          : "";
    const action = draft
      ? "How it works"
      : last
        ? last.status === "waiting"
          ? "Review"
          : "Open task"
        : "Open lab";
    return (
      <button
        className="dailyTask"
        onClick={() => {
          if (draft) explain();
          else if (recent) route("Voyages", recent.id);
          else
            window.dispatchEvent(
              new CustomEvent("atlas-lab", { detail: "mobility" }),
            );
        }}
      >
        <span className="crewPair" aria-hidden="true">
          <Portrait avatar={0} />
          {reviewer && data.agy && <Portrait avatar={6} />}
        </span>
        <span className="dailyCopy">
          <small>
            {draft
              ? labMode || privateInput || !external
                ? ui("Online search off")
                : ui("Online search enabled")
              : last
                ? ui("Latest task · ") + ui(taskLabel(last))
                : ui("Example lab")}
          </small>
          <strong>
            {draft
              ? mode === "Autonomous"
                ? ui("You can pause or redirect the crew.")
                : mode === "Review plan"
                  ? ui("Review the plan before research starts.")
                  : ui("Approve each search and agent action.")
              : last
                ? recentTitle
                : example}
          </strong>
        </span>
        <span className="dailyAction">
          <span>{ui(action)}</span>
          <ArrowRight weight="bold" />
        </span>
      </button>
    );
  }
  function labForm() {
    return (
      <form
        className="composer labStart"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy || running || !comparison.trim() || !measure.trim()) return;
          if (subjective(measure)) {
            const focus =
              language === "zh-CN"
                ? "比较" +
                  comparison.trim() +
                  "时，参与者如何评价" +
                  measure.trim() +
                  "？"
                : "How do participants rate " +
                  measure.trim() +
                  " when comparing " +
                  comparison.trim() +
                  "?";
            window.dispatchEvent(
              new CustomEvent("atlas-lab", { detail: { survey: focus } }),
            );
            return;
          }
          const brief =
            language === "zh-CN"
              ? "提出可检验的假设并模拟实验。\n比较条件: " +
                comparison.trim() +
                "\n结果指标: " +
                measure.trim()
              : "Propose a testable hypothesis and simulate this experiment.\nComparison: " +
                comparison.trim() +
                "\nOutcome: " +
                measure.trim();
          reviewSimulation(brief, true);
        }}
      >
        <label>
          {ui("What will you compare?")}
          <input
            required
            maxLength={1500}
            placeholder={ui("e.g. Reading with and without notifications")}
            value={comparison}
            onChange={(e) => compare(e.target.value)}
          />
        </label>
        <label>
          {ui("What will you measure?")}
          <input
            required
            maxLength={500}
            placeholder={ui("e.g. Correct answers (%)")}
            value={measure}
            onChange={(e) => measureBy(e.target.value)}
          />
        </label>
        <div className="row spread">
          <small>
            {ui(
              subjective(measure)
                ? "Draft a survey for human feedback."
                : "Review the hypothesis before running.",
            )}
          </small>
          <button
            className="primary"
            disabled={
              !loaded ||
              running ||
              busy ||
              !comparison.trim() ||
              !measure.trim()
            }
          >
            {ui("Create lab")}
          </button>
        </div>
      </form>
    );
  }
  function composer() {
    return (
      <div className="composer">
        {((page === "Explore" && region) ||
          privateInput ||
          attached.length > 0 ||
          (target !== "Auto" && !selectedStart)) && (
          <div className="row chips">
            {page === "Explore" && region && (
              <button
                onClick={() => setModal("World map")}
                aria-haspopup="dialog"
              >
                <MapPin /> {ui(region)} <CaretDown />
              </button>
            )}
            {privateInput && (
              <button onClick={() => setPrivateInput(false)}>
                {ui("Sensitive request · Web off")}
                <X />
              </button>
            )}
            {target !== "Auto" && !selectedStart && (
              <button onClick={() => setTarget("Auto")}>
                {target === "Advocate" ? ui("Debate") : ui(target)}
                <X />
              </button>
            )}
            {attached.map((a) => (
              <button key={a.id} onClick={() => attach(a)}>
                <Paperclip />
                <span>{a.title}</span>
                <X />
              </button>
            ))}
          </div>
        )}
        <textarea
          ref={input}
          value={question}
          maxLength={4000}
          aria-label={ui("Research question")}
          placeholder={
            voyage
              ? ui("Ask a follow-up or redirect the crew…")
              : ui("Ask a research question…")
          }
          onChange={(e) => {
            if (selectedStart && !e.target.value.startsWith(selectedStart[1]))
              setTarget("Auto");
            setQuestion(e.target.value);
            if (issue.startsWith("Enter a research question")) setIssue("");
          }}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              begin();
            }
          }}
        />
        <div className="row tools">
          <div className="anchor">
            <button
              className="round attach"
              title={ui("Add papers")}
              aria-label={ui("Add papers")}
              aria-expanded={menu === "attach"}
              onClick={menuButton("attach")}
            >
              <Plus weight="bold" />
            </button>
            {menu === "attach" && (
              <div className="menu">
                <button
                  onClick={() => {
                    setMenu("");
                    file.current?.click();
                  }}
                >
                  <FilePdf /> {ui("Attach a PDF")}
                </button>
                <button
                  onClick={() => {
                    changeLib("Papers");
                    setModal("Add papers");
                    setMenu("");
                  }}
                >
                  <Books /> {ui("From library")}
                </button>
                <button
                  onClick={() => {
                    changeLib("Zotero");
                    setModal("Add papers");
                    setMenu("");
                  }}
                >
                  <Notebook /> {ui("From Zotero")}
                </button>
                {page === "Explore" && !privateInput && (
                  <button
                    onClick={() => {
                      setMenu("");
                      setModal("Dictate idea");
                    }}
                  >
                    <Microphone />
                    {ui("Dictate idea")}
                  </button>
                )}
                <button onClick={() => setMenu("expert")}>
                  <UsersThree /> {ui("Choose a specialist")}
                </button>
              </div>
            )}
            {menu === "expert" && (
              <div className="menu">
                {(["Auto", ...team] as Turn["target"][]).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      setTarget(r);
                      setMenu("");
                    }}
                  >
                    {ui(r)}
                    {r === target && <Check />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="anchor">
            <button
              className="pill control"
              aria-expanded={menu === "mode"}
              onClick={menuButton("mode")}
            >
              <ModeIcon weight="fill" size={16} />
              {ui(modeName(mode))}
              <CaretDown size={13} />
            </button>
            {menu === "mode" && (
              <div className="menu modes">
                {modes.map((m, i) => {
                  const Icon = modeIcons[i];
                  return (
                    <button
                      key={m}
                      onClick={() => {
                        setMode(m);
                        setMenu("");
                      }}
                    >
                      <Icon />
                      <span>
                        <b>{ui(modeName(m))}</b>
                        <small>{ui(modeTips[i])}</small>
                      </span>
                      {m === mode && <Check />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          {voyage?.factory == null && !privateInput ? (
            <button
              className={"control web " + (external ? "" : "off")}
              aria-label={
                (external ? ui("Web on") : ui("Web off")) +
                ui(" · Online literature search")
              }
              title={
                external
                  ? ui("Search for papers online")
                  : ui("Use only the papers you provide")
              }
              aria-pressed={external}
              onClick={() => setExternal(!external)}
            >
              <Globe />
            </button>
          ) : (
            <span
              className="jobtag"
              role="img"
              aria-label={ui("Web off")}
              title={ui("Web off")}
            >
              ⊘
            </span>
          )}
          {!voyage && (
            <button
              className="modelLink"
              aria-label={ui("How it works")}
              title={ui("See how the crew works")}
              onClick={() => explain()}
            >
              <Question size={18} />
              <span>{ui("How it works")}</span>
            </button>
          )}
          <button
            className="primary launch"
            aria-label={
              voyage
                ? ui("Send follow-up")
                : mode === "Review plan"
                  ? ui("Plan my task")
                  : ui("Start voyage")
            }
            disabled={busy || !loaded || running}
            onClick={begin}
          >
            <span>
              {voyage ? (
                ui("Send")
              ) : language === "zh-CN" ? (
                ui(mode === "Review plan" ? "Plan my task" : "Start voyage")
              ) : (
                <>
                  {mode === "Review plan" ? (
                    <>
                      {ui("Plan")}
                      <span> {ui("my task")}</span>
                    </>
                  ) : (
                    <>
                      {ui("Start")}
                      <span> {ui("voyage")}</span>
                    </>
                  )}
                </>
              )}
            </span>
            {voyage && <ArrowUp weight="bold" />}
          </button>
        </div>
      </div>
    );
  }
  function voyageRows(list: (Voyage | import("../lib/labHistory").SavedLab)[]) {
    return (
      <div className="voyageList">
        {list.map((v) => {
          if (!("turns" in v))
            return (
              <div key={v.id} className="savedLabRow">
                <button
                  className="voyageRow"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("atlas-lab", { detail: v }),
                    )
                  }
                >
                  <img src="/kit2.png" alt="" className="mini" />
                  <div className="grow">
                    <strong className="voyageName" title={v.title}>
                      {v.title}
                    </strong>
                    <span>
                      <b className="labLabel">{ui("Lab")}</b> ·{" "}
                      {new Date(v.updated).toLocaleString()}
                    </span>
                  </div>
                  <CaretRight />
                </button>
                <button
                  className="round"
                  aria-label={ui("Delete") + " " + v.title}
                  onClick={() => {
                    if (window.confirm(ui("Delete this saved run?")))
                      void act({ action: "deleteLab", id: v.id });
                  }}
                >
                  <Trash />
                </button>
              </div>
            );
          const t = v.turns.at(-1)!;
          const isLab = labTask(v);
          const versions = byId.get(v.id)?.length || 1;
          const count = unique(v.turns.flatMap((turn) => turn.sources)).length;
          return (
            <button
              key={v.id}
              className="voyageRow"
              onClick={() => route("Voyages", v.id)}
            >
              {v.factory != null ? (
                <img src="/club.png" className="mini" alt="" />
              ) : (
                <Scenery scene={v.scene} small />
              )}
              <div className="grow">
                <strong className="voyageName" title={v.title}>
                  {v.title}
                </strong>
                <span>
                  {isLab ? (
                    <>
                      <b className="labLabel">{ui("Lab")}</b> ·{" "}
                    </>
                  ) : (
                    v.factory == null && ui(v.region || "Worldwide") + " · "
                  )}
                  {versions > 1 && (
                    <>
                      {versions} {ui("versions")} ·{" "}
                    </>
                  )}
                  {(!isLab || count > 0) && sourceCount(count) + " · "}
                  {new Date(v.updated).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
              <i
                className={
                  "status " +
                  (t.status === "done" && needsReview(t) ? "waiting" : t.status)
                }
              >
                {ui(taskLabel(t))}
              </i>
              <CaretRight />
            </button>
          );
        })}
      </div>
    );
  }
  const notice = issue && (
    <div role="alert" className="notice">
      <WarningCircle />
      <span>{ui(issue)}</span>
      <button aria-label={ui("Dismiss")} onClick={() => setIssue("")}>
        <X />
      </button>
    </div>
  );
  return (
    <div
      className={
        "atlasScreen" + (minimal ? " minimal" : "") + (night ? " night" : "")
      }
    >
      <header>
        <button className="brand" onClick={() => route("Explore")}>
          <img alt="" src="/logo.png" />
          {framework.name}
        </button>
        <nav>
          {pages.map((p, i) => {
            const Icon = icons[i];
            return (
              <button
                key={p}
                aria-current={page === p ? "page" : undefined}
                onClick={() => {
                  if (p === "Library") changeLib("Papers");
                  route(p);
                }}
              >
                <Icon weight={page === p ? "fill" : "regular"} />
                {p === "Voyages" ? ui("My tasks") : ui(p)}
                {i === 1 && active && <i className="dot" />}
              </button>
            );
          })}
        </nav>
        <div className="row account">
          <ExperimentLab
            field={field}
            voyage={voyage}
            issue={issue}
            question={page === "Explore" ? question : ""}
            review={reviewSimulation}
            archive={(snapshot) => void act({ action: "saveLab", snapshot })}
            busy={busy}
          />
          <button
            aria-label={ui("Settings")}
            title={ui("Settings")}
            aria-haspopup="dialog"
            onClick={() => {
              setPreferredEmail(undefined);
              setModal("Settings");
            }}
          >
            <Portrait role="Director" />
          </button>
        </div>
      </header>
      <input
        hidden
        ref={file}
        type="file"
        accept=".pdf"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setFileToRead(f);
          e.target.value = "";
        }}
      />
      {!modal && !paper && !missing && notice}
      <main className={page === "Explore" ? "landing" : ""}>
        <div id="lab-page" />
        {page === "Explore" && (
          <>
            <section className={"hero s" + scene}>
              {minimal ? (
                <button
                  className="textbtn minimalMap"
                  onClick={() => setModal("World map")}
                >
                  {ui("World map")}
                </button>
              ) : (
                <Scenery
                  scene={scene}
                  night={night}
                  openMap={() => setModal("World map")}
                />
              )}
              <div className="journey">
                <h1 className="heroTitle">
                  <i className="star" />
                  {ui("What’s the plan today?")}
                  <i className="star" />
                </h1>
                <div
                  className="tabs exploreModes"
                  role="group"
                  aria-label={ui("Mode")}
                >
                  {["Tasks", "Lab"].map((name, i) => (
                    <button
                      key={name}
                      aria-pressed={labMode === !!i}
                      className={labMode === !!i ? "active" : ""}
                      onClick={() => {
                        setLabMode(!!i);
                        setIssue("");
                        setMenu("");
                        requestAnimationFrame(() =>
                          document
                            .querySelector<HTMLElement>(
                              ".journey .composer input:not([type=file]),.journey textarea",
                            )
                            ?.focus(),
                        );
                      }}
                    >
                      {ui(name)}
                    </button>
                  ))}
                </div>
                {labMode ? labForm() : composer()}
              </div>
            </section>
            <div className="homeDeck">
              {!labMode && (
                <div
                  className="taskChoices"
                  role="group"
                  aria-label={ui("Quick starts")}
                >
                  {presets.slice(shift, shift + 4).map((item, j) => (
                    <button
                      key={item[0]}
                      aria-label={ui(item[0])}
                      aria-pressed={selectedStart === item}
                      title={item[1].trim() + "…"}
                      onClick={() => chooseStart(item)}
                    >
                      <img alt="" src={"/kit" + j + ".png"} />
                      <span>{ui(item[0])}</span>
                    </button>
                  ))}
                  <button
                    aria-label={ui("Shuffle quick starts")}
                    title={ui("More quick starts")}
                    onClick={() => setShift(shift ? 0 : 4)}
                  >
                    <Shuffle />
                  </button>
                </div>
              )}
              {dailyTask()}
            </div>
          </>
        )}
        {page === "Voyages" && !voyage && (
          <section className="wrap sub">
            <div className="row spread">
              <h1>{ui("My tasks")}</h1>
              <button className="primary" onClick={() => route("Explore")}>
                {ui("New task")}
              </button>
            </div>
            <div className="row search">
              <MagnifyingGlass />
              <input
                aria-label={ui("Find a task")}
                value={filter}
                placeholder={ui("Find a task…")}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>
            <div className="frame">
              {historyRows.length ? (
                voyageRows(historyRows)
              ) : (
                <EmptyState
                  title={ui(filter ? "No matching tasks" : "No tasks here yet")}
                  icon="/logo.png"
                  detail={
                    filter
                      ? "Try a shorter title."
                      : "Ask a research question to begin."
                  }
                >
                  <button
                    className="dark"
                    onClick={() => (filter ? setFilter("") : route("Explore"))}
                  >
                    {ui(filter ? "Clear filter" : "Start a task")}
                  </button>
                </EmptyState>
              )}
            </div>
          </section>
        )}
        {page === "Library" && (
          <section className="wrap sub">
            <div className="row spread">
              <h1>{ui("Library")}</h1>
              <button className="primary" onClick={() => file.current?.click()}>
                {ui("Add PDF")}
              </button>
            </div>
            {library()}
          </section>
        )}
        {page === "Crew" && (
          <Crew
            api={api}
            reviewer={reviewer && data.agy}
            setReviewer={setReviewer}
            modal={modal}
            open={(name, email) => {
              if (name === "How the crew works") {
                explain();
                return;
              }
              setPreferredEmail(email);
              setModal(name);
            }}
          >
            <div className="crew frame">
              {team
                .filter((r) => r !== "Director")
                .map((r) => (
                  <div className="roleChoice" key={r}>
                    <button onClick={() => prefer(r)}>
                      <Portrait role={r} />
                      <h3>{ui(r)}</h3>
                      <p>{ui(roles[r])}</p>
                    </button>
                    <select
                      aria-label={ui(r)}
                      value={
                        available.includes(currentAssignments[r])
                          ? currentAssignments[r]
                          : reviewer && data.agy
                            ? (currentAssignments[r] ??
                              (r === "Critic" ? "Gemini" : "Codex"))
                            : "Codex"
                      }
                      onChange={(e) =>
                        assign({ ...assignments, [r]: e.target.value })
                      }
                    >
                      <option>Codex</option>
                      <option disabled={!reviewer || !data.agy}>Gemini</option>
                      {available.map((name) => (
                        <option key={name}>{name}</option>
                      ))}
                    </select>
                  </div>
                ))}
            </div>
          </Crew>
        )}
        {voyage && chat && (
          <TaskChat
            key={voyage.id + chat.time}
            v={voyage}
            t={chat}
            note={guide}
            setNote={setGuide}
            query={changeQuery}
            setQuery={setChangeQuery}
            select={openChat}
            back={() => openChat()}
            inspect={openPaper}
            act={act}
            busy={busy}
            explain={() => explain(chat)}
            revise={() => requestRevision(chat)}
          />
        )}
        {voyage && turn && !chat && (
          <section className="wrap lab">
            <div className="row spread">
              <button className="textbtn" onClick={() => route("Voyages")}>
                <ArrowLeft /> {ui("My tasks")}
              </button>
              <div className="row">
                {" "}
                <button
                  className="pill chatEntry"
                  onClick={() => openChat(turn.time)}
                >
                  <Chats />
                  {ui("Task history")}
                </button>
                {!!collection.length && (
                  <button
                    className="pill"
                    onClick={() => setModal("Evidence board")}
                  >
                    <Stack />
                    {ui("Evidence board")}
                  </button>
                )}
                <button
                  title={ui("Download task (JSON)")}
                  aria-label={ui("Download task (JSON)")}
                  className="round"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(voyage, null, 2)], {
                        type: "application/json",
                      }),
                      a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = "voyage-" + id + ".json";
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(a.href), 800);
                  }}
                >
                  <DownloadSimple />
                </button>
                <button
                  className="round"
                  aria-label={ui("Task options")}
                  onClick={() => setModal("Task options")}
                >
                  <DotsThree weight="bold" />
                </button>
              </div>
            </div>
            <div className="row labtitle">
              {voyage.factory != null ? (
                <img src="/club.png" className="mini" alt="" />
              ) : (
                <Scenery small scene={voyage.scene} />
              )}
              <h1 title={voyage.title}>{voyage.title}</h1>
            </div>
            {voyage.factory == null &&
              turn.status === "done" &&
              returned.length > 0 && (
                <div className="returned">
                  <span>
                    <img
                      src={vehicleArt(voyage.scene)}
                      title={ui(fleet.balloon)}
                      alt=""
                    />
                    {returned.length}{" "}
                    {returned.length === 1 ? ui("paper") : ui("papers")}{" "}
                    {ui("found")}
                  </span>
                  {reward && (
                    <button
                      className="textbtn"
                      onClick={() => setModal("Hidden gem")}
                    >
                      <img alt="" src="/gem.png" />
                      {ui("Hidden gem")}
                    </button>
                  )}
                  <button
                    className="dark"
                    onClick={() => {
                      changeLib("Search history");
                      route("Library");
                    }}
                  >
                    {ui("Search history")}
                  </button>
                </div>
              )}
            {voyage.factory == null && running && (
              <div className="airlane">
                <img
                  src={vehicleArt(voyage.scene)}
                  title={ui(fleet.balloon)}
                  alt=""
                />
                <span>
                  {next?.kind === "judge"
                    ? ui("Preparing results")
                    : ui(fleet.balloon) +
                      " · " +
                      (voyage.region || "Worldwide")}
                </span>
                <progress
                  aria-label={ui("Voyage progress")}
                  value={turn.steps.filter((s) => s.result).length}
                  max={turn.steps.length}
                />
              </div>
            )}
            <div className="labSwitch tabs">
              {["Research", "Activity", "Sources", "Notes"].map((k) => (
                <button
                  key={k}
                  aria-pressed={mobilePane === k}
                  className={mobilePane === k ? "active" : ""}
                  onClick={() => {
                    if (k !== "Research") setPanel(k);
                    showPane(k);
                  }}
                >
                  {ui(k)}
                </button>
              ))}
            </div>
            <div
              className={
                "labgrid " +
                (mobilePane === "Research" ? "reading" : "inspecting")
              }
            >
              <div className="conversation">
                <div
                  className="frame transcript"
                  role="region"
                  aria-label={ui("Research and decisions")}
                  tabIndex={0}
                >
                  {family && family.length > 1 && (
                    <TaskVersions
                      key={id + family.map((v) => v.id).join()}
                      rows={family}
                      id={id}
                      open={(target) => route("Voyages", target)}
                      saved={voyageRows(family.filter((v) => !("turns" in v)))}
                    />
                  )}
                  {voyage.turns.map((t, i) => {
                    const last = i === voyage.turns.length - 1;
                    const answer =
                      t.steps.filter((s) => s.kind !== "verify").at(-1)
                        ?.result ?? "";
                    const street = timingProposal(t.question, answer);
                    return (
                      <article key={i} id={last ? "latest" : undefined}>
                        <div className="bubble">
                          {t.baseline ? (
                            <>
                              {t.baseline.idea}
                              <br />
                              {t.baseline.feedback}
                            </>
                          ) : (
                            (street?.base.question ?? t.question)
                          )}
                        </div>
                        <div className="row meta">
                          <Portrait role="Director" />
                          <b>{ui("Director")}</b>
                          {!last && t.accepted && (
                            <small>{ui("Accepted")}</small>
                          )}
                          {!last && (
                            <button
                              className="textbtn"
                              aria-label={
                                ui("Task history for request ") + (i + 1)
                              }
                              onClick={() => openChat(t.time)}
                            >
                              <Chats />
                              {ui("Task history")}
                            </button>
                          )}
                          <small>
                            {t.workflow && (
                              <>
                                <button
                                  className="flowName"
                                  title={ui("See how this method works")}
                                  onClick={() => explain(t)}
                                >
                                  {ui(methodLabel(t))}
                                </button>{" "}
                                ·{" "}
                              </>
                            )}
                            {t.revisionOf
                              ? ui("Revision")
                              : ui(modeName(t.mode))}{" "}
                            · {t.sources.length}{" "}
                            {t.sources.length === 1
                              ? ui("source")
                              : ui("sources")}
                          </small>
                        </div>
                        {t.grok && !last && (
                          <details>
                            <summary>{ui("Search with Grok")}</summary>
                            <ScoutReport result={t.grok} />
                          </details>
                        )}
                        {t.version && (
                          <VersionReview
                            t={t}
                            id={voyage.id}
                            busy={busy}
                            act={act}
                          />
                        )}
                        {pendingVersion(t) ? null : t.status === "done" ? (
                          <>
                            {(t.simulation || street) && (
                              <button
                                className="primary"
                                onClick={() =>
                                  window.dispatchEvent(
                                    new CustomEvent("atlas-lab", {
                                      detail: t.time,
                                    }),
                                  )
                                }
                              >
                                {ui("Open simulator")}
                              </button>
                            )}
                            <ReviewCue t={t} />
                            <EvidenceReview t={t} inspect={openPaper} />
                            <SearchTrail t={t} inspect={openPaper} />
                            <Rich
                              value={
                                t.version?.decision === "keep"
                                  ? [
                                      t.version.base.title,
                                      t.version.base.outcome,
                                      t.version.base.assumption,
                                      t.version.base.limit,
                                    ].join("\n\n")
                                  : street?.timing
                                    ? answer.replace(/^TIMING .+$/m, "")
                                    : answer
                              }
                              papers={t.sources}
                              inspect={openPaper}
                            />
                            {!t.evidenceChecks?.length &&
                              t.events?.some((e) => e.checks?.length) && (
                                <button
                                  className="pill citeFlag"
                                  onClick={() => openChat(t.time)}
                                >
                                  <WarningCircle />
                                  {ui("Check citation warnings")}
                                </button>
                              )}
                            {!last &&
                              reviewers.map(
                                (p) =>
                                  t[p] && (
                                    <details key={p}>
                                      <summary>
                                        {cloud[p].name} {ui("review")}
                                      </summary>
                                      <p className="paperText">{t[p]?.text}</p>
                                    </details>
                                  ),
                              )}
                            {last && (
                              <div className="row flex verdict">
                                {!t.sources.length && (
                                  <small>{ui("No papers used.")}</small>
                                )}
                                <details className="extraReview">
                                  <summary>{ui("Optional AI checks")}</summary>
                                  <small>
                                    {ui("Paid checks need approval.")}
                                  </small>
                                  <div className="row flex">
                                    {t.external && voyage.factory == null && (
                                      <button
                                        className="pill"
                                        onClick={() =>
                                          setModal("Search with Grok")
                                        }
                                      >
                                        {t.grok
                                          ? ui("View Grok results")
                                          : ui("Search with Grok")}
                                      </button>
                                    )}{" "}
                                    {reviewers.map((p) => (
                                      <button
                                        key={p}
                                        className="pill"
                                        onClick={() =>
                                          setModal(cloud[p].name + " review")
                                        }
                                      >
                                        {t[p] ? ui("View ") : ""}
                                        {cloud[p].name} {ui("review")}
                                      </button>
                                    ))}
                                  </div>
                                </details>
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            {t.steps[0].result &&
                              (t.checkpoint ? (
                                <details className="planDetails">
                                  <summary>{ui("View plan")}</summary>
                                  <Rich
                                    value={t.steps[0].result}
                                    papers={t.sources}
                                    inspect={openPaper}
                                  />
                                </details>
                              ) : (
                                <Rich
                                  value={t.steps[0].result}
                                  papers={t.sources}
                                  inspect={openPaper}
                                />
                              ))}
                            {(t.routeReason ||
                              t.steps.some(
                                (s) => s.kind === "delegation" && s.result,
                              )) && (
                              <details className="planDetails">
                                <summary>
                                  {ui("Who will do what and why?")}
                                </summary>
                                <p>{t.routeReason}</p>
                                <Rich
                                  value={
                                    t.steps.find((s) => s.kind === "delegation")
                                      ?.result ?? ""
                                  }
                                  papers={t.sources}
                                  inspect={openPaper}
                                />
                              </details>
                            )}
                            {last && (
                              <div className="checkpoint">
                                <div
                                  className="row decisionHeading"
                                  role="status"
                                >
                                  {running ? (
                                    <SpinnerGap className="spin" />
                                  ) : (
                                    <Flag aria-hidden="true" />
                                  )}
                                  <b>
                                    {running
                                      ? ui(roleName(next?.role)) +
                                        " · " +
                                        next?.task
                                      : ui(checkpointTitle(t))}
                                  </b>
                                </div>
                                {running ? (
                                  <button
                                    className="pill"
                                    onClick={() => act({ action: "pause", id })}
                                  >
                                    <Pause />
                                    {ui("Pause")}
                                  </button>
                                ) : (
                                  <>
                                    {next?.role === "Search" && (
                                      <SearchTerms
                                        step={next}
                                        value={changeQuery}
                                        set={setChangeQuery}
                                      />
                                    )}
                                    {t.checkpoint && (
                                      <>
                                        <SearchTrail
                                          t={t}
                                          inspect={openPaper}
                                        />
                                        <button
                                          className="textbtn"
                                          onClick={() => openChat(t.time)}
                                        >
                                          {ui("View findings")}
                                        </button>
                                        <Guidance
                                          t={t}
                                          value={guide}
                                          select={setGuide}
                                        />
                                      </>
                                    )}
                                    {t.clarify && (
                                      <Suggestions
                                        choices={t.clarify.choices}
                                        value={guide}
                                        select={setGuide}
                                      />
                                    )}
                                    {(t.clarify ||
                                      t.checkpoint ||
                                      t.status === "error" ||
                                      t.steps[0].result ||
                                      t.grok ||
                                      guide) && (
                                      <textarea
                                        value={guide}
                                        maxLength={4000}
                                        onChange={(e) =>
                                          setGuide(e.target.value)
                                        }
                                        aria-label={
                                          t.clarify
                                            ? ui("Your answer")
                                            : ui("Guidance for the crew")
                                        }
                                        placeholder={
                                          t.clarify || t.checkpoint
                                            ? ui(
                                                "Choose an option or write your own…",
                                              )
                                            : ui("Add instructions (optional)…")
                                        }
                                      />
                                    )}
                                    <div className="row">
                                      <button
                                        className="primary"
                                        disabled={
                                          busy ||
                                          (!!(t.clarify || t.checkpoint) &&
                                            !guide.trim())
                                        }
                                        onClick={() =>
                                          act(
                                            {
                                              action: "resume",
                                              id,
                                              q: changeQuery,
                                              notes: guide,
                                            },
                                            () => setGuide(""),
                                          )
                                        }
                                      >
                                        <Play weight="fill" />
                                        {outsideAgent(t, next)
                                          ? ui("Review request")
                                          : t.checkpoint
                                            ? ui("Continue")
                                            : t.clarify
                                              ? ui("Continue planning")
                                              : t.status === "waiting"
                                                ? t.mode === "Review plan"
                                                  ? ui("Approve plan")
                                                  : ui("Approve ") +
                                                    roleName(next?.role)
                                                : t.routerFailed
                                                  ? ui("Retry free models")
                                                  : ui("Resume")}
                                      </button>
                                      {next?.kind === "audit" && (
                                        <button
                                          className="pill"
                                          onClick={() =>
                                            act({ action: "skip", id })
                                          }
                                        >
                                          {ui("Skip local check")}
                                        </button>
                                      )}
                                      {(outsideAgent(t, next) ||
                                        (t.status === "error" && t.reviewer)) &&
                                        next?.kind !== "audit" && (
                                          <button
                                            className="pill"
                                            onClick={() =>
                                              act(
                                                {
                                                  action: t.routerFailed
                                                    ? "plans"
                                                    : "solo",
                                                  id,
                                                  notes: guide,
                                                },
                                                () => setGuide(""),
                                              )
                                            }
                                          >
                                            {t.routerFailed
                                              ? ui(
                                                  "Continue with Codex & Gemini",
                                                )
                                              : ui("Finish with Codex")}
                                          </button>
                                        )}
                                      {next?.role === "Search" && (
                                        <button
                                          className="pill"
                                          disabled={busy}
                                          onClick={() =>
                                            act({
                                              action: "skip",
                                              id,
                                              notes: guide,
                                            })
                                          }
                                        >
                                          {ui("Skip search")}
                                        </button>
                                      )}
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                          </>
                        )}
                        {last &&
                          t.external &&
                          voyage.factory == null &&
                          !running &&
                          !t.clarify &&
                          t.status !== "done" && (
                            <button
                              className="textbtn scoutAction"
                              onClick={() => setModal("Search with Grok")}
                            >
                              <Portrait avatar={10} />
                              {t.grok
                                ? ui("View Grok results")
                                : ui("Optional search with Grok")}
                            </button>
                          )}
                        {!last && (
                          <details>
                            <summary>{ui("Earlier steps and sources")}</summary>
                            {t.steps.slice(0, -1).map((s, j) => (
                              <div key={j}>
                                <b>{ui(roleName(s.role))}</b>
                                <Rich
                                  value={s.result || "Unfinished"}
                                  papers={t.sources}
                                  inspect={openPaper}
                                />
                              </div>
                            ))}
                            {t.sources.map(paperRow)}
                          </details>
                        )}
                      </article>
                    );
                  })}
                </div>
                {turn.status === "done" &&
                  (writing === turn.time ? (
                    <>
                      <button
                        className="textbtn returnToReview"
                        onClick={() => {
                          setWriting(undefined);
                        }}
                      >
                        {ui("Back to review")}
                      </button>
                      {composer()}
                    </>
                  ) : (
                    <div className="row reviewActions">
                      {turn.accepted ? (
                        <b role="status">
                          <CheckCircle /> {ui("Answer accepted")}
                        </b>
                      ) : (
                        <button
                          className={needsReview(turn) ? "pill" : "primary"}
                          disabled={busy}
                          onClick={() => act({ action: "accept", id })}
                        >
                          {needsReview(turn) ? (
                            ui("Accept with limits")
                          ) : (
                            <>
                              <Check /> {ui("Accept answer")}
                            </>
                          )}
                        </button>
                      )}
                      <button
                        className={needsReview(turn) ? "primary" : "pill"}
                        onClick={() => requestRevision(turn)}
                      >
                        {ui("Request revision")}
                      </button>
                      <button
                        className="pill"
                        onClick={() => {
                          setWriting(turn.time);
                          requestAnimationFrame(() => input.current?.focus());
                        }}
                      >
                        {question || attached.length
                          ? ui("Continue draft")
                          : ui("Ask a follow-up")}
                      </button>
                    </div>
                  ))}
              </div>
              <aside>
                <div className="tabs">
                  {["Activity", "Sources", "Notes"].map((n) => (
                    <button
                      key={n}
                      aria-pressed={n === panel}
                      className={n === panel ? "active" : ""}
                      onClick={() => setPanel(n)}
                    >
                      {ui(n)}
                      {n === "Sources" ? " " + collection.length : ""}
                    </button>
                  ))}
                </div>
                {panel === "Activity" ? (
                  <>
                    {turn.workflow && (
                      <p>
                        <button
                          className="flowName"
                          onClick={() => explain(turn)}
                        >
                          {ui(methodLabel(turn))}
                        </button>{" "}
                        ·{" "}
                        {ui(
                          voyage.region ||
                            (voyage.factory == null ? "Worldwide" : "Workshop"),
                        )}
                      </p>
                    )}
                    <button
                      className="textbtn"
                      onClick={() => openChat(turn.time)}
                    >
                      <Chats />
                      {ui("View task history")} <ArrowRight />
                    </button>
                    {turn.steps.map((s, i) => (
                      <details className="log" key={turn.time + "-" + i}>
                        <summary>
                          <div className="row">
                            {s.role === "Search" ? (
                              <Globe />
                            ) : (
                              <Portrait role={s.role} />
                            )}
                            <div className="grow">
                              <b>
                                {s.kind === "verify"
                                  ? ui("Check evidence")
                                  : ui(roleName(s.role))}
                                {s.round ? " · " + s.round : ""}
                                {s.batch != null
                                  ? ui(" · Batch ") + (s.batch + 1)
                                  : ""}
                              </b>{" "}
                              {s.role !== "Search" && (
                                <span className="tagline">
                                  {s.provider ||
                                    outsideAgent(turn, s) ||
                                    (freeSpecialist(turn, s)
                                      ? "OpenRouter"
                                      : usesGemini(
                                            s.role,
                                            turn.reviewer,
                                            voyage.factory,
                                            turn.assignments,
                                          )
                                        ? "Gemini"
                                        : voyage.factory != null && i === 0
                                          ? "Club"
                                          : "Codex")}
                                </span>
                              )}
                              <small>{s.task}</small>
                            </div>
                            {s.result ? (
                              <CheckCircle weight="fill" color="#138353" />
                            ) : running && s === next ? (
                              <SpinnerGap className="spin" />
                            ) : (
                              <Clock />
                            )}
                          </div>
                        </summary>
                        <Rich
                          value={s.result || "No result yet."}
                          papers={turn.sources}
                          inspect={openPaper}
                        />
                      </details>
                    ))}
                    <small className="hint">
                      {ui("Check sources before accepting findings.")}
                    </small>
                  </>
                ) : panel === "Sources" ? (
                  <>
                    {turn.sources.map((p, i) => (
                      <div key={p.id} className="sourceNumber">
                        <span>[{i + 1}]</span>
                        {paperRow(p, i)}
                      </div>
                    ))}
                    {!!collection.filter(
                      (p) => !turn.sources.some((t) => t.id === p.id),
                    ).length && <h3>{ui("Earlier sources")}</h3>}
                    {collection
                      .filter((p) => !turn.sources.some((t) => t.id === p.id))
                      .map(paperRow)}
                    {!collection.length && (
                      <p>
                        {ui("Add papers from your library or search online.")}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p>
                      {ui("These notes guide future steps and follow-ups.")}
                    </p>
                    <textarea
                      disabled={running}
                      className="notes"
                      aria-label={ui("Task notes")}
                      placeholder={ui(
                        "Decisions, constraints and open questions…",
                      )}
                      value={text}
                      maxLength={10000}
                      onChange={(e) => setText(e.target.value)}
                    />
                    {voyage.noteStamp && (
                      <small>
                        {voyage.noteStamp.source} ·{" "}
                        {new Date(voyage.noteStamp.at).toLocaleString()}
                      </small>
                    )}
                    <button
                      className="dark"
                      disabled={running || text === voyage.notes}
                      onClick={() => act({ action: "notes", id, notes: text })}
                    >
                      {running
                        ? ui("Pause to edit")
                        : text === voyage.notes
                          ? ui("Saved")
                          : ui("Save notes")}
                    </button>
                    {voyage.turns.flatMap((t, i) =>
                      (t.findings ?? []).map((n, j) => (
                        <div className="boardNote" key={t.time + "-" + j}>
                          <small className="methodNote">
                            {ui("Task")} {i + 1} · {n.source ?? n.role} ·{" "}
                            {n.at
                              ? new Date(n.at).toLocaleString()
                              : ui("Time unavailable")}
                          </small>
                          <Rich
                            value={n.note}
                            papers={t.sources}
                            inspect={openPaper}
                          />
                          {n.records?.length ? (
                            n.records.map((k) => (
                              <button
                                key={k}
                                className="ref"
                                onClick={() => openPaper(t.sources[k - 1])}
                              >
                                [{k}] {t.sources[k - 1].title}
                              </button>
                            ))
                          ) : (
                            <small>
                              {ui(
                                "Check this note against the original evidence.",
                              )}
                            </small>
                          )}
                        </div>
                      )),
                    )}
                  </>
                )}
              </aside>
            </div>
          </section>
        )}
      </main>
      {modal && (
        <Popup
          title={modal}
          parent={views.at(-2)}
          back={() => setViews((path) => path.slice(0, -1))}
          close={() => {
            setModal("");
            setIssue("");
          }}
        >
          {!paper && notice}
          {modal === "Request revision" && turn && voyage && (
            <>
              <RevisionChoices t={turn} change={change} setChange={setChange} />
              <label>
                {ui("What should change?")}
                <textarea
                  className="revisionField"
                  aria-label={ui("What should change?")}
                  rows={3}
                  value={change}
                  maxLength={3600}
                  onChange={(e) => setChange(e.target.value)}
                  placeholder={ui(
                    "Choose a suggestion or write your own instructions…",
                  )}
                />
              </label>
              <small>
                {ui(
                  "Codex uses existing sources. Start a new task to search again.",
                )}
              </small>
              <details>
                <summary>
                  {ui("Sources for this revision (")}
                  {
                    turn.sources.filter(
                      (p) => voyage.board?.[p.id]?.decision !== "Exclude",
                    ).length
                  }
                  )
                </summary>
                {turn.sources
                  .filter((p) => voyage.board?.[p.id]?.decision !== "Exclude")
                  .map((p) => (
                    <button
                      key={p.id}
                      className="ref"
                      onClick={() => openPaper(p)}
                    >
                      {p.title}
                    </button>
                  ))}
              </details>
              <div className="row flex">
                <button
                  className="primary"
                  disabled={!change.trim() || busy}
                  onClick={() =>
                    act(
                      { action: "revise", id, mode, question: change },
                      () => {
                        route("Voyages", id);
                        requestAnimationFrame(() =>
                          document
                            .getElementById("latest")
                            ?.scrollIntoView({ block: "start" }),
                        );
                      },
                    )
                  }
                >
                  {mode === "Step by step"
                    ? ui("Prepare revision")
                    : ui("Revise answer")}
                </button>
                <button className="pill" onClick={() => newResearch(turn)}>
                  {ui("Plan a new task")}
                </button>
              </div>
            </>
          )}
          {modal === "Evidence board" && voyage && (
            <EvidenceBoard
              initial={voyage.board}
              papers={collection}
              locked={running || busy}
              save={(board) =>
                act({ action: "board", id, board }, () => setModal(""))
              }
              open={openPaper}
            />
          )}
          {modal === "Choose your material" && (
            <div className="permission">
              <p>
                {ui(
                  "Only selected files are read. Nothing has been sent to AI.",
                )}
              </p>
              <div className="suggestions">
                <button
                  className="pill"
                  onClick={() => {
                    setModal("");
                    file.current?.click();
                  }}
                >
                  {ui("Choose a PDF")}
                </button>
                <button
                  className="pill"
                  onClick={() => {
                    changeLib("Papers");
                    setModal("Add papers");
                  }}
                >
                  {ui("Choose from library")}
                </button>
                <button
                  className="pill"
                  onClick={() => {
                    setModal("");
                    setPrivateInput(true);
                    setQuestion((q) => q.trimEnd() + "\n");
                    requestAnimationFrame(() => input.current?.focus());
                  }}
                >
                  {ui("Paste de-identified text")}
                </button>
              </div>
            </div>
          )}
          {modal === "Add papers" && library()}

          {modal === "Search with Grok" && voyage && turn && (
            <GrokScout
              key={turn.time}
              voyage={voyage}
              turn={turn}
              updated={refresh}
              draft={(lead) => {
                if (turn.status === "done") {
                  setWriting(turn.time);
                  setQuestion((old) =>
                    [old, lead].filter(Boolean).join("\n\n").slice(0, 4000),
                  );
                  requestAnimationFrame(() => input.current?.focus());
                } else
                  setGuide((old) =>
                    [old, lead].filter(Boolean).join("\n\n").slice(0, 10000),
                  );
                setModal("");
              }}
            />
          )}
          {reviewers.map(
            (p) =>
              modal === cloud[p].name + " review" &&
              voyage &&
              turn && (
                <CloudReview
                  key={p}
                  provider={p}
                  voyage={voyage}
                  turn={turn}
                  updated={refresh}
                  settings={() => drillDown(cloud[p].name + " API")}
                />
              ),
          )}
          {providers.map(
            (p) =>
              modal === cloud[p].name + " API" && (
                <div className="preferences" key={p}>
                  <CloudSettings provider={p} expanded email={preferredEmail} />
                </div>
              ),
          )}
          {modal === "Add agent" && (
            <CustomAgent added={() => setModal("Other agents")} />
          )}
          {modal === "Other agents" && (
            <>
              <IndividualAPIs open={drillDown} />
              {extras.map((name) => (
                <div key={name} className="row spread">
                  <span style={{ overflowWrap: "anywhere" }}>{name}</span>
                  <button
                    className="pill"
                    onClick={async () => {
                      try {
                        await customCall({ action: "remove", label: name });
                        setExtras((xs) => xs.filter((x) => x !== name));
                      } catch (e) {
                        report(e);
                      }
                    }}
                  >
                    {ui("Disconnect")}
                  </button>
                </div>
              ))}
            </>
          )}
          {modal === "Accounts & usage" && (
            <Connections
              other={<IndividualLink open={() => drillDown("Other agents")} />}
              data={data}
              api={api}
              audit={audit}
              setAudit={setAudit}
            />
          )}
          {modal === "Dictate idea" && (
            <Dictation
              cancel={() => setModal("")}
              insert={(text) => {
                setModal("");
                const next = [question.trim(), text].filter(Boolean).join(" ");
                if (next.length <= 4000) setQuestion(next);
                else setIssue(ui("Shorten your brief to 4,000 characters."));
                requestAnimationFrame(() => input.current?.focus());
              }}
            />
          )}
          {modal === "World map" && (
            <MapRoom
              region={region}
              choose={(r) => {
                setRegion(r);
                setModal("");
                input.current?.focus();
              }}
            />
          )}
          {modal === "Hidden gem" && reward && (
            <Discovery
              gem={reward}
              inspect={openPaper}
              save={(p) =>
                act({ action: "save", sources: [p] }, () =>
                  setModal("Gem saved"),
                )
              }
            />
          )}
          {modal === "Gem saved" && (
            <p role="status">{ui("Saved to your library.")}</p>
          )}
          {modal === "How the crew works" && (
            <Methods
              task={voyage?.turns.find((t) => t.time === methodTask)}
              settings={() => setModal("Settings")}
            />
          )}
          {modal === "Home background" && (
            <Backgrounds
              value={background}
              night={night}
              choose={setBackground}
              back={() => setModal("Settings")}
            />
          )}
          {modal === "Settings" && (
            <div className="settingsHome">
              <section className="preferences">
                <h3 className="prefHeading">{ui("Research")}</h3>
                <label className="fieldSetting">
                  <span>{ui("Research field")}</span>
                  <select
                    value={field}
                    onChange={(e) => setField(e.target.value as Field)}
                  >
                    {fields.map((f) => (
                      <option key={f} value={f}>
                        {ui(f)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>{ui("Approval")}</span>
                  <select
                    aria-label={ui("Approval · When to ask me")}
                    value={mode}
                    onChange={(e) => setMode(e.target.value as Mode)}
                  >
                    {modes.map((m) => (
                      <option key={m} value={m}>
                        {ui(modeName(m))}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>
                    {ui("Gemini collaboration")}
                    <small>
                      {data.agy
                        ? ui("Assigns tasks and checks evidence")
                        : ui("Connect Gemini in Accounts & usage")}
                    </small>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={reviewer && data.agy}
                    disabled={!data.agy}
                    onChange={(e) => setReviewer(e.target.checked)}
                  />
                </label>
                <label>
                  <span>{ui("Search online for papers")}</span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={external}
                    onChange={(e) => setExternal(e.target.checked)}
                  />
                </label>
              </section>
              <section className="preferences">
                <h3 className="prefHeading">{ui("Display")}</h3>
                <LanguagePicker />
                <Appearance theme={theme} choose={choose} />
                <label>
                  <span>{ui("Workspace style")}</span>
                  <select
                    value={minimal ? "minimal" : "pixel"}
                    onChange={(e) => setMinimal(e.target.value === "minimal")}
                  >
                    <option value="pixel">{ui("Pixel art")}</option>
                    <option value="minimal">{ui("Minimal")}</option>
                  </select>
                </label>
                {!minimal && (
                  <button
                    className="backgroundSetting"
                    onClick={() => setModal("Home background")}
                  >
                    <span>
                      {ui("Home background")}
                      <small>
                        {background == null
                          ? ui("Shuffle · ") + ui(stops[scene][0])
                          : ui(stops[background][0])}
                      </small>
                    </span>
                    <img src={backdrop(scene, night)} alt="" />
                    <CaretRight />
                  </button>
                )}
              </section>
              <section className="preferences">
                <h3 className="prefHeading">{ui("Accounts & privacy")}</h3>
                <button
                  className="settingLink"
                  onClick={() => drillDown("Research progress")}
                >
                  <span>{ui("Research progress")}</span>
                  <CaretRight />
                </button>
                <button
                  className="settingLink"
                  onClick={() => drillDown("Accounts & usage")}
                >
                  <span>
                    {ui("Accounts & usage")}
                    <small>Codex · Gemini via Antigravity</small>
                  </span>
                  <CaretRight />
                </button>
                <IndividualLink
                  open={() => drillDown("Other agents")}
                  settings
                />
                <button
                  className="settingLink"
                  onClick={() => drillDown("Privacy & document limits")}
                >
                  <span>{ui("Privacy & document limits")}</span>
                  <CaretRight />
                </button>
              </section>
            </div>
          )}
          {modal === "Privacy & document limits" && (
            <div className="preferences">
              <h3 className="prefHeading">{ui("On this Mac")}</h3>
              <p>{ui("Tasks and saved papers stay on this Mac.")}</p>
              <h3 className="prefHeading">{ui("Shared with AI")}</h3>
              <p>
                {ui(
                  "Enabled providers receive prompts, notes and selected excerpts. Leave out private participant data.",
                )}
              </p>
              <h3 className="prefHeading">{ui("Online search")}</h3>
              <p>
                {ui(
                  "Crossref, OpenAlex and Europe PMC receive your search terms.",
                )}
              </p>
              <h3 className="prefHeading">{ui("PDFs")}</h3>
              <p>
                {ui(
                  "Up to 10,500 characters per PDF. Check page numbers in the original.",
                )}
              </p>
            </div>
          )}
          {modal === "Research progress" && (
            <div className="passport">
              <Scenery scene={scene} night={night} />
              <h3>{ui("Research passport")}</h3>
              <div className="row spread">
                <b>
                  {
                    trips.filter((v) =>
                      v.turns.some((t) => t.status === "done"),
                    ).length
                  }{" "}
                  {ui("research trips completed")}
                </b>
                <b>
                  {data.library.length} {ui("papers saved")}
                </b>
              </div>
              <button
                className="primary"
                onClick={() => {
                  if (page !== "Explore") route("Explore");
                  setModal("World map");
                }}
              >
                {ui("World map")}
              </button>
              {continents.map((r) => (
                <div key={r} className="setting">
                  <MapPin />
                  {ui(r)}
                  <span>
                    {
                      trips.filter(
                        (v) =>
                          v.region === r &&
                          v.turns.some((t) => t.status === "done"),
                      ).length
                    }{" "}
                    {ui("research trips")}
                  </span>
                </div>
              ))}
            </div>
          )}
          {modal === "Task options" && voyage && (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  act(
                    {
                      action: "rename",
                      id,
                      q: String(new FormData(e.currentTarget).get("name")),
                    },
                    () => setModal(""),
                  );
                }}
              >
                <input
                  name="name"
                  disabled={running}
                  defaultValue={voyage.title}
                  required
                  maxLength={120}
                />
                <button disabled={running} className="dark">
                  {ui("Rename")}
                </button>
              </form>
              <button
                className="pill danger"
                disabled={running}
                onClick={() => setModal("Delete task?")}
              >
                <Trash />
                {ui(
                  family && family.length > 1
                    ? "Delete this version"
                    : "Delete task",
                )}
              </button>
              {running && <p>{ui("Pause this task before making changes.")}</p>}
            </>
          )}
          {modal === "Delete task?" && (
            <>
              <p>
                {ui(
                  family && family.length > 1
                    ? "Delete only this version and its notes? Other versions stay available."
                    : "Permanently delete this task, notes and history? Saved papers stay in your library.",
                )}
              </p>
              <button
                className="dark"
                onClick={() =>
                  act({ action: "delete", id }, () => route("Voyages"))
                }
              >
                {ui("Delete permanently")}
              </button>
            </>
          )}
        </Popup>
      )}
      {paper && (
        <Popup title={ui("Source details")} close={closePaper}>
          <div className="frame sourceFrame">
            {notice}
            <span className="tagline">
              {paper.origin} · {paper.year || "Undated"}
            </span>
            <h3>{paper.title}</h3>
            <p>{paper.authors}</p>
            <small>{paper.venue}</small>
            <div className="row flex">
              {paper.url && (
                <a
                  href={paper.url}
                  target="_blank"
                  rel="noreferrer"
                  className="pill"
                >
                  {ui("Open original paper")} <ArrowSquareOut />
                </a>
              )}
              {modal !== "Evidence board" && (
                <button className="primary" onClick={() => attach(paper)}>
                  {attached.some((x) => x.id === paper.id)
                    ? ui("Remove from question")
                    : ui("Attach to question")}
                </button>
              )}
              {data.found?.some((p) => p.id === paper.id) && (
                <button
                  className="textbtn"
                  onClick={() =>
                    act({ action: "forgetResult", id: paper.id }, () => {
                      setResults((old) => old.filter((p) => p.id !== paper.id));
                      closePaper();
                    })
                  }
                >
                  {ui("Remove from search history")}
                </button>
              )}
              {data.library.some((p) => p.id === paper.id) ? (
                <button
                  className="textbtn"
                  onClick={() =>
                    act({ action: "forget", id: paper.id }, () => closePaper())
                  }
                >
                  {ui("Remove from library")}
                </button>
              ) : (
                <button
                  className="pill"
                  onClick={() => act({ action: "save", sources: [paper] })}
                >
                  {ui("Save to library")}
                </button>
              )}
            </div>
            <p className="paperText">
              {paper.abstract ||
                "No abstract available. Attach the PDF to review the study findings."}
            </p>
          </div>
        </Popup>
      )}
      {missing && (
        <Popup
          title={ui("Paper text needed")}
          close={() => {
            if (!busy) {
              setMissing(undefined);
              setIssue("");
            }
          }}
        >
          <div className="permission">
            <strong>{missing.sources[missing.index].title}</strong>
            {notice}
            {missing.match ? (
              <>
                <p>
                  {missing.match.origin === "PDF"
                    ? ui("Selected PDF")
                    : ui("Matching abstract")}{" "}
                  · {missing.match.title}
                </p>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => {
                    const sources = missing.sources.slice();
                    sources[missing.index] = missing.match!;
                    missing.proceed(sources);
                  }}
                >
                  {ui("Continue to permissions")}
                </button>
              </>
            ) : (
              <>
                <p>{ui("No readable text yet. The crew is waiting.")}</p>
                {missing.consent && (
                  <p>
                    {missing.consent.detail} <b>{missing.consent.items[0]}</b>
                  </p>
                )}
              </>
            )}
            <div className="row flex">
              <button
                className="pill"
                disabled={busy}
                onClick={() => file.current?.click()}
              >
                {ui("Attach PDF")}
              </button>
              {!missing.match && missing.consent && (
                <button
                  className="pill"
                  disabled={busy}
                  onClick={() => {
                    void act(
                      {
                        action: "findText",
                        sources: [missing.sources[missing.index]],
                        permission: missing.consent!.token,
                      },
                      (res) => {
                        setMissing({
                          ...missing,
                          match: res.match,
                          consent: undefined,
                        });
                        if (!res.match)
                          setIssue(
                            "No matching abstract found. Attach the PDF.",
                          );
                      },
                    );
                  }}
                >
                  {busy ? ui("Searching…") : missing.consent.allow}
                </button>
              )}
            </div>
          </div>
        </Popup>
      )}
      {fileToRead && (
        <Popup
          title={ui("Read this PDF?")}
          close={() => setFileToRead(undefined)}
        >
          <div className="permission">
            <strong>{fileToRead.name}</strong>
            <p>
              {ui("Extract text on this computer and")}{" "}
              {page === "Library" && !modal && !missing
                ? ui("save it in your library")
                : ui("attach it to your draft")}
              {ui(
                ". We’ll ask separately before sharing excerpts with an AI service.",
              )}
            </p>
            <div className="row">
              <button className="pill" onClick={() => setFileToRead(undefined)}>
                {ui("Cancel")}
              </button>
              <button
                className="primary"
                onClick={() => {
                  setFileToRead(undefined);
                  void upload(fileToRead);
                }}
              >
                {ui("Read PDF")}
              </button>
            </div>
          </div>
        </Popup>
      )}
      {pendingAsk && (
        <Popup
          title={
            pendingAsk.ask.kind === "goal"
              ? pendingAsk.ask.question
              : pendingAsk.ask.title
          }
          close={() => askUser(undefined)}
        >
          <Consent
            key={
              pendingAsk.ask.kind === "goal"
                ? pendingAsk.ask.question
                : "permission"
            }
            pending={pendingAsk}
            cancel={() => askUser(undefined)}
          />
        </Popup>
      )}
    </div>
  );
}
