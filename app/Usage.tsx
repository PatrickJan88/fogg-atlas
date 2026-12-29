import { useLanguage } from "./Language";
import { settingsZone } from "../lib/appearance";
export type WindowMeter = { percent: number; reset?: number; minutes?: number };
export type ApiUsage = {
  remaining?: number;
  total?: number;
  reset?: number;
  lastTokens?: number;
  stop?: number;
  at?: number;
};
export const when = (value: number) =>
  new Date(value).toLocaleString("en-GB", {
    timeZone: settingsZone,
    timeZoneName: "short",
    hourCycle: "h23",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export function Meter({
  label,
  percent,
  remaining,
  total,
  reset,
}: {
  label: string;
  percent: number;
  remaining?: number;
  total?: number;
  reset?: number;
}) {
  const { ui } = useLanguage();

  const value = Math.min(100, Math.max(0, Math.floor(percent)));
  const detail =
    remaining != null && total != null
      ? remaining.toLocaleString() + " / " + total.toLocaleString() + " · "
      : "";
  return (
    <div className="quotaLine">
      <div>
        <span>{ui(label)}</span>
        <b>
          {detail}
          {value}
          {ui("% left")}
        </b>
      </div>
      <progress
        className={value <= 10 ? "low" : ""}
        max={100}
        value={value}
        aria-label={ui(label) + ui(" remaining")}
        aria-valuetext={detail + value + "% remaining"}
      />
      {reset && (
        <small>
          {ui("Resets")} {when(reset)}
        </small>
      )}
    </div>
  );
}
export function Plans({ windows }: { windows?: WindowMeter[] | null }) {
  const { ui } = useLanguage();

  if (!windows?.length) return <small>{ui("Allowance unavailable")}</small>;
  return (
    <>
      {windows.map((w, i) => (
        <Meter
          key={i}
          label={
            w.minutes === 10080
              ? ui("Weekly plan")
              : w.minutes === 300
                ? ui("5-hour plan")
                : w.minutes
                  ? w.minutes + ui(" min plan")
                  : ui("Plan allowance")
          }
          percent={w.percent}
          reset={w.reset}
        />
      ))}
    </>
  );
}
export function ApiMeter({ usage, free }: { usage?: ApiUsage; free: boolean }) {
  const { ui } = useLanguage();

  const rate =
    usage?.remaining != null &&
    usage.total &&
    usage.reset &&
    usage.reset > Date.now();
  const stopped = usage?.stop && usage.stop > Date.now();
  return (
    <>
      {stopped && (
        <small role="status">
          {ui("Stopped · retry after")} {when(usage.stop!)}
        </small>
      )}
      {rate && (
        <Meter
          label={ui("Token rate limit")}
          remaining={usage!.remaining}
          total={usage!.total}
          percent={(usage!.remaining! * 100) / usage!.total!}
        />
      )}
      {usage?.lastTokens != null && (
        <small>
          {ui("Last call ·")} {usage.lastTokens.toLocaleString()}{" "}
          {ui("tokens used")}
        </small>
      )}
      {!free && !rate && !stopped && (
        <small>{ui("No verified free allowance · paused")}</small>
      )}
    </>
  );
}
