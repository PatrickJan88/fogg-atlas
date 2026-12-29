import { Globe } from "@phosphor-icons/react";
import { roles } from "../lib/model";

const backgrounds = [
  "#ffbc5f",
  "#98ddc4",
  "#d4b8ff",
  "#ffc181",
  "#b5ccff",
  "#ffa89e",
  "#99d3ff",
  "#cfc3ff",
  "#ffcb68",
  "#f5bcdc",
  "#94dfc8",
  "#fbb497",
  "#9aefea",
];
export default function Portrait({
  role,
  avatar,
}: {
  role?: string;
  avatar?: number;
}) {
  if (role === "Search") return <Globe size={26} />;
  const n =
    avatar ??
    (role === "Head of PM"
      ? 6
      : Math.max(0, Object.keys(roles).indexOf(role || "")));
  return (
    <span className="portrait" style={{ backgroundColor: backgrounds[n] }}>
      <img src={n === 0 ? "/person0.png" : "/crew-" + n + ".png"} alt="" />
    </span>
  );
}
