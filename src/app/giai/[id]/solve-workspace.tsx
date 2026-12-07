"use client";

import { useEffect, useRef, useState } from "react";
import { FeedbackBar } from "@/components/feedback-bar";
import { Markdown } from "@/components/markdown";
import type { SolveMessageView, SolveSessionView } from "@/lib/solve/service";

type Pending = "hint" | "step" | "solution" | "ask" | null;

const VERDICT: Record<string, { label: string; cell: string; icon: "check" | "half" | "cross" | "ask" }> = {
  correct: { label: "Đúng rồi", cell: "bg-ok text-paper", icon: "check" },
  partial: { label: "Gần đúng", cell: "bg-warn text-paper", icon: "half" },
  incorrect: { label: "Chưa đúng", cell: "bg-bad text-paper", icon: "cross" },
  question: { label: "Giải đáp", cell: "bg-ink text-paper", icon: "ask" },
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
      // Mã thật của tin nhắn (header X-Message-Id) để gắn đánh giá; thiếu thì dùng mã tạm và ẩn nút đánh giá
      const id = res.headers.get("X-Message-Id") ?? `tmp-solution-${Date.now()}`;
      append({ id, role: "assistant", kind: "solution", content: "", meta: null });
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
        { id: res.headers.get("X-Message-Id") ?? `tmp-a-${Date.now()}`, role: "assistant", kind: "answer", content: "", meta: null },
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
    <div className="flex flex-1 flex-col gap-4">
      <section aria-labelledby="problem-title" className="panel">
        <div className="flex min-h-12 flex-wrap items-center gap-2 border-b-2 border-ink px-3 py-2">
          <h1 id="problem-title" className="display mr-auto text-lg">
            Đề bài
          </h1>
          {view.grade && <span className="tag">Lớp {view.grade}</span>}
          {view.topic && <span className="tag border-rule">{view.topic}</span>}
          {view.problemType && <span className="tag border-rule">{view.problemType}</span>}
        </div>
        <div className="px-3 py-3 text-[1.0625rem]">
          <Markdown>{view.problemText}</Markdown>
        </div>
      </section>

      {view.messages.length === 0 && open && (
        <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">
          Thử tự làm bước đầu tiên rồi gửi lên, mình sẽ nhận xét. Bí quá thì bấm ô <strong>Gợi ý 1</strong> ở dưới.
        </p>
      )}

      <ol className="flex flex-col gap-4" aria-live="polite">
        {view.messages.map((m, i) => (
          <li key={m.id}>
            {/* Tin cuối đang stream thì chưa cho đánh giá */}
            <MessageItem message={m} canRate={!(busy && i === view.messages.length - 1)} />
          </li>
        ))}
        {pending === "hint" && <Thinking>Đang nghĩ gợi ý…</Thinking>}
        {pending === "step" && <Thinking>Đang xem bài làm của bạn…</Thinking>}
      </ol>

      {view.status === "solved" && (
        <div className="border-2 border-ok bg-ok-wash px-4 py-3">
          <p className="display text-xl">Bạn đã tự giải được bài này!</p>
          {view.finalAnswer && <Markdown>{`Đáp án: ${view.finalAnswer}`}</Markdown>}
        </div>
      )}

      <div ref={endRef} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="sticky bottom-[var(--dock,0px)] mt-auto flex flex-col gap-3 border-t-2 border-ink bg-paper pb-3 pt-3"
      >
        <HintLadder
          used={view.hintsUsed}
          max={view.maxHints}
          open={open}
          solved={view.status === "solved"}
          hasSolution={hasSolution}
          pending={pending}
          busy={busy}
          confirmReveal={confirmReveal}
          onHint={askHint}
          onReveal={() => (open && hintsLeft > 0 ? setConfirmReveal(true) : reveal())}
          onConfirm={reveal}
          onCancel={() => setConfirmReveal(false)}
        />
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
        <div className="flex items-stretch">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
            }}
            rows={2}
            aria-label={open ? "Bước giải hoặc câu hỏi" : "Câu hỏi thêm"}
            placeholder={open ? "Viết bước giải, đáp số hoặc câu hỏi…" : "Hỏi thêm về bài này…"}
            className="field min-h-12 flex-1 resize-y"
          />
          <button type="submit" disabled={!input.trim() || busy} className="btn btn-primary -ml-0.5 px-4">
            Gửi
          </button>
        </div>
        <p className="text-xs text-ink-soft">Ctrl/⌘ + Enter để gửi · AI có thể sai, hãy kiểm tra lại.</p>
      </form>
    </div>
  );
}

/**
 * Thang gợi ý: một hàng ô lưới (Gợi ý 1…n, Lời giải). Ô đã mở được dựng đầy;
 * ô kế tiếp là nút mở gợi ý; ô cuối là nút xem lời giải.
 */
function HintLadder(props: {
  used: number;
  max: number;
  open: boolean;
  solved: boolean;
  hasSolution: boolean;
  pending: Pending;
  busy: boolean;
  confirmReveal: boolean;
  onHint: () => void;
  onReveal: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { used, max, open, solved, hasSolution, pending, busy, confirmReveal } = props;

  if (confirmReveal) {
    return (
      <div role="group" aria-label="Xác nhận xem lời giải" className="flex min-h-12 items-center gap-2 border-2 border-signal bg-signal-wash pl-3">
        <p className="mr-auto text-sm font-semibold">Còn {max - used} gợi ý. Xem luôn lời giải?</p>
        <button type="button" onClick={props.onCancel} className="btn btn-sm border-0">
          Thôi, tự làm tiếp
        </button>
        <button type="button" onClick={props.onConfirm} disabled={busy} className="btn btn-sm btn-ink border-0">
          Xem
        </button>
      </div>
    );
  }

  const levels = Array.from({ length: max }, (_, i) => i + 1);
  return (
    <div
      role="group"
      aria-label={solved ? `Bạn đã tự giải, dùng ${used}/${max} gợi ý` : `Đã dùng ${used}/${max} gợi ý`}
      className="grid border-2 border-ink"
      style={{ gridTemplateColumns: `repeat(${max}, 1fr) 1.35fr` }}
    >
      {levels.map((n) => {
        const done = n <= used;
        const next = open && n === used + 1;
        const base = "relative flex h-12 items-center justify-center gap-1.5 text-sm font-semibold [&:not(:first-child)]:border-l-2 [&:not(:first-child)]:border-ink";
        if (done) {
          return (
            <div key={n} className={`${base} overflow-hidden`}>
              <span aria-hidden className="ladder-fill absolute inset-0 bg-ink" />
              <span className="relative text-paper">
                <span className="sr-only">Đã mở </span>Gợi ý {n}
              </span>
            </div>
          );
        }
        if (next) {
          return (
            <button key={n} type="button" onClick={props.onHint} disabled={busy} className={`${base} bg-signal-wash outline-2 -outline-offset-4 outline-signal hover:bg-signal disabled:cursor-wait`}>
              {pending === "hint" ? "Đang nghĩ…" : `Gợi ý ${n}`}
            </button>
          );
        }
        return (
          <div key={n} className={`${base} text-ink-soft`}>
            Gợi ý {n}
          </div>
        );
      })}
      {hasSolution || solved ? (
        <div className="relative flex h-12 items-center justify-center overflow-hidden border-l-2 border-ink text-sm font-semibold">
          <span aria-hidden className={`ladder-fill absolute inset-0 ${solved ? "bg-signal" : "bg-ink"}`} />
          <span className={`relative ${solved ? "text-[#0b1f3a]" : "text-paper"}`}>{solved ? "Tự giải" : "Lời giải"}</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={props.onReveal}
          disabled={busy}
          className="flex h-12 items-center justify-center border-l-2 border-ink text-sm font-semibold underline decoration-rule decoration-2 underline-offset-4 hover:bg-wash disabled:cursor-wait"
        >
          {pending === "solution" ? "Đang trình bày…" : "Lời giải"}
        </button>
      )}
    </div>
  );
}

function Thinking({ children }: { children: React.ReactNode }) {
  return (
    <li role="status" className="flex items-center gap-2 text-sm text-ink-soft">
      <span aria-hidden className="size-3 border-2 border-signal bg-signal-wash" />
      {children}
    </li>
  );
}

/** Khối tin nhắn: ô vuông bên trái mang nhãn, nội dung bên phải; hàng chân (đánh giá) trải hết bề ngang. */
function Block({ cell, label, footer, children }: { cell: React.ReactNode; label: string; footer?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="panel">
      <div className="grid grid-cols-[3rem_1fr]">
        <div>{cell}</div>
        <div className="min-w-0 border-l-2 border-ink px-3 py-3">
          <p className="mb-1 text-xs font-bold">{label}</p>
          {children}
        </div>
      </div>
      {footer}
    </div>
  );
}

function VerdictIcon({ kind }: { kind: "check" | "half" | "cross" | "ask" }) {
  const d = {
    check: "M5 12.5l4.5 4.5L19 7.5",
    half: "M5 19L19 5V19Z",
    cross: "M6 6l12 12M18 6L6 18",
    ask: "M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7V15M12 18.5v.5",
  }[kind];
  return (
    <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square">
      {kind === "half" ? (
        <>
          <rect x="5" y="5" width="14" height="14" strokeWidth="2" />
          <path d={d} fill="currentColor" stroke="none" />
        </>
      ) : (
        <path d={d} />
      )}
    </svg>
  );
}

function MessageItem({ message: m, canRate }: { message: SolveMessageView; canRate: boolean }) {
  // Đánh giá câu trả lời của gia sư (FR-SOLVE-12): chỉ khi đã có nội dung và mã thật trong CSDL
  const footer =
    canRate && m.content && !m.id.startsWith("tmp-") ? <FeedbackBar messageId={m.id} initial={m.rating ?? null} /> : null;

  if (m.role === "user") {
    return (
      <div className="ml-auto w-fit max-w-[85%] border-2 border-ink bg-wash px-4 py-2">
        <p className="sr-only">Bạn:</p>
        <Markdown>{m.content}</Markdown>
      </div>
    );
  }

  if (m.kind === "hint") {
    const level = String(m.meta?.level ?? "");
    return (
      <Block
        label={`Gợi ý ${level}`}
        footer={footer}
        cell={
          <div aria-hidden className="display flex size-12 items-center justify-center border-b-2 border-ink bg-signal text-2xl text-[#0b1f3a]">
            {level}
          </div>
        }
      >
        <Markdown>{m.content}</Markdown>
      </Block>
    );
  }

  if (m.kind === "feedback") {
    const v = VERDICT[String(m.meta?.verdict)] ?? VERDICT.question;
    return (
      <Block
        label={v.label}
        footer={footer}
        cell={
          <div className={`flex size-12 items-center justify-center border-b-2 border-ink ${v.cell}`}>
            <VerdictIcon kind={v.icon} />
          </div>
        }
      >
        <Markdown>{m.content}</Markdown>
      </Block>
    );
  }

  if (m.kind === "solution") {
    return (
      <section className="panel">
        <h2 className="display flex h-12 items-center border-b-2 border-ink bg-ink px-3 text-lg text-paper">Lời giải</h2>
        <div className="px-3 py-3">
          {m.content ? <Markdown>{m.content}</Markdown> : <p className="text-sm text-ink-soft">Đang trình bày…</p>}
        </div>
        {footer}
      </section>
    );
  }

  return (
    <div className="panel">
      <div className="px-3 py-3">
        {m.content ? <Markdown>{m.content}</Markdown> : <p className="text-sm text-ink-soft">Đang trả lời…</p>}
      </div>
      {footer}
    </div>
  );
}
