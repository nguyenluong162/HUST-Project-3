"use client";

import { ErrorNotice } from "@/components/error-notice";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { GradeSelect } from "@/components/grade-select";
import { Markdown } from "@/components/markdown";
import { useOcr } from "@/components/use-ocr";

export function SolveStart({ defaultGrade, imageAllowed }: { defaultGrade: number; imageAllowed: boolean }) {
  const router = useRouter();
  const [grade, setGrade] = useState(defaultGrade);
  const [problem, setProblem] = useState("");
  const [fromImage, setFromImage] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const ocr = useOcr();
  const fileRef = useRef<HTMLInputElement>(null);

  async function onImage(file: File) {
    const text = await ocr.read(file);
    if (text) {
      setProblem(text);
      setFromImage(true);
    }
  }

  async function start() {
    const problemText = problem.trim();
    if (!problemText || starting) return;
    setStarting(true);
    setError("");
    try {
      const res = await fetch("/api/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemText, grade }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? "Không bắt đầu được, bạn thử lại nhé.");
      router.push(`/giai/${data.id}`);
    } catch (e) {
      setError((e as Error).message);
      setStarting(false);
    }
  }

  const hasMath = /\$|\\\(|\\\[/.test(problem);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start();
      }}
    >
      {(ocr.error || error) && <ErrorNotice message={ocr.error || error} />}
      <div className="panel">
        <div className="flex h-12 items-center justify-between border-b-2 border-ink px-3">
          <label htmlFor="problem" className="display text-lg">
            Đề bài
          </label>
          <GradeSelect value={grade} onChange={setGrade} />
        </div>
        <textarea
          id="problem"
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) start();
          }}
          rows={3}
          placeholder="Ví dụ: Tìm x, biết 3x − 7 = 2x + 5"
          className="block max-h-[40dvh] min-h-21 w-full resize-none overflow-y-auto [field-sizing:content] bg-paper px-3 py-3 text-[1.0625rem] leading-relaxed outline-none placeholder:text-ink-soft focus:bg-signal-wash/40"
        />
        {fromImage && (
          <p className="border-t-2 border-dashed border-rule px-3 py-2 text-sm text-ink-soft">
            Đề đọc từ ảnh. Kiểm tra và sửa lại nếu có chỗ chưa đúng trước khi bắt đầu.
          </p>
        )}
        {hasMath && problem.trim() && (
          <section aria-label="Xem trước đề" className="border-t-2 border-dashed border-rule bg-wash px-3 py-3">
            <p className="field-label mb-1 text-ink-soft">Xem trước</p>
            <Markdown>{problem}</Markdown>
          </section>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImage(f);
            e.target.value = "";
          }}
        />
        <div className="grid grid-cols-2 border-t-2 border-ink">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={!imageAllowed || ocr.reading || starting}
            title={imageAllowed ? undefined : "Cần bố mẹ đồng ý trước khi gửi ảnh"}
            className="btn btn-ink gap-2 border-0 px-3"
          >
            <CameraIcon />
            {ocr.reading ? "Đang đọc đề…" : "Chụp đề"}
          </button>
          <button
            type="submit"
            disabled={!problem.trim() || starting || ocr.reading}
            className="btn btn-primary gap-2 border-0 border-l-2 border-ink px-3 disabled:border-ink disabled:outline-2 disabled:-outline-offset-4 disabled:outline-signal"
          >
            {starting ? "Đang đọc đề bài…" : "Bắt đầu giải"}
          </button>
        </div>
      </div>

    </form>
  );
}

function CameraIcon() {
  return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter">
      <path d="M3 7h4l2-3h6l2 3h4v13H3z" />
      <rect x="8.5" y="9.5" width="7" height="7" />
    </svg>
  );
}
