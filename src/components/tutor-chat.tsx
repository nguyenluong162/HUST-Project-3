"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import { FeedbackBar } from "@/components/feedback-bar";
import { GradeSelect } from "@/components/grade-select";
import { Markdown } from "@/components/markdown";
import { useOcr } from "@/components/use-ocr";

export interface TutorChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  rating?: 1 | -1 | null;
}

/**
 * Khung hỏi đáp. `conversationId` do server sinh sẵn cho hội thoại mới (hoặc là hội thoại đang mở);
 * chỉ gửi tin nhắn mới nhất, lịch sử server tự lấy từ CSDL (FR-CHAT-03).
 */
export function TutorChat({
  conversationId,
  initialMessages = [],
  defaultGrade,
  imageAllowed,
}: {
  conversationId: string;
  initialMessages?: TutorChatMessage[];
  defaultGrade: number;
  imageAllowed: boolean;
}) {
  const [grade, setGrade] = useState(defaultGrade);
  const [input, setInput] = useState("");
  const ocr = useOcr();
  const fileRef = useRef<HTMLInputElement>(null);

  const [transport] = useState(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        // Chỉ gửi tin nhắn mới nhất; lớp học đi kèm từng lần gửi (sendMessage … { body: { grade } })
        prepareSendMessagesRequest: ({ id, messages, body }) => ({
          body: { ...body, id, text: textOf(messages[messages.length - 1]) },
        }),
      }),
  );
  const { messages, sendMessage, status, error, stop } = useChat({
    id: conversationId,
    messages: initialMessages.map(
      (m): UIMessage => ({ id: m.id, role: m.role, parts: [{ type: "text", text: m.text }] }),
    ),
    transport,
  });
  const busy = status === "submitted" || status === "streaming";
  const [ratings] = useState(() => new Map(initialMessages.map((m) => [m.id, m.rating ?? null])));

  // Hội thoại mới: khi server đã nhận câu hỏi đầu tiên (đang stream), đổi URL sang /hoi-dap/<id>
  // để tải lại trang vẫn thấy hội thoại. Không điều hướng nên không làm mất trạng thái đang stream.
  const isNew = initialMessages.length === 0;
  useEffect(() => {
    if (isNew && status === "streaming" && window.location.pathname === "/hoi-dap") {
      window.history.replaceState(null, "", `/hoi-dap/${conversationId}`);
    }
  }, [isNew, status, conversationId]);

  async function readImage(file: File) {
    const text = await ocr.read(file);
    if (text) setInput(text);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    sendMessage({ text }, { body: { grade } });
    setInput("");
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <ol className="flex flex-1 flex-col gap-4" aria-live="polite">
        {messages.length === 0 && (
          <li className="border-2 border-dashed border-rule bg-paper p-4 text-sm">
            <p className="font-semibold">Hỏi thử:</p>
            <p className="mt-1 text-ink-soft">“Vì sao chia cho một phân số lại bằng nhân với phân số đảo ngược?”</p>
          </li>
        )}
        {messages.map((m, i) => {
          const text = textOf(m);
          if (m.role === "user") {
            return (
              <li key={m.id} className="ml-auto w-fit max-w-[85%] border-2 border-ink bg-wash px-4 py-2">
                <p className="sr-only">Bạn:</p>
                <Markdown>{text}</Markdown>
              </li>
            );
          }
          // Mã câu trả lời do server đặt (trùng mã trong CSDL); câu đang stream thì chưa cho đánh giá
          const streaming = busy && i === messages.length - 1;
          return (
            <li key={m.id} className="panel max-w-full">
              <div className="px-4 py-3">
                <p className="sr-only">Gia sư:</p>
                <Markdown>{text}</Markdown>
              </div>
              {!streaming && text && <FeedbackBar messageId={m.id} initial={ratings.get(m.id) ?? null} />}
            </li>
          );
        })}
        {status === "submitted" && (
          <li role="status" className="flex items-center gap-2 text-sm text-ink-soft">
            <span aria-hidden className="size-3 border-2 border-signal bg-signal-wash" />
            Đang suy nghĩ…
          </li>
        )}
        {error && (
          <li role="alert" className="alert">
            {chatErrorMessage(error)}
          </li>
        )}
      </ol>

      {/* Khung nhập nổi trên lưới, dính đáy (giống khung đề ở trang giải bài) */}
      <form onSubmit={submit} className="sticky bottom-[var(--dock,0px)] flex flex-col gap-3 pb-4 sm:pb-6">
        {ocr.error && (
          <p role="alert" className="alert">
            {ocr.error}
          </p>
        )}
        <div className="panel">
          <div className="flex h-12 items-center gap-3 border-b-2 border-ink px-3">
            <label htmlFor="question" className="display flex-1 text-lg">
              Câu hỏi
            </label>
            <GradeSelect value={grade} onChange={setGrade} />
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) readImage(f);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={!imageAllowed || ocr.reading}
              title={imageAllowed ? undefined : "Cần bố mẹ đồng ý trước khi gửi ảnh"}
              className="btn btn-sm"
            >
              {ocr.reading ? "Đang đọc ảnh…" : "Gửi ảnh"}
            </button>
          </div>
          <textarea
            id="question"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) submit(e);
            }}
            rows={2}
            placeholder="Nhập câu hỏi hoặc đề bài…"
            className="block max-h-[40dvh] min-h-18 w-full resize-none overflow-y-auto bg-paper px-3 py-3 text-[1.0625rem] leading-relaxed outline-none [field-sizing:content] placeholder:text-ink-soft focus:bg-signal-wash/40"
          />
          <div className="flex items-stretch border-t-2 border-ink">
            <p className="flex flex-1 items-center px-3 py-2 text-xs text-ink-soft">
              <span className="hidden sm:inline">Enter để gửi, Shift + Enter để xuống dòng · </span>AI có thể sai, hãy kiểm tra lại.
            </p>
            {busy ? (
              <button type="button" onClick={stop} className="btn border-0 border-l-2 border-ink px-6">
                Dừng
              </button>
            ) : (
              <button type="submit" disabled={!input.trim()} className="btn btn-primary border-0 border-l-2 border-ink px-6 disabled:border-ink">
                Gửi
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

/** Lỗi HTTP từ /api/chat có message là body JSON `{ error: { message } }`: hiện câu đó (hết lượt, gửi quá nhanh…). */
function chatErrorMessage(error: Error): string {
  try {
    const msg = JSON.parse(error.message)?.error?.message;
    if (typeof msg === "string" && msg) return msg;
  } catch {}
  return "Có lỗi khi gọi gia sư. Bạn thử lại nhé.";
}

function textOf(m: UIMessage | undefined) {
  return (m?.parts ?? []).map((p) => (p.type === "text" ? p.text : "")).join("");
}
