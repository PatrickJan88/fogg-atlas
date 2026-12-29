"use client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "./Language";

type Recognizer = {
  lang: string;
  onresult: (event: { results: SpeechRecognitionResultList }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  abort: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognizer;
  webkitSpeechRecognition?: new () => Recognizer;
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
  const speech = useRef<Recognizer | null>(null);
  const [state, set] = useState<"idle" | "active" | "failed">("idle");
  const browser = window as SpeechWindow;
  const Recognize =
    browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  function stop() {
    const current = speech.current;
    speech.current = null;
    current?.abort();
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) {
        stop();
        set("idle");
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  function start() {
    if (!Recognize || speech.current) return;
    try {
      const session = new Recognize();
      speech.current = session;
      session.lang = language === "en" ? "en-US" : "zh-CN";
      session.onresult = (e) => {
        if (session !== speech.current) return;
        const transcript = e.results[0]?.[0]?.transcript.trim();
        stop();
        if (transcript) insert(transcript);
        else set("failed");
      };
      session.onerror = session.onend = () => {
        if (session !== speech.current) return;
        speech.current = null;
        set("failed");
      };
      session.start();
      set("active");
    } catch {
      stop();
      set("failed");
    }
  }
  return (
    <div className="permission">
      <p role="status">
        {!Recognize || state === "failed"
          ? tr(
              "Speech unavailable. Type or use your device’s dictation.",
              "语音不可用，请输入文字或使用设备听写。",
            )
          : state === "active"
            ? tr("Listening… Pause to finish.", "正在聆听… 停顿即可结束。")
            : tr(
                "Your browser may send audio to its speech service. Leave out private details. Review the text before starting.",
                "浏览器可能把音频发送给语音服务。请勿透露隐私，开始前请核对文字。",
              )}
      </p>
      <div className="row">
        <button
          className="pill"
          onClick={() => {
            stop();
            cancel();
          }}
        >
          {tr("Cancel", "取消")}
        </button>
        {Recognize && state !== "active" && (
          <button className="primary" onClick={start}>
            {tr("Start dictation", "开始听写")}
          </button>
        )}
      </div>
    </div>
  );
}
