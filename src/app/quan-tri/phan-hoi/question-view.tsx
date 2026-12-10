import { Markdown } from "@/components/markdown";
import type { ReportedQuestion } from "@/lib/admin/review";

export const REVIEW_STATUS: Record<string, string> = { hidden: "Đã gỡ", fixed: "Đã sửa", dismissed: "Câu đúng" };
const LABELS = ["A", "B", "C", "D"];

/** Câu trắc nghiệm kèm lý do bị báo, đáp án hiện tại và lời giải. */
export function QuestionView({ q }: { q: Pick<ReportedQuestion, "stem" | "options" | "answerIndex" | "explanation" | "reportReason"> }) {
  return (
    <>
      <p className="border-l-4 border-signal bg-signal-wash px-3 py-2 text-sm">
        <span className="font-semibold">Lý do báo: </span>
        {q.reportReason || <span className="text-ink-soft">(không ghi)</span>}
      </p>
      <div className="text-[0.9375rem]">
        <Markdown>{q.stem}</Markdown>
      </div>
      <ul className="border-2 border-ink">
        {q.options.map((o, i) => {
          const key = i === q.answerIndex;
          return (
            <li
              key={i}
              className={`flex min-h-11 items-center gap-3 px-3 py-1.5 text-sm [&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule ${key ? "bg-ok-wash" : ""}`}
            >
              <span className={`flex size-7 shrink-0 items-center justify-center border-2 font-bold ${key ? "border-ok bg-ok text-paper" : "border-ink"}`}>
                {LABELS[i]}
              </span>
              <span className="min-w-0 flex-1">
                <Markdown>{o}</Markdown>
              </span>
              {key && <span className="text-xs font-bold text-ok">Đáp án hiện tại</span>}
            </li>
          );
        })}
      </ul>
      <details className="text-sm">
        <summary className="cursor-pointer text-xs font-bold text-ink-soft">Lời giải</summary>
        <div className="mt-1 border-l-4 border-rule pl-3">
          <Markdown>{q.explanation}</Markdown>
        </div>
      </details>
    </>
  );
}
