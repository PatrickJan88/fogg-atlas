import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Paper } from "../lib/model";

export default function Rich({
  value,
  papers,
  inspect,
}: {
  value: string;
  papers: Paper[];
  inspect: (p: Paper) => void;
}) {
  return (
    <div className="rich">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: () => null,
          a: ({ href, children }) => {
            const num = href?.match(/^#paper(\d+)$/)?.[1],
              p = num && papers[Number(num) - 1];
            return p ? (
              <button className="ref" onClick={() => inspect(p)}>
                {children}
              </button>
            ) : (
              <>{children}</>
            );
          },
        }}
      >
        {value.replace(/\[(\d+(?:,\s*\d+)*)\](?!\()/g, (_, nums: string) =>
          nums
            .split(",")
            .map((n) => n.trim())
            .map((n) =>
              papers[Number(n) - 1]
                ? "[[" + n + "]](#paper" + n + ")"
                : "[" + n + "]",
            )
            .join(" "),
        )}
      </Markdown>
    </div>
  );
}
