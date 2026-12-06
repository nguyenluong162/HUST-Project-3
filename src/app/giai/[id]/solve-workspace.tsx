"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Markdown } from "@/components/markdown";
import type { SolveMessageView, SolveSessionView } from "@/lib/solve/service";

type Pending = "hint" | "step" | "solution" | "ask" | null;

const VERDICT: Record<string, { label: string; dot: string; text: string }> = {
  correct: { label: "Đúng rồi", dot: "bg-emerald-600", text: "text-emerald-700 dark:text-emerald-400" },
  partial: { label: "Gần đúng", dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-400" },
  incorrect: { label: "Chưa đúng", dot: "bg-rose-500", text: "text-rose-700 dark:text-rose-400" },
  question: { label: "Giải đáp", dot: "bg-sky-500", text: "text-sky-700 dark:text-sky-400" },
};

async function errorMessage(res: Response) {
  const data = await res.json().catch(() => null);
  return data?.error?.message ?? "Có lỗi xảy ra, bạn thử lại nhé.";
}

/** Đọc một response stream dạng text, gọi onChunk với toàn bộ văn bản tới thời điểm đó. */
async function readTextStream(res: Response, onChunk: (text: string) => void) {
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += value;
    onChunk(text);
  }
  return text;
}

export function SolveWorkspace({ initial }: { initial: SolveSessionView }) {
  const [view, setView] = useState(initial);
  const [pending, setPending] = useState<Pending>(null);
  const [error, setError] = useState("");
  const [input, setInput] = useState("");
  const [confirmReveal, setConfirmReveal] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const open = view.status === "open";
  const hintsLeft = view.maxHints - view.hintsUsed;
  const busy = pending !== null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [view.messages.length]);

  function append(...messages: SolveMessageView[]) {
    setView((v) => ({ ...v, messages: [...v.messages, ...messages] }));
  }

  /** Cập nhật nội dung tin nhắn đang stream (tin cuối cùng). */
  function updateLast(content: string) {
    setView((v) => {
      const messages = v.messages.slice();
      messages[messages.length - 1] = { ...messages[messages.length - 1], content };
      return { ...v, messages };
    });
  }

  async function run(kind: Exclude<Pending, null>, fn: () => Promise<void>) {
    if (busy) return;
    setPending(kind);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(null);
    }
  }

  const askHint = () =>
    run("hint", async () => {
      const res = await fetch(`/api/solve/${view.id}/hint`, { method: "POST" });
      if (!res.ok) throw new Error(await errorMessage(res));
      const msg: SolveMessageView = await res.json();
      append(msg);
      setView((v) => ({ ...v, hintsUsed: v.hintsUsed + 1 }));
    });

  const sendStep = (text: string) =>
    run("step", async () => {
      const res = await fetch(`/api/solve/${view.id}/step`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error(await errorMessage(res));
      const data: { messages: SolveMessageView[]; status: SolveSessionView["status"]; finalAnswer: string | null } =
        await res.json();
      setInput("");
      append(...data.messages);
      setView((v) => ({ ...v, status: data.status, finalAnswer: data.finalAnswer ?? v.finalAnswer }));
    });

  const reveal = () =>
    run("solution", async () => {
      setConfirmReveal(false);
      const res = await fetch(`/api/solve/${view.id}/solution`, { method: "POST" });
      if (!res.ok) throw new Error(await errorMessage(res));
      append({ id: `solution-${Date.now()}`, role: "assistant", kind: "solution", content: "", meta: null });
      await readTextStream(res, updateLast);
      setView((v) => ({ ...v, status: v.status === "open" ? "revealed" : v.status }));
    });

  const askMore = (question: string) =>
    run("ask", async () => {
      const res = await fetch(`/api/solve/${view.id}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      if (!res.ok) throw new Error(await errorMessage(res));
      setInput("");
      append(
        { id: `q-${Date.now()}`, role: "user", kind: "question", content: question, meta: null },
        { id: `a-${Date.now()}`, role: "assistant", kind: "answer", content: "", meta: null },
      );
      await readTextStream(res, updateLast);
    });

  function submit() {
    const text = input.trim();
    if (!text || busy) return;
    if (open) sendStep(text);
    else askMore(text);
  }

  const hasSolution = view.messages.some((m) => m.kind === "solution");

  return (
    <div className="flex flex-1 flex-col gap-5">
      <nav className="text-sm">
        <Link href="/" className="text-accent underline-offset-4 hover:underline">
          ← Bài khác
        </Link>
      </nav>

      <section aria-labelledby="problem-title" className="rounded-2xl border border-line px-4 py-4">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          <h1 id="problem-title" className="text-sm font-semibold text-foreground">
            Đề bài
          </h1>
          {view.grade && <span className="rounded-full bg-accent-soft px-2 py-0.5">Lớp {view.grade}</span>}
          {view.topic && <span className="rounded-full bg-accent-soft px-2 py-0.5">{view.topic}</span>}
          {view.problemType && <span className="rounded-full bg-accent-soft px-2 py-0.5">{view.problemType}</span>}
        </div>
        <Markdown>{view.problemText}</Markdown>
      </section>

      {view.messages.length === 0 && open && (
        <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-muted">
          Hãy thử tự làm bước đầu tiên rồi gửi lên, mình sẽ nhận xét. Bí quá thì bấm <strong>Gợi ý</strong>.
        </p>
      )}

      <ol className="flex flex-col gap-3" aria-live="polite">
        {view.messages.map((m) => (
          <li key={m.id}>
            <MessageItem message={m} />
          </li>
        ))}
        {pending === "hint" && <li className="text-sm text-muted">Đang nghĩ gợi ý…</li>}
        {pending === "step" && <li className="text-sm text-muted">Đang xem bài làm của bạn…</li>}
      </ol>

      {view.status === "solved" && (
        <div className="rounded-xl bg-accent-soft px-4 py-3 text-sm">
          <p className="font-semibold">Bạn đã tự giải được bài này!</p>
          {view.finalAnswer && <Markdown>{`Đáp án: ${view.finalAnswer}`}</Markdown>}
        </div>
      )}

      <div ref={endRef} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="sticky bottom-0 mt-auto flex flex-col gap-2 border-t border-line bg-background pb-3 pt-3"
      >
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
          }}
          rows={3}
          aria-label={open ? "Bước giải hoặc câu hỏi" : "Câu hỏi thêm"}
          placeholder={open ? "Viết bước giải, đáp số hoặc câu hỏi…" : "Hỏi thêm về bài này…"}
          className="w-full resize-y rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
        />

        <div className="flex flex-wrap items-center gap-2">
          {open && (
            <button
              type="button"
              onClick={askHint}
              disabled={busy || hintsLeft <= 0}
              className="rounded-full border border-line px-4 py-2 text-sm disabled:opacity-50"
            >
              {hintsLeft > 0 ? `Gợi ý ${view.hintsUsed + 1}/${view.maxHints}` : "Hết gợi ý"}
            </button>
          )}
          {!hasSolution &&
            (confirmReveal ? (
              <span className="flex items-center gap-2 text-sm">
                <span className="text-muted">Xem luôn lời giải?</span>
                <button type="button" onClick={reveal} disabled={busy} className="font-medium text-accent">
                  Xem
                </button>
                <button type="button" onClick={() => setConfirmReveal(false)} className="text-muted">
                  Thôi
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => (open && hintsLeft > 0 ? setConfirmReveal(true) : reveal())}
                disabled={busy}
                className="px-2 py-2 text-sm text-muted underline-offset-4 hover:underline disabled:opacity-50"
              >
                {pending === "solution" ? "Đang trình bày…" : "Xem lời giải"}
              </button>
            ))}
          <span className="flex-1" />
          <button
            type="submit"
            disabled={!input.trim() || busy}
            className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white disabled:opacity-40 dark:text-black"
          >
            Gửi
          </button>
        </div>
        <p className="text-xs text-muted">Ctrl/⌘ + Enter để gửi · AI có thể sai, hãy kiểm tra lại.</p>
      </form>
    </div>
  );
}

function MessageItem({ message: m }: { message: SolveMessageView }) {
  if (m.role === "user") {
    return (
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl bg-accent-soft px-4 py-2">
        <Markdown>{m.content}</Markdown>
      </div>
    );
  }

  if (m.kind === "hint") {
    return (
      <div className="rounded-2xl border border-line px-4 py-3">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-accent">Gợi ý {String(m.meta?.level ?? "")}</p>
        <Markdown>{m.content}</Markdown>
      </div>
    );
  }

  if (m.kind === "feedback") {
    const v = VERDICT[String(m.meta?.verdict)] ?? VERDICT.question;
    return (
      <div className="rounded-2xl border border-line px-4 py-3">
        <p className={`mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${v.text}`}>
          <span aria-hidden className={`size-2 rounded-full ${v.dot}`} />
          {v.label}
        </p>
        <Markdown>{m.content}</Markdown>
      </div>
    );
  }

  if (m.kind === "solution") {
    return (
      <div className="rounded-2xl border border-line px-4 py-4">
        <p className="mb-2 text-sm font-semibold">Lời giải</p>
        {m.content ? <Markdown>{m.content}</Markdown> : <p className="text-sm text-muted">Đang trình bày…</p>}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line px-4 py-3">
      {m.content ? <Markdown>{m.content}</Markdown> : <p className="text-sm text-muted">Đang trả lời…</p>}
    </div>
  );
}
