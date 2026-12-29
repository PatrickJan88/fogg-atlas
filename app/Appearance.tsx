import { useLanguage } from "./Language";
import { useState, useEffect } from "react";
import { ArrowLeft, Check } from "@phosphor-icons/react";
import { backdrop, cities, stops } from "../lib/model";
import {
  type Theme,
  themes,
  cityAt,
  rotationHours,
  isDark,
  readTheme,
  newYork,
  london,
} from "../lib/appearance";

export function useHomeScene(background: number | null) {
  const [scene, setScene] = useState(newYork);
  useEffect(() => {
    if (background !== null) return;
    let timer: number;
    function update() {
      window.clearTimeout(timer);
      const current = cityAt(cities, new Date());
      setScene(current.scene);
      timer = window.setTimeout(update, current.delay);
    }
    update();
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    window.addEventListener("focus", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("focus", update);
    };
  }, [background]);
  return background ?? scene;
}

export function useAppearance() {
  const [theme, select] = useState<Theme>("Follow system");
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function update() {
      setSystemDark(media.matches);
    }
    function read() {
      select(readTheme(localStorage.getItem("atlas-theme")));
      update();
    }
    read();
    media.addEventListener("change", update);
    window.addEventListener("storage", read);
    window.addEventListener("pageshow", read);
    document.addEventListener("visibilitychange", update);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("storage", read);
      window.removeEventListener("pageshow", read);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  function choose(value: Theme) {
    localStorage.setItem("atlas-theme", value);
    select(value);
  }
  return { theme, night: isDark(theme, systemDark), choose };
}
export function Appearance({
  theme,
  choose,
}: {
  theme: Theme;
  choose: (t: Theme) => void;
}) {
  const { ui } = useLanguage();

  return (
    <label>
      <span>
        {ui("Appearance")}
        {theme === "Follow system" && (
          <small>{ui("Matches your device")}</small>
        )}
      </span>
      <select
        aria-label={ui("Appearance")}
        value={theme}
        onChange={(e) => choose(readTheme(e.target.value))}
      >
        {themes.map((t) => (
          <option key={t} value={t}>
            {ui(t)}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Backgrounds({
  value,
  night,
  choose,
  back,
}: {
  value: number | null;
  night: boolean;
  choose: (id: number | null) => void;
  back: () => void;
}) {
  const { ui } = useLanguage();

  const options = [
    newYork,
    london,
    ...cities.filter((id) => id !== newYork && id !== london),
  ];
  return (
    <div className="cityGallery">
      <button className="textbtn" onClick={back}>
        <ArrowLeft />
        {ui("Settings")}
      </button>
      <button
        className="cityAuto"
        aria-pressed={value === null}
        onClick={() => choose(null)}
      >
        <span>
          {ui("Shuffle cities")}
          <small>
            {ui("Changes every")} {rotationHours} {ui("hours")}
          </small>
        </span>
        {value === null && <Check weight="bold" />}
      </button>
      <p>{ui("Or choose a fixed background.")}</p>
      <div className="cityGrid">
        {options.map((id) => (
          <button
            key={id}
            aria-pressed={value === id}
            onClick={() => choose(id)}
          >
            <img src={backdrop(id, night)} alt="" />
            <span>
              {ui(stops[id][0])}
              {value === id && <Check weight="bold" />}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
