"use client";
import { useId, useState } from "react";
import { useLanguage } from "./Language";

export function subjective(text: string) {
  return /qualitative|trust|stigma|acceptability|satisfaction|comfort|preference|workload|confidence|perceived|experience|perception|attitude|feelings?|usability|信任|定性|质性|污名|偏好|体验|感知|满意|可用性|舒适|负荷|感受/i.test(
    text,
  );
}

function items(question: string, zh: boolean) {
  const mobility = /white cane|walking aid|mobility|盲杖|白杖|出行/i.test(
    question,
  );
  const trust = /trust|confidence|信任|信心/i.test(question);
  const workload = /workload|effort|attention|负荷|注意力/i.test(question);
  const social = /stigma|social|normality|污名|社会|日常/i.test(question);
  const choices = [
    ...(/privacy|personal data|隐私|个人数据/i.test(question)
      ? [
          [
            "I understood which information was collected.",
            "我了解哪些信息被收集。",
          ],
          [
            "I could control how my information was shared.",
            "我可以控制我的信息如何被分享。",
          ],
          [
            "I was comfortable with the amount of information requested.",
            "我可以接受所要求提供的信息量。",
          ],
        ]
      : []),
    ...(/reading|notifications?|阅读|通知/i.test(question)
      ? [
          ["I could follow the main idea of the text.", "我能理解文章的主旨。"],
          [
            "I found it easy to resume reading after a distraction.",
            "受到干扰后，我能轻松恢复阅读。",
          ],
          [
            "I had to reread sections to understand them.",
            "我需要反复阅读部分段落才能理解。",
          ],
        ]
      : []),
    ...(/comfort|satisfaction|acceptability|preference|舒适|满意|偏好/i.test(
      question,
    )
      ? [
          [
            "I was comfortable using this option.",
            "使用这一方案时我感到舒适。",
          ],
          ["I would be happy to use it regularly.", "我愿意经常使用这一方案。"],
        ]
      : []),
    ...(mobility
      ? [
          [
            "I could tell when the cane was signalling an obstacle.",
            "我能判断盲杖何时在提示障碍物。",
          ],
          [
            "I could decide when to change direction.",
            "我能判断何时需要改变方向。",
          ],
          [
            "I could keep my preferred walking pace.",
            "我能以自己喜欢的速度行走。",
          ],
          ["I felt in control of my route.", "我感觉路线由自己掌控。"],
        ]
      : []),
    ...(trust
      ? [
          [
            "I knew when I could rely on the feedback.",
            "我知道何时可以相信反馈。",
          ],
          [
            "I could recognise when the feedback might be wrong.",
            "我能察觉反馈何时可能有误。",
          ],
        ]
      : []),
    ...(social
      ? [
          [
            "I felt comfortable using it around other people.",
            "在人群中使用时我感到自在。",
          ],
          [
            "I felt judged by others while using it.",
            "使用时我感觉他人在评判我。",
          ],
          ["It fit into my everyday routine.", "它符合我的日常习惯。"],
        ]
      : []),
    ...(workload
      ? [
          ["I could concentrate on my main task.", "我能专注于主要任务。"],
          ["I had to remember many details.", "我需要记住很多细节。"],
          ["I felt mentally tired afterwards.", "结束后我感到精神疲惫。"],
        ]
      : []),
    ["I would choose this option again.", "我愿意再次选择这个方案。"],
    ["I understood what to do next.", "我知道下一步该做什么。"],
    ["I could tell whether my action worked.", "我能判断我的操作是否有效。"],
    ["I felt confident completing the task.", "我有信心完成任务。"],
    ["I could recover from mistakes.", "我可以从错误中恢复。"],
    ["This option met my needs.", "这个方案符合我的需要。"],
    ["I could work at my preferred pace.", "我可以按照自己的节奏操作。"],
    ["The task required a lot of mental effort.", "这项任务需要耗费大量精力。"],
    ["I could use this option without help.", "我可以独立使用这个方案。"],
    ["I was satisfied with the experience.", "我对这次体验感到满意。"],
  ];
  return choices.slice(0, 10).map((row) => row[zh ? 1 : 0]);
}

export default function Survey({
  question,
  expanded = false,
}: {
  question: string;
  expanded?: boolean;
}) {
  const { language } = useLanguage(),
    zh = language === "zh-CN",
    tr = (a: string, b: string) => (zh ? b : a);
  const id = useId();
  const [feedback, note] = useState("");
  const [draft, set] = useState(() => items(question, zh)),
    [focus, change] = useState(question),
    [ratings, rate] = useState<Record<number, number>>({});
  const scale = tr(
    "0 Strongly disagree · 5 Neutral · 10 Strongly agree",
    "0 非常不同意 · 5 中立 · 10 非常同意",
  );
  const instruction = tr(
    "Rate one condition at a time. Skip items you cannot judge.",
    "每次评价一个条件。无法判断的题目可以跳过。",
  );
  function download() {
    const data = [
      focus,
      instruction,
      scale,
      ...draft.map(
        (v, i) =>
          i + 1 + ". " + v + "\n0   1   2   3   4   5   6   7   8   9   10",
      ),
      tr("What shaped your ratings?", "哪些经历影响了你的评分？"),
    ].join("\n\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([data], { type: "text/plain;charset=utf-8" }),
    );
    link.download = "survey-draft.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <details className="ratingSurvey" open={expanded || undefined}>
      <summary>{tr("Survey draft · 10 items", "问卷草稿 · 10 题")}</summary>
      <p>
        {tr(
          "Editable draft for human review. Preview ratings are not saved or treated as evidence.",
          "可编辑的问卷草稿。预览评分不会保存或用作证据。",
        )}
      </p>
      <label>
        {tr("Research question", "研究问题")}
        <textarea
          rows={2}
          value={focus}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <div className="exBar">
        <button
          disabled={!focus.trim()}
          onClick={() => {
            set(items(focus, zh));
            rate({});
          }}
        >
          {tr("Regenerate items", "重新生成题目")}
        </button>
        <button
          disabled={!focus.trim() || draft.some((x) => !x.trim())}
          onClick={download}
        >
          {tr("Export blank survey", "导出空白问卷")}
        </button>
        <button onClick={() => rate({})}>
          {tr("Clear ratings", "清除评分")}
        </button>
      </div>
      <p>{instruction}</p>
      {draft.map((item, i) => (
        <fieldset key={i}>
          <legend>
            {tr("Item", "题目")} {i + 1}
          </legend>
          <textarea
            rows={2}
            aria-label={tr("Edit item ", "编辑题目 ") + (i + 1)}
            value={item}
            onChange={(e) => {
              set(draft.map((x, j) => (j === i ? e.target.value : x)));
              rate((prev) => {
                const next = { ...prev };
                delete next[i];
                return next;
              });
            }}
          />
          <div
            className="ratingGrid"
            role="radiogroup"
            aria-label={item}
            aria-describedby={id + i}
          >
            {Array.from({ length: 11 }, (_, n) => (
              <label key={n}>
                <input
                  type="radio"
                  name={id + "-" + i}
                  checked={ratings[i] === n}
                  onChange={() => rate({ ...ratings, [i]: n })}
                />
                <span>{n}</span>
              </label>
            ))}
          </div>
          <small id={id + i}>{scale}</small>
        </fieldset>
      ))}
      {expanded && (
        <label>
          {tr("Researcher feedback", "研究者反馈")}
          <textarea
            value={feedback}
            onChange={(e) => note(e.target.value)}
            placeholder={tr(
              "Private draft notes. Excluded from export.",
              "临时笔记，不会导出。",
            )}
          />
        </label>
      )}
      <p>
        {tr("What shaped your ratings?", "可选追问：哪些经历影响了你的评分？")}
      </p>
    </details>
  );
}
