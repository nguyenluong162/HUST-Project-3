"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const DIFFICULTIES = [
  ["de", "Dễ"],
  ["trung-binh", "Trung bình"],
  ["kho", "Khó"],
] as const;
const COUNTS = [5, 10, 15, 20, 30];
const TIMERS: [string, number | null][] = [
  ["Không tính giờ", null],
  ["10 phút", 600],
  ["15 phút", 900],
  ["30 phút", 1800],
  ["45 phút", 2700],
];

const field = "rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent";

interface Progress {
  message: string;
  done: number;
  total: number;
}

export function QuizCreator({ defaultGrade }: { defaultGrade: number }) {
  const router = useRouter();
  const [grade, setGrade] = useState(defaultGrade);
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number][0]>("trung-binh");
  const [count, setCount] = useState(10);
  const [timer, setTimer] = useState(0); // chỉ số trong TIMERS
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (progress || topic.trim().length < 2) return;
    setError("");
    setProgress({ message: "Đang bắt đầu…", done: 0, total: count });
    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade, topic: topic.trim(), difficulty, count, timeLimitS: TIMERS[timer][1] }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error?.message ?? "Không tạo được đề, bạn thử lại nhé.");
      }
      // Đọc từng dòng NDJSON
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += value;
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === "progress") setProgress(ev);
          if (ev.type === "error") throw new Error(ev.message);
          if (ev.type === "done") {
            router.push(`/trac-nghiem/${ev.quizId}`);
            return;
          }
        }
      }
      throw new Error("Mất kết nối khi đang tạo đề. Đề có thể vẫn được lưu, hãy tải lại trang.");
    } catch (e) {
      setError((e as Error).message);
      setProgress(null);
    }
  }

  const busy = progress !== null;
  const pct = progress ? Math.round((progress.done / Math.max(progress.total, 1)) * 100) : 0;

  return (
    <form onSubmit={create} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Chủ đề</span>
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          required
          minLength={2}
          maxLength={200}
          placeholder="Ví dụ: Phân số, Tỉ lệ thức, Định lí Pythagore"
          className={field}
        />
      </label>

      <div className="grid grid-cols-3 gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Lớp</span>
          <select value={grade} onChange={(e) => setGrade(Number(e.target.value))} className={field}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
              <option key={g} value={g}>
                Lớp {g}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Số câu</span>
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} className={field}>
            {COUNTS.map((c) => (
              <option key={c} value={c}>
                {c} câu
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Thời gian</span>
          <select value={timer} onChange={(e) => setTimer(Number(e.target.value))} className={field}>
            {TIMERS.map(([label], i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="flex flex-col gap-1 text-sm">
        <legend className="mb-1 font-medium">Độ khó</legend>
        <div className="flex gap-2">
          {DIFFICULTIES.map(([v, label]) => (
            <label
              key={v}
              className={`cursor-pointer rounded-full border px-4 py-1.5 ${
                difficulty === v ? "border-accent bg-accent-soft font-medium" : "border-line"
              }`}
            >
              <input
                type="radio"
                name="difficulty"
                value={v}
                checked={difficulty === v}
                onChange={() => setDifficulty(v)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {busy ? (
        <div role="status" className="flex flex-col gap-2">
          <div className="h-2 overflow-hidden rounded-full bg-accent-soft">
            <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${Math.max(pct, 5)}%` }} />
          </div>
          <p className="text-sm text-muted">{progress.message}</p>
          <p className="text-xs text-muted">Mỗi câu đều được giải lại để kiểm tra đáp án, nên cần vài chục giây.</p>
        </div>
      ) : (
        <button
          type="submit"
          disabled={topic.trim().length < 2}
          className="self-start rounded-full bg-accent px-5 py-2 text-sm font-medium text-white disabled:opacity-40 dark:text-black"
        >
          Tạo đề
        </button>
      )}
    </form>
  );
}
