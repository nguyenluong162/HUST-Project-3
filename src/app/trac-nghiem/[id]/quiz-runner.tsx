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
        <h1 className="text-xl font-semibold">{quiz.topic}</h1>
        <p className="text-sm text-muted">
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
      <ol className="flex flex-col gap-6">
        {quiz.questions.map((q, qi) => (
          <li key={q.id}>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 flex gap-2">
                <span className="font-semibold tabular-nums">Câu {qi + 1}.</span>
              </legend>
              <Markdown>{q.stem}</Markdown>
              <div className="mt-1 grid gap-2">
                {q.options.map((o, oi) => {
                  const chosen = answers[qi] === oi;
                  return (
                    <label
                      key={oi}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2 ${
                        chosen ? "border-accent bg-accent-soft" : "border-line hover:border-accent/50"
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
                        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                          chosen ? "border-accent bg-accent text-white dark:text-black" : "border-line"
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

      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-line bg-background py-3">
        <span className="text-sm tabular-nums text-muted">
          Đã làm {answered}/{quiz.questions.length}
        </span>
        {left !== null && (
          <span
            role="timer"
            aria-label="Thời gian còn lại"
            className={`text-sm font-semibold tabular-nums ${left <= 60 ? "text-rose-600" : ""}`}
          >
            {fmtClock(left)}
          </span>
        )}
        <span className="flex-1" />
        {error && (
          <span role="alert" className="w-full text-sm text-red-600">
            {error}
          </span>
        )}
        {confirm ? (
          <span className="flex items-center gap-3 text-sm">
            <span className="text-muted">Còn {quiz.questions.length - answered} câu chưa làm. Nộp luôn?</span>
            <button type="button" onClick={submit} disabled={submitting} className="font-medium text-accent">
              Nộp
            </button>
            <button type="button" onClick={() => setConfirm(false)} className="text-muted">
              Làm tiếp
            </button>
          </span>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={() => (answered < quiz.questions.length ? setConfirm(true) : submit())}
            className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white disabled:opacity-50 dark:text-black"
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
      <section aria-label="Kết quả" className="rounded-2xl bg-accent-soft px-5 py-4">
        <p className="text-3xl font-semibold tabular-nums">{fmtScore(result.score)} điểm</p>
        <p className="text-sm text-muted">
          Đúng {result.correct}/{result.total} câu
          {result.durationS !== null && ` · ${fmtDuration(result.durationS)}`}
        </p>
        <div className="mt-3 flex gap-3 text-sm">
          <button type="button" onClick={onRetry} className="rounded-full bg-accent px-4 py-1.5 font-medium text-white dark:text-black">
            Làm lại
          </button>
          <Link href="/trac-nghiem" className="rounded-full border border-line bg-background px-4 py-1.5">
            Đề mới
          </Link>
        </div>
      </section>

      <ol className="flex flex-col gap-6">
        {result.items.map((q, qi) => {
          const right = q.chosen === q.answerIndex;
          return (
            <li key={q.id} className="flex flex-col gap-2">
              <p className="flex items-baseline gap-2">
                <span className="font-semibold tabular-nums">Câu {qi + 1}.</span>
                <span className={`text-xs font-semibold uppercase tracking-wide ${right ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                  {right ? "Đúng" : q.chosen < 0 ? "Bỏ trống" : "Sai"}
                </span>
              </p>
              <Markdown>{q.stem}</Markdown>
              <div className="grid gap-2">
                {q.options.map((o, oi) => {
                  const isKey = oi === q.answerIndex;
                  const isWrongPick = oi === q.chosen && !isKey;
                  return (
                    <div
                      key={oi}
                      className={`flex items-start gap-3 rounded-xl border px-3 py-2 ${
                        isKey
                          ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40"
                          : isWrongPick
                            ? "border-rose-500 bg-rose-50 dark:bg-rose-950/40"
                            : "border-line"
                      }`}
                    >
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-line text-xs font-semibold">
                        {LABELS[oi]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <Markdown>{o}</Markdown>
                      </span>
                      {isKey && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Đáp án</span>}
                      {isWrongPick && <span className="text-xs font-medium text-rose-700 dark:text-rose-400">Bạn chọn</span>}
                    </div>
                  );
                })}
              </div>
              <div className="rounded-xl border border-line px-4 py-3 text-sm">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Lời giải</p>
                <Markdown>{q.explanation}</Markdown>
              </div>
              <ReportButton questionId={q.id} initiallyReported={q.reported} />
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

  if (state === "done") return <p className="text-xs text-muted">Đã báo câu này. Cảm ơn bạn!</p>;
  if (state === "idle") {
    return (
      <button type="button" onClick={() => setState("open")} className="self-start text-xs text-muted underline-offset-4 hover:underline">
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
        className="rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-accent"
      />
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-3 text-sm">
        <button type="submit" disabled={state === "sending"} className="font-medium text-accent">
          {state === "sending" ? "Đang gửi…" : "Gửi"}
        </button>
        <button type="button" onClick={() => setState("idle")} className="text-muted">
          Huỷ
        </button>
      </div>
    </form>
  );
}
