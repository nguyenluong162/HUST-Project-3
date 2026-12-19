"use client";

import { ErrorNotice } from "@/components/error-notice";
import { groupByChapter } from "@/lib/curriculum/parse";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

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

const field = "field";

interface Progress {
  message: string;
  done: number;
  total: number;
}

interface Lesson {
  id: string;
  grade: number;
  chapter: string;
  lessonNo: number;
  title: string;
}

export function QuizCreator({
  defaultGrade,
  initialTopic,
  initialDifficulty,
  topics,
}: {
  defaultGrade: number;
  /** Bài chọn sẵn (từ trang Tiến độ) */
  initialTopic?: Lesson;
  /** Độ khó chọn sẵn (gợi ý theo mức thành thạo) */
  initialDifficulty?: (typeof DIFFICULTIES)[number][0];
  topics: Lesson[];
}) {
  const router = useRouter();
  const [grade, setGrade] = useState(defaultGrade);
  const [topic, setTopic] = useState(initialTopic?.title ?? "");
  // Bài trong danh mục SGK (C5); sửa ô chủ đề khác tên bài thì thành tự nhập
  const [topicId, setTopicId] = useState(initialTopic?.id ?? "");
  const chapters = useMemo(() => groupByChapter(topics.filter((t) => t.grade === grade)), [topics, grade]);
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number][0]>(initialDifficulty ?? "trung-binh");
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
        body: JSON.stringify({ grade, topic: topic.trim(), topicId: topicId || null, difficulty, count, timeLimitS: TIMERS[timer][1] }),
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Lớp</span>
          <select
            value={grade}
            onChange={(e) => {
              setGrade(Number(e.target.value));
              setTopicId(""); // bài thuộc lớp cũ
            }}
            className={field}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
              <option key={g} value={g}>
                Lớp {g}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Số câu</span>
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} className={field}>
            {COUNTS.map((c) => (
              <option key={c} value={c}>
                {c} câu
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
          <span className="field-label">Thời gian</span>
          <select value={timer} onChange={(e) => setTimer(Number(e.target.value))} className={field}>
            {TIMERS.map(([label], i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {chapters.length > 0 && (
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Bài trong SGK Kết nối tri thức</span>
          <select
            value={topicId}
            onChange={(e) => {
              const t = topics.find((x) => x.id === e.target.value);
              setTopicId(t?.id ?? "");
              if (t) setTopic(t.title);
            }}
            className={field}
          >
            <option value="">Không chọn, tự nhập chủ đề</option>
            {chapters.map((c) => (
              <optgroup key={c.chapter} label={c.chapter}>
                {c.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    Bài {t.lessonNo}. {t.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="field-label">Chủ đề</span>
        <input
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            if (topicId && e.target.value !== topics.find((t) => t.id === topicId)?.title) setTopicId("");
          }}
          required
          minLength={2}
          maxLength={200}
          placeholder="Ví dụ: Phân số, Tỉ lệ thức"
          className={field}
        />
      </label>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="field-label mb-1.5">Độ khó</legend>
        <div className="grid grid-cols-3 border-2 border-ink bg-paper">
          {DIFFICULTIES.map(([v, label], i) => (
            <label
              key={v}
              className={`flex h-12 cursor-pointer items-center justify-center text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-4 has-[:focus-visible]:outline-signal ${
                i > 0 ? "border-l-2 border-ink" : ""
              } ${difficulty === v ? "bg-ink text-paper" : "hover:bg-wash"}`}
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

      {error && <ErrorNotice message={error} />}

      {busy ? (
        <div role="status" className="flex flex-col gap-2">
          <div aria-hidden className="flex border-2 border-ink bg-paper">
            {Array.from({ length: progress.total }, (_, i) => (
              <span key={i} className={`h-6 flex-1 [&:not(:first-child)]:border-l-2 [&:not(:first-child)]:border-ink ${i < progress.done ? "bg-ink" : i === progress.done ? "bg-signal-wash" : ""}`} />
            ))}
          </div>
          <p className="text-sm font-semibold">
            {progress.message} <span className="sr-only">({pct}%)</span>
          </p>
          <p className="text-xs text-ink-soft">Mỗi câu đều được giải lại để kiểm tra đáp án, nên cần vài chục giây.</p>
        </div>
      ) : (
        <button
          type="submit"
          disabled={topic.trim().length < 2}
          className="btn btn-primary self-start"
        >
          Tạo đề
        </button>
      )}
    </form>
  );
}
