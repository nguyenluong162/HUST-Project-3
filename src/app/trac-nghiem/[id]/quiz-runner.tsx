"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Markdown } from "@/components/markdown";
import type { QuizResultView, QuizTakeView } from "@/lib/quiz/service";

const LABELS = ["A", "B", "C", "D"];
const DIFFICULTY: Record<string, string> = { de: "Dễ", "trung-binh": "Trung bình", kho: "Khó" };

function fmtDuration(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m ? `${m} phút ${r} giây` : `${r} giây`;
}
function fmtClock(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
const fmtScore = (n: number) => n.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function QuizRunner({ quiz, initialResult }: { quiz: QuizTakeView; initialResult: QuizResultView | null }) {
  const [result, setResult] = useState(initialResult);
  const [round, setRound] = useState(0); // tăng khi làm lại để đặt lại bài làm

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="display text-[2rem] sm:text-[2.75rem]">{quiz.topic}</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Lớp {quiz.grade} · {DIFFICULTY[quiz.difficulty]} · {quiz.questions.length} câu
          {quiz.timeLimitS ? ` · ${Math.round(quiz.timeLimitS / 60)} phút` : ""}
        </p>
      </div>
      {result ? (
        <Result
          result={result}
          onRetry={() => {
            setResult(null);
            setRound((r) => r + 1);
          }}
        />
      ) : (
        <Taking key={round} quiz={quiz} onDone={setResult} />
      )}
    </div>
  );
}

function Taking({ quiz, onDone }: { quiz: QuizTakeView; onDone: (r: QuizResultView) => void }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<number[]>(() => quiz.questions.map(() => -1));
  const [submitting, setSubmitting] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const startedAt = useRef<number | null>(null);
  const [left, setLeft] = useState<number | null>(quiz.timeLimitS);

  const answered = answers.filter((a) => a >= 0).length;

  const submit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const durationS = startedAt.current === null ? null : (Date.now() - startedAt.current) / 1000;
      const res = await fetch(`/api/quizzes/${quiz.id}/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, durationS }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? "Nộp bài không thành công, bạn thử lại nhé.");
      router.replace(`/trac-nghiem/${quiz.id}?ket-qua=${data.attemptId}`, { scroll: false });
      onDone(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  }, [answers, onDone, quiz.id, router, submitting]);

  // Đồng hồ: bắt đầu tính khi mở đề; hết giờ thì tự nộp
  useEffect(() => {
    startedAt.current = Date.now();
    if (!quiz.timeLimitS) return;
    const limit = quiz.timeLimitS;
    const t = setInterval(() => {
      const remain = Math.max(0, limit - Math.floor((Date.now() - startedAt.current!) / 1000));
      setLeft(remain);
    }, 1000);
    return () => clearInterval(t);
  }, [quiz.timeLimitS]);

  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);
  useEffect(() => {
    if (left === 0) void submitRef.current();
  }, [left]);

  return (
    <>
      <ol className="flex flex-col gap-5">
        {quiz.questions.map((q, qi) => (
          <li key={q.id}>
            <fieldset className="panel">
              <legend className="sr-only">Câu {qi + 1}</legend>
              <div className="grid grid-cols-[3rem_1fr] border-b-2 border-ink">
                <span aria-hidden className={`display flex items-start justify-center pt-2.5 text-xl ${answers[qi] >= 0 ? "bg-ink text-paper" : ""}`}>
                  {qi + 1}
                </span>
                <div className="min-w-0 border-l-2 border-ink px-3 py-3">
                  <Markdown>{q.stem}</Markdown>
                </div>
              </div>
              <div className="grid sm:grid-cols-2">
                {q.options.map((o, oi) => {
                  const chosen = answers[qi] === oi;
                  return (
                    <label
                      key={oi}
                      className={`flex min-h-12 cursor-pointer items-center gap-3 border-rule px-3 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-4 has-[:focus-visible]:outline-signal [&:not(:first-child)]:border-t-2 sm:[&:nth-child(2)]:border-t-0 sm:[&:nth-child(even)]:border-l-2 ${
                        chosen ? "bg-signal-wash" : "hover:bg-wash"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={chosen}
                        onChange={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                        className="sr-only"
                      />
                      <span
                        aria-hidden
                        className={`flex size-7 shrink-0 items-center justify-center border-2 text-sm font-bold ${
                          chosen ? "border-ink bg-signal text-[#0b1f3a]" : "border-ink"
                        }`}
                      >
                        {LABELS[oi]}
                      </span>
                      <span className="sr-only">{LABELS[oi]}.</span>
                      <span className="min-w-0 flex-1">
                        <Markdown>{o}</Markdown>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      <div className="sticky bottom-[var(--dock,0px)] flex flex-wrap items-center gap-3 border-t-2 border-ink bg-paper py-3">
        <span className="text-sm font-semibold">
          Đã làm {answered}/{quiz.questions.length}
        </span>
        {left !== null && (
          <span
            role="timer"
            aria-label="Thời gian còn lại"
            className={`tag text-sm ${left <= 60 ? "border-bad bg-bad-wash text-bad" : ""}`}
          >
            {fmtClock(left)}
          </span>
        )}
        <span className="flex-1" />
        {error && (
          <span role="alert" className="alert w-full">
            {error}
          </span>
        )}
        {confirm ? (
          <span className="flex items-center gap-3 text-sm">
            <span className="font-semibold">Còn {quiz.questions.length - answered} câu chưa làm. Nộp luôn?</span>
            <button type="button" onClick={() => setConfirm(false)} className="btn btn-sm">
              Làm tiếp
            </button>
            <button type="button" onClick={submit} disabled={submitting} className="btn btn-sm btn-ink">
              Nộp
            </button>
          </span>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={() => (answered < quiz.questions.length ? setConfirm(true) : submit())}
            className="btn btn-primary"
          >
            {submitting ? "Đang chấm…" : "Nộp bài"}
          </button>
        )}
      </div>
    </>
  );
}

function Result({ result, onRetry }: { result: QuizResultView; onRetry: () => void }) {
  return (
    <>
      <section aria-label="Kết quả" className="panel grid grid-cols-[auto_1fr]">
        <p className="display flex flex-col items-center justify-center bg-ink px-5 py-4 text-paper">
          <span className="text-[3.5rem]">{fmtScore(result.score)}</span>
          <span className="mt-1 text-sm">điểm</span>
        </p>
        <div className="flex flex-col justify-center gap-3 border-l-2 border-ink px-4 py-4">
        <p className="text-[0.9375rem] font-semibold">
          Đúng {result.correct}/{result.total} câu
          {result.durationS !== null && ` · ${fmtDuration(result.durationS)}`}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onRetry} className="btn btn-sm btn-primary">
            Làm lại
          </button>
          <Link href="/trac-nghiem/tao" className="btn btn-sm">
            Đề mới
          </Link>
        </div>
        </div>
      </section>

      <ol className="flex flex-col gap-6">
        {result.items.map((q, qi) => {
          const right = q.chosen === q.answerIndex;
          // Câu admin đã gỡ vì sai: vẫn hiện để đối chiếu, không tô đúng/sai, không tính điểm
          const status = q.removed ? "Đã gỡ" : right ? "Đúng" : q.chosen < 0 ? "Bỏ trống" : "Sai";
          const statusBg = q.removed ? "bg-ink-soft" : right ? "bg-ok" : "bg-bad";
          return (
            <li key={q.id} className="flex flex-col gap-2">
              <div className="panel">
              <div className="grid grid-cols-[3rem_1fr] border-b-2 border-ink">
                <span className={`display flex flex-col items-center justify-start pt-2.5 text-xl text-paper ${statusBg}`}>
                  {qi + 1}
                  <span className="mt-1 font-sans text-[0.625rem] font-bold">{status}</span>
                </span>
                <div className="min-w-0 border-l-2 border-ink px-3 py-3">
                  <Markdown>{q.stem}</Markdown>
                </div>
              </div>
              <div className="grid">
                {q.options.map((o, oi) => {
                  // Câu đã gỡ: đáp án cũ có thể sai, không tô
                  const isKey = !q.removed && oi === q.answerIndex;
                  const isWrongPick = !q.removed && oi === q.chosen && !isKey;
                  return (
                    <div
                      key={oi}
                      className={`flex min-h-12 items-center gap-3 px-3 py-2 [&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule ${
                        isKey ? "bg-ok-wash" : isWrongPick ? "bg-bad-wash" : ""
                      }`}
                    >
                      <span
                        className={`flex size-7 shrink-0 items-center justify-center border-2 text-sm font-bold ${
                          isKey ? "border-ok bg-ok text-paper" : isWrongPick ? "border-bad bg-bad text-paper" : "border-ink"
                        }`}
                      >
                        {LABELS[oi]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <Markdown>{o}</Markdown>
                      </span>
                      {isKey && <span className="text-xs font-bold text-ok">Đáp án</span>}
                      {isWrongPick && <span className="text-xs font-bold text-bad">Bạn chọn</span>}
                    </div>
                  );
                })}
              </div>
              <div className="border-t-2 border-ink bg-wash px-3 py-3 text-sm">
                <p className="mb-1 text-xs font-bold">Lời giải</p>
                <Markdown>{q.explanation}</Markdown>
              </div>
              </div>
              {q.removed ? (
                <p className="text-xs text-ink-soft">Câu này đã được gỡ vì có lỗi, không tính vào điểm.</p>
              ) : (
                <ReportButton questionId={q.id} initiallyReported={q.reported} />
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function ReportButton({ questionId, initiallyReported }: { questionId: string; initiallyReported: boolean }) {
  const [state, setState] = useState<"idle" | "open" | "sending" | "done">(initiallyReported ? "done" : "idle");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (state === "done") return <p className="text-xs text-ink-soft">Đã báo câu này. Cảm ơn bạn!</p>;
  if (state === "idle") {
    return (
      <button type="button" onClick={() => setState("open")} className="self-start text-xs font-semibold text-ink-soft underline decoration-rule decoration-2 underline-offset-4 hover:text-ink">
        Báo câu hỏi sai
      </button>
    );
  }
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        setError("");
        const res = await fetch(`/api/questions/${questionId}/report`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: reason.trim() || null }),
        });
        if (res.ok) setState("done");
        else {
          setError("Chưa gửi được, bạn thử lại nhé.");
          setState("open");
        }
      }}
    >
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={500}
        rows={2}
        placeholder="Sai ở đâu? (không bắt buộc)"
        aria-label="Lý do báo sai"
        className="field text-sm"
      />
      {error && <p role="alert" className="alert">{error}</p>}
      <div className="flex gap-3 text-sm">
        <button type="button" onClick={() => setState("idle")} className="btn btn-sm">
          Huỷ
        </button>
        <button type="submit" disabled={state === "sending"} className="btn btn-sm btn-ink">
          {state === "sending" ? "Đang gửi…" : "Gửi báo cáo"}
        </button>
      </div>
    </form>
  );
}
