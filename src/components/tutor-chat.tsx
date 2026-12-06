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
      <GradeSelect value={grade} onChange={setGrade} />

      <ol className="flex flex-1 flex-col gap-3" aria-live="polite">
        {messages.length === 0 && (
          <li className="rounded-lg border border-dashed border-line p-4 text-sm text-muted">
            Ví dụ: “Vì sao chia cho một phân số lại bằng nhân với phân số đảo ngược?”
          </li>
        )}
        {messages.map((m) => {
          const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
          return (
            <li
              key={m.id}
              className={
                m.role === "user"
                  ? "self-end max-w-[85%] rounded-2xl bg-accent-soft px-4 py-2"
                  : "max-w-full rounded-2xl border border-line px-4 py-3"
              }
            >
              <Markdown>{text}</Markdown>
            </li>
          );
        })}
        {status === "submitted" && <li className="text-sm text-muted">Đang suy nghĩ…</li>}
        {error && (
          <li role="alert" className="text-sm text-red-600">
            Có lỗi khi gọi gia sư. Vui lòng thử lại.
          </li>
        )}
      </ol>

      <form onSubmit={submit} className="sticky bottom-0 flex flex-col gap-2 bg-background pb-2 pt-2">
        {ocr.error && (
          <p role="alert" className="text-sm text-red-600">
            {ocr.error}
          </p>
        )}
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) submit(e);
          }}
          rows={3}
          placeholder="Nhập câu hỏi hoặc đề bài…"
          aria-label="Câu hỏi"
          className="w-full resize-y rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
        />
        <div className="flex items-center gap-2">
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
            className="rounded-full border border-line px-4 py-2 text-sm disabled:opacity-50"
          >
            {ocr.reading ? "Đang đọc ảnh…" : "Gửi ảnh"}
          </button>
          <span className="flex-1" />
          {busy ? (
            <button type="button" onClick={stop} className="rounded-full border border-line px-4 py-2 text-sm">
              Dừng
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white disabled:opacity-40 dark:text-black"
            >
              Gửi
            </button>
          )}
        </div>
        <p className="text-xs text-muted">AI có thể sai, hãy kiểm tra lại.</p>
      </form>
    </div>
  );
}
