"use client";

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
      <GradeSelect value={grade} onChange={setGrade} />

      <div className="flex flex-col gap-2">
        <label htmlFor="problem" className="text-sm font-medium">
          Đề bài
        </label>
        <textarea
          id="problem"
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) start();
          }}
          rows={6}
          placeholder="Ví dụ: Tìm x, biết 3x − 7 = 2x + 5"
          className="w-full resize-y rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
        />
        {fromImage && (
          <p className="text-sm text-muted">
            Đề đọc từ ảnh. Kiểm tra và sửa lại nếu có chỗ chưa đúng trước khi bắt đầu.
          </p>
        )}
      </div>

      {hasMath && problem.trim() && (
        <section aria-label="Xem trước đề" className="rounded-xl border border-line px-4 py-3">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Xem trước</p>
          <Markdown>{problem}</Markdown>
        </section>
      )}

      {(ocr.error || error) && (
        <p role="alert" className="text-sm text-red-600">
          {ocr.error || error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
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
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={!imageAllowed || ocr.reading || starting}
          title={imageAllowed ? undefined : "Cần bố mẹ đồng ý trước khi gửi ảnh"}
          className="rounded-full border border-line px-4 py-2 text-sm disabled:opacity-50"
        >
          {ocr.reading ? "Đang đọc đề…" : "Chụp đề"}
        </button>
        <span className="flex-1" />
        <button
          type="submit"
          disabled={!problem.trim() || starting || ocr.reading}
          className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white disabled:opacity-40 dark:text-black"
        >
          {starting ? "Đang đọc đề bài…" : "Bắt đầu giải"}
        </button>
      </div>
    </form>
  );
}
