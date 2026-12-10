"use client";

import { useActionState, useState } from "react";
import { Markdown } from "@/components/markdown";
import type { ReviewActionState } from "./actions";

type Action = (prev: ReviewActionState, form: FormData) => Promise<ReviewActionState>;

function Result({ state }: { state: ReviewActionState }) {
  if (state.error) return <p role="alert" className="text-sm font-semibold text-bad">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm font-semibold text-ok">{state.ok}</p>;
  return null;
}

/** Đánh dấu một phản hồi đã xem / chờ xem lại. */
export function FeedbackReviewButton({ reviewed, action: act }: { reviewed: boolean; action: Action }) {
  const [state, action, pending] = useActionState<ReviewActionState, FormData>(act, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={pending} className={`btn btn-sm ${reviewed ? "" : "btn-ink"}`}>
        {pending ? "Đang lưu…" : reviewed ? "Chuyển về chờ xem" : "Đã xem"}
      </button>
      <Result state={state} />
    </form>
  );
}

/** Gỡ câu / câu đúng (bỏ qua) / khôi phục câu đã gỡ. */
export function QuestionActions({ hidden, pending: isPending, action: act }: { hidden: boolean; pending: boolean; action: Action }) {
  const [state, action, pending] = useActionState<ReviewActionState, FormData>(act, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      {hidden ? (
        <button type="submit" name="op" value="restore" disabled={pending} className="btn btn-sm">
          Khôi phục câu
        </button>
      ) : (
        <>
          <button type="submit" name="op" value="hide" disabled={pending} className="btn btn-sm border-bad text-bad">
            Gỡ câu khỏi đề
          </button>
          {isPending && (
            <button type="submit" name="op" value="dismiss" disabled={pending} className="btn btn-sm">
              Câu đúng, bỏ qua
            </button>
          )}
        </>
      )}
      <Result state={state} />
    </form>
  );
}

const LABELS = ["A", "B", "C", "D"];

/** Sửa đề, 4 phương án, đáp án đúng và lời giải; xem trước công thức ngay dưới ô nhập. */
export function QuestionEditForm({
  initial,
  action: act,
}: {
  initial: { stem: string; options: string[]; answerIndex: number; explanation: string };
  action: Action;
}) {
  const [state, action, pending] = useActionState<ReviewActionState, FormData>(act, {});
  const [stem, setStem] = useState(initial.stem);
  const [options, setOptions] = useState(initial.options);
  const [answer, setAnswer] = useState(initial.answerIndex);
  const [explanation, setExplanation] = useState(initial.explanation);

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="op" value="fix" />
      <label className="flex flex-col gap-1.5">
        <span className="field-label">Đề bài</span>
        <textarea name="stem" required rows={3} maxLength={2000} value={stem} onChange={(e) => setStem(e.target.value)} className="field py-2" />
        <Preview text={stem} />
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="field-label mb-1.5">Phương án (chọn đáp án đúng)</legend>
        {options.map((o, i) => (
          <div key={i} className="grid grid-cols-[auto_1fr] items-start gap-3">
            <label className={`mt-1.5 flex size-9 cursor-pointer items-center justify-center border-2 font-bold ${answer === i ? "border-ok bg-ok text-paper" : "border-ink"}`}>
              <input type="radio" name="answerIndex" value={i} checked={answer === i} onChange={() => setAnswer(i)} className="sr-only" />
              <span aria-hidden>{LABELS[i]}</span>
              <span className="sr-only">Đáp án đúng là {LABELS[i]}</span>
            </label>
            <div className="flex min-w-0 flex-col gap-1">
              <input
                name={`option${i}`}
                required
                maxLength={500}
                aria-label={`Phương án ${LABELS[i]}`}
                value={o}
                onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
                className="field"
              />
              <Preview text={o} />
            </div>
          </div>
        ))}
      </fieldset>

      <label className="flex flex-col gap-1.5">
        <span className="field-label">Lời giải</span>
        <textarea
          name="explanation"
          required
          rows={4}
          maxLength={4000}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          className="field py-2"
        />
        <Preview text={explanation} />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Đang lưu…" : "Lưu câu đã sửa"}
        </button>
        <Result state={state} />
      </div>
      <p className="text-xs text-ink-soft">Lưu xong, các bài đã nộp của đề này được chấm lại theo đáp án mới.</p>
    </form>
  );
}

function Preview({ text }: { text: string }) {
  if (!/[$\\]/.test(text)) return null; // chỉ xem trước khi có công thức
  return (
    <div className="border-l-4 border-rule bg-wash px-3 py-1 text-sm">
      <Markdown>{text}</Markdown>
    </div>
  );
}
