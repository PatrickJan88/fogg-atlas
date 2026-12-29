"use client";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CaretDown, Check, Globe } from "@phosphor-icons/react";
import zhCN from "../lib/zh-CN.json";

type Language = "en" | "zh-CN";
const key = "atlas-language";
const messages: Record<string, string> = zhCN;
const read = (): Language => {
  try {
    return localStorage.getItem(key) === "zh-CN" ? "zh-CN" : "en";
  } catch {
    return "en";
  }
};

// Translate authored interface copy only. The content of papers, prompts,
// notes and provider replies stays in the source language.
function chinese(text: string) {
  const clean = text.trim();
  if (Object.hasOwn(messages, clean))
    return text.replace(clean, () => messages[clean]);
  if (text.startsWith("Your request · “"))
    return text.replace("Your request", "你的请求");
  if (/^(Codex and Gemini|Codex) may receive these items/.test(text))
    return text
      .replace("Codex and Gemini", "Codex 和 Gemini")
      .replace(" may receive these items", " 可能收到上述内容")
      .replace(", including excerpts", "，包括摘录")
      .replace(
        ". A local reviewer may also check excerpts",
        "。本地评审也可能查看摘录",
      )
      .replace(". Saved on this computer. ", "。内容保存在本机。")
      .replace("Online paper search is off.", "在线论文检索已关闭。")
      .replace(
        "Search terms may go to Crossref, OpenAlex and Europe PMC.",
        "检索词可能发送给 Crossref、OpenAlex 和 Europe PMC。",
      )
      .replace(" Remove identifying details if needed.", "请移除身份信息。");
  if (/^(Google|GitHub) sign-in is unavailable/.test(text))
    return text
      .replace(" sign-in is unavailable.", " 暂时无法登录。")
      .replace(" Use email for now.", "请先使用邮箱。");
  return text;
}
const LanguageContext = createContext({
  language: "en" as Language,
  setLanguage: (_value: Language) => {},
  ui: (text: string) => text,
});
export const useLanguage = () => useContext(LanguageContext);
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, set] = useState<Language>("en");
  useEffect(() => {
    const sync = () => set(read());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const value = useMemo(
    () => ({
      language,
      setLanguage(next: Language) {
        set(next);
        try {
          localStorage.setItem(key, next);
        } catch {
          /* Session only. */
        }
      },
      ui: language === "zh-CN" ? chinese : (s: string) => s,
    }),
    [language],
  );
  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

const languages = [
  { code: "en", label: "English" },
  { code: "zh-CN", label: "简体中文" },
] as const;

export function LanguagePicker({ footer = false }: { footer?: boolean }) {
  const { language, setLanguage } = useLanguage();
  const label = language === "en" ? "Language" : "语言";
  const current = languages.findIndex((item) => item.code === language);
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const [open, setOpen] = useState(false);
  const [above, setAbove] = useState(footer);

  function focusItem(index: number) {
    items.current[(index + languages.length) % languages.length]?.focus();
  }
  function show(index: number) {
    const bottom = trigger.current!.getBoundingClientRect().bottom;
    setAbove(footer || (bottom > 160 && innerHeight - bottom < 125));
    setOpen(true);
    requestAnimationFrame(() => focusItem(index));
  }
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return (
    <div
      className={footer ? "languagePicker languageFooter" : "languagePicker"}
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="languageTrigger"
        aria-label={footer ? label + " " + languages[current].label : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? close() : show(current))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            show(e.key === "ArrowUp" ? languages.length - 1 : current);
          }
        }}
      >
        {!footer && label + " "}
        <span>
          {footer && <Globe aria-hidden="true" size={16} />}
          {languages[current].label}
          <CaretDown aria-hidden="true" size={13} />
        </span>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          className={"languageMenu" + (above ? " above" : "")}
          onKeyDown={(e) => {
            const index = items.current.findIndex(
              (el) => el === document.activeElement,
            );
            switch (e.key) {
              case "ArrowDown":
                focusItem(index + 1);
                break;
              case "ArrowUp":
                focusItem(index - 1);
                break;
              case "Home":
                focusItem(0);
                break;
              case "End":
                focusItem(-1);
                break;
              case "Escape":
                close();
                e.stopPropagation();
                break;
              case "Tab":
                close();
                return;
              default: {
                if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey)
                  return;
                const match = languages.findIndex(
                  (item) =>
                    item.label.toLowerCase().startsWith(e.key.toLowerCase()) ||
                    item.code.startsWith(e.key.toLowerCase()),
                );
                if (match < 0) return;
                focusItem(match);
              }
            }
            e.preventDefault();
          }}
        >
          {languages.map(({ code, label }, index) => (
            <button
              type="button"
              key={code}
              lang={code}
              role="menuitemradio"
              tabIndex={-1}
              ref={(node) => {
                items.current[index] = node;
              }}
              aria-checked={language === code}
              onClick={() => {
                setLanguage(code);
                close();
              }}
            >
              {label}
              {language === code && (
                <Check size={16} weight="bold" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
