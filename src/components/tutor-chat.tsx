"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useRef, useState } from "react";
import { GradeSelect } from "@/components/grade-select";
import { Markdown } from "@/components/markdown";
import { useOcr } from "@/components/use-ocr";

export function TutorChat({ defaultGrade, imageAllowed }: { defaultGrade: number; imageAllowed: boolean }) {
  const [grade, setGrade] = useState(defaultGrade);
  const [input, setInput] = useState("");
  const ocr = useOcr();
  const fileRef = useRef<HTMLInputElement>(null);

  const { messages, sendMessage, status, error, stop } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat", body: () => ({ grade }) }),
  });
  const busy = status === "submitted" || status === "streaming";

  async function readImage(file: File) {
    const text = await ocr.read(file);
    if (text) setInput(text);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    sendMessage({ text });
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
        {messages.map((m) => {
          const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
          return (
            <li
              key={m.id}
              className={
                m.role === "user"
                  ? "ml-auto w-fit max-w-[85%] border-2 border-ink bg-wash px-4 py-2"
                  : "panel max-w-full px-4 py-3"
              }
            >
              <p className="sr-only">{m.role === "user" ? "Bạn:" : "Gia sư:"}</p>
              <Markdown>{text}</Markdown>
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
            Có lỗi khi gọi gia sư. Bạn thử lại nhé.
          </li>
        )}
      </ol>

      <form onSubmit={submit} className="sticky bottom-[var(--dock,0px)] flex flex-col gap-3 border-t-2 border-ink bg-paper pb-3 pt-3">
        {ocr.error && (
          <p role="alert" className="alert">
            {ocr.error}
          </p>
        )}
        <div className="flex items-center justify-between gap-3">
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
        <div className="flex items-stretch">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) submit(e);
            }}
            rows={2}
            placeholder="Nhập câu hỏi hoặc đề bài…"
            aria-label="Câu hỏi"
            className="field min-h-12 flex-1 resize-y"
          />
          {busy ? (
            <button type="button" onClick={stop} className="btn -ml-0.5 px-4">
              Dừng
            </button>
          ) : (
            <button type="submit" disabled={!input.trim()} className="btn btn-primary -ml-0.5 px-4">
              Gửi
            </button>
          )}
        </div>
        <p className="text-xs text-ink-soft">Enter để gửi, Shift + Enter để xuống dòng · AI có thể sai, hãy kiểm tra lại.</p>
      </form>
    </div>
  );
}
