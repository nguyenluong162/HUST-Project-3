"use client";

import { useState } from "react";
import { FEEDBACK_COMMENT_MAX, FEEDBACK_REASONS, type FeedbackReason, type Rating } from "@/lib/feedback/reasons";

type Stage = "idle" | "reason" | "thanks";

async function send(body: { messageId: string; rating: Rating | 0; reason?: FeedbackReason | null; comment?: string | null }) {
  const res = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error?.message ?? "Chưa lưu được đánh giá, bạn thử lại nhé.");
  }
}

/**
 * Hàng chân của một câu trả lời: hữu ích / không hữu ích (FR-SOLVE-12).
 * "Không hữu ích" mở thêm phần chọn lý do và ghi chú để báo lỗi. Bấm lại nút đang chọn thì bỏ đánh giá.
 */
export function FeedbackBar({ messageId, initial = null }: { messageId: string; initial?: Rating | null }) {
  const [rating, setRating] = useState<Rating | null>(initial);
  const [stage, setStage] = useState<Stage>("idle");
  const [reason, setReason] = useState<FeedbackReason | null>(null);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function rate(next: Rating) {
    const prev = rating;
    const value = prev === next ? 0 : next;
    setRating(value === 0 ? null : value);
    setStage(value === -1 ? "reason" : "idle");
    setError("");
    try {
      await send({ messageId, rating: value });
    } catch (e) {
      setRating(prev);
      setStage("idle");
      setError((e as Error).message);
    }
  }

  async function submitReason(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await send({ messageId, rating: -1, reason, comment: comment.trim() || null });
      setStage("thanks");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border-t-2 border-rule">
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5">
        <p className="mr-auto text-xs text-ink-soft" id={`fb-${messageId}`}>
          {stage === "thanks" ? "Cảm ơn bạn đã góp ý, mình sẽ xem lại câu này." : "Câu trả lời này có giúp bạn không?"}
        </p>
        <div role="group" aria-labelledby={`fb-${messageId}`} className="flex">
          <RateButton label="Hữu ích" pressed={rating === 1} onClick={() => rate(1)} />
          <RateButton label="Không hữu ích" pressed={rating === -1} onClick={() => rate(-1)} down />
        </div>
      </div>

      {stage === "reason" && (
        <form onSubmit={submitReason} className="flex flex-col gap-3 border-t-2 border-rule px-3 py-3">
          <fieldset>
            <legend className="mb-2 text-[0.8125rem] font-semibold">Chưa ổn ở đâu?</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(FEEDBACK_REASONS) as FeedbackReason[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={reason === r}
                  onClick={() => setReason(reason === r ? null : r)}
                  className={`btn btn-sm ${reason === r ? "btn-ink" : ""}`}
                >
                  {FEEDBACK_REASONS[r]}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor={`fb-note-${messageId}`} className="mb-1.5 block text-[0.8125rem] font-semibold">
              Ghi chú thêm <span className="font-normal text-ink-soft">(không bắt buộc)</span>
            </label>
            <textarea
              id={`fb-note-${messageId}`}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={FEEDBACK_COMMENT_MAX}
              rows={2}
              placeholder="Ví dụ: bước 2 tính sai dấu"
              className="field w-full resize-y"
            />
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={() => setStage("idle")} className="btn btn-sm">
              Bỏ qua
            </button>
            <button type="submit" disabled={saving} className="btn btn-sm btn-ink -ml-0.5">
              {saving ? "Đang gửi…" : "Gửi góp ý"}
            </button>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="alert mx-3 mb-3">
          {error}
        </p>
      )}
    </div>
  );
}

function RateButton({ label, pressed, onClick, down }: { label: string; pressed: boolean; onClick: () => void; down?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`btn btn-sm w-11 px-0 ${down ? "-ml-0.5" : ""} ${pressed ? "btn-ink" : ""}`}
    >
      <svg
        aria-hidden
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinejoin="miter"
        className={down ? "rotate-180" : ""}
      >
        <path d="M7 10v11H3V10h4Z" />
        <path d="M7 10l4-8c1.66 0 3 1.34 3 3v4h5.5c1.2 0 2.1 1.06 1.9 2.24l-1.5 8.5A2 2 0 0 1 17.9 21H7" />
      </svg>
    </button>
  );
}
