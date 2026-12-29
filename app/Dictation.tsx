"use client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "./Language";

type Session = {
  lang: string;
  processLocally?: boolean;
  interimResults: boolean;
  continuous: boolean;
  onstart: () => void;
  onresult: (event: { results: SpeechRecognitionResultList }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechOptions = { langs: string[]; processLocally: true };
type Recognition = {
  new (): Session;
  available?: (options: SpeechOptions) => Promise<string>;
  install?: (options: SpeechOptions) => Promise<boolean>;
};
type SpeechWindow = Window & {
  SpeechRecognition?: Recognition;
  webkitSpeechRecognition?: Recognition;
};
export function Dictation({
  insert,
  cancel,
}: {
  insert: (text: string) => void;
  cancel: () => void;
}) {
  const { language } = useLanguage();
  const tr = (en: string, zh: string) => (language === "en" ? en : zh);
  const browser = window as SpeechWindow;
  const Recognize =
    browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  const active = useRef<Session | null>(null),
    timer = useRef<number | undefined>(undefined);
  const [state, set] = useState<"idle" | "starting" | "listening" | "ending">(
    "idle",
  );
  const [text, write] = useState(""),
    [error, warn] = useState("");
  const lang = language === "en" ? "en-US" : "zh-CN";
  const [local, availability] = useState("unknown");
  useEffect(() => {
    let live = true;
    Recognize?.available?.({ langs: [lang], processLocally: true })
      .then((value) => {
        if (live) availability(value);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [lang, Recognize]);
  async function install() {
    availability("installing");
    try {
      if (await Recognize?.install?.({ langs: [lang], processLocally: true })) {
        availability("available");
        warn("");
        return;
      }
    } catch {}
    availability("downloadable");
    warn(tr("Language download failed.", "语言包下载失败。"));
  }
  function abort() {
    clearTimeout(timer.current);
    const session = active.current;
    active.current = null;
    session?.abort();
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) {
        abort();
        set("idle");
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      abort();
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  const fallback = tr(
    "Use device dictation in the text box below or type your idea.",
    "请使用设备听写或在下方输入想法。",
  );
  function start() {
    if (!Recognize || active.current) return;
    warn("");
    const prefix = text.trim();
    function fail(code: string) {
      abort();
      set("idle");
      warn(
        code === "not-allowed" || code === "service-not-allowed"
          ? tr(
              "Allow microphone and speech access in your browser and system settings.",
              "请在浏览器与系统设置中允许麦克风和语音识别。",
            )
          : code === "audio-capture"
            ? tr("Check your microphone input.", "请检查麦克风输入。")
            : code === "no-speech"
              ? tr("No speech detected. Try again.", "未检测到语音，请重试。")
              : tr(
                  "Speech recognition did not respond.",
                  "语音识别服务未响应。",
                ),
      );
    }
    try {
      const session = new Recognize();
      active.current = session;
      session.lang = lang;
      if (local === "available") session.processLocally = true;
      session.interimResults = true;
      session.continuous = false;
      let heard = "";
      function finish() {
        if (active.current !== session) return;
        abort();
        set("idle");
        if (!heard) fail("no-speech");
      }
      session.onstart = () => {
        if (active.current !== session) return;
        clearTimeout(timer.current);
        set("listening");
        timer.current = window.setTimeout(finish, 60000);
      };
      session.onresult = (e) => {
        if (active.current !== session) return;
        const parts = Array.from(e.results);
        const current = parts
          .map((r) => r[0]?.transcript.trim())
          .filter(Boolean)
          .join(language === "en" ? " " : "");
        if (current) {
          heard = current;
          write([prefix, current].filter(Boolean).join(" "));
        }
        if (current && parts.every((r) => r.isFinal)) finish();
      };
      session.onend = finish;
      session.onerror = (e) => {
        if (active.current === session) fail(e.error);
      };
      set("starting");
      timer.current = window.setTimeout(() => fail("timeout"), 15000);
      session.start();
    } catch {
      fail("not-allowed");
    }
  }
  return (
    <div className="permission">
      <p role="status">
        {error ||
          (!Recognize
            ? fallback
            : state === "starting"
              ? tr("Waiting for microphone…", "正在等待麦克风…")
              : state === "listening"
                ? tr("Listening…", "正在聆听…")
                : state === "ending"
                  ? tr("Finishing…", "正在完成…")
                  : text
                    ? tr("Review your text.", "请核对文字。")
                    : local === "available"
                      ? tr(
                          "Speech recognition runs on this device.",
                          "语音识别在本机运行。",
                        )
                      : local === "installing"
                        ? tr("Downloading language…", "正在下载语言包…")
                        : tr(
                            "Your browser may send audio to its speech service. Leave out private details.",
                            "浏览器可能把音频发送给语音服务。请勿透露隐私。",
                          ))}
      </p>
      {error && <small>{fallback}</small>}
      {local === "downloadable" && Recognize?.install && state === "idle" && (
        <button className="textbtn" onClick={install}>
          {tr("Download offline speech recognition", "下载离线语音识别包")}
        </button>
      )}
      <textarea
        aria-label={tr("Transcript", "听写内容")}
        value={text}
        readOnly={state !== "idle"}
        maxLength={4000}
        onChange={(e) => write(e.target.value)}
      />
      <div className="row flex">
        <button
          className="pill"
          onClick={() => {
            abort();
            cancel();
          }}
        >
          {tr("Cancel", "取消")}
        </button>
        {Recognize && local !== "installing" && state === "idle" && (
          <button className="pill" onClick={start}>
            {tr("Start dictation", "开始听写")}
          </button>
        )}
        {state === "listening" && (
          <button
            className="primary"
            onClick={() => {
              const current = active.current;
              if (!current) return;
              set("ending");
              clearTimeout(timer.current);
              timer.current = window.setTimeout(() => current.onend(), 2000);
              try {
                current.stop();
              } catch {
                current.onend();
              }
            }}
          >
            {tr("Finish", "完成")}
          </button>
        )}
        {state === "idle" && text.trim() && (
          <button className="primary" onClick={() => insert(text.trim())}>
            {tr("Use text", "使用文字")}
          </button>
        )}
      </div>
    </div>
  );
}
