/**
 * Mức thành thạo theo bài SGK (FR-PROG-02): hàm thuần, không đọc CSDL.
 * File này không import gì để `scripts/mastery-rebuild.mjs` dùng lại được (Node tự bỏ kiểu TypeScript).
 *
 * Điểm là số 0–1. Mỗi bằng chứng (một câu trắc nghiệm, một bài giải) có giá trị 0–1 và trọng số.
 * Cập nhật bằng trung bình có trọng số với "bộ nhớ" giới hạn MEMORY:
 *   điểm mới = (điểm cũ × min(bằng chứng cũ, MEMORY) + giá trị × trọng số) / (min(bằng chứng cũ, MEMORY) + trọng số)
 * Lúc mới có ít bằng chứng, đây là trung bình cộng thường; về sau kết quả gần đây nặng hơn,
 * nên học sinh tiến bộ thì điểm lên kịp, không bị kéo mãi bởi những lần sai đầu tiên.
 */

/** Trọng số tối đa của quá khứ khi cập nhật. */
export const MASTERY_MEMORY = 6;
/** Cần ít nhất chừng này bằng chứng mới xếp vào nhóm "yếu nhất", tránh kết luận từ 1 câu. */
export const MIN_EVIDENCE = 3;

/** Một bài giải tự làm tính bằng chừng này câu trắc nghiệm. */
export const SOLVE_WEIGHT = 2;
/** Mỗi gợi ý đã dùng trừ chừng này vào giá trị bài giải. */
export const HINT_PENALTY = 0.2;
/** Giải xong dù dùng hết gợi ý vẫn được ít nhất chừng này. */
export const SOLVED_FLOOR = 0.4;

export interface MasteryState {
  score: number;
  evidence: number;
}

export interface Evidence {
  topicId: string;
  /** 0–1: 1 là làm đúng hoàn toàn */
  value: number;
  /** > 0 */
  weight: number;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Cộng một bằng chứng vào trạng thái hiện có (null = chưa có gì về bài này). */
export function applyEvidence(prev: MasteryState | null, value: number, weight: number): MasteryState {
  const v = clamp01(value);
  if (!(weight > 0)) return prev ?? { score: 0, evidence: 0 };
  if (!prev || prev.evidence <= 0) return { score: v, evidence: weight };
  const past = Math.min(prev.evidence, MASTERY_MEMORY);
  return {
    score: clamp01((prev.score * past + v * weight) / (past + weight)),
    evidence: prev.evidence + weight,
  };
}

/**
 * Bằng chứng từ một lần làm trắc nghiệm: mỗi câu còn tính điểm là một bằng chứng trọng số 1
 * (bỏ trống tính là sai). Các câu cùng bài gộp thành một bằng chứng có trọng số bằng số câu.
 * Câu không gắn bài thì lấy bài của đề; vẫn không có thì bỏ qua.
 */
export function quizEvidence(
  quizTopicId: string | null,
  questions: { topicId: string | null; answerIndex: number; removed: boolean }[],
  answers: number[],
): Evidence[] {
  const byTopic = new Map<string, { correct: number; total: number }>();
  questions.forEach((q, i) => {
    const topicId = q.topicId ?? quizTopicId;
    if (!topicId || q.removed) return;
    const t = byTopic.get(topicId) ?? { correct: 0, total: 0 };
    t.total += 1;
    if (answers[i] === q.answerIndex) t.correct += 1;
    byTopic.set(topicId, t);
  });
  return [...byTopic].map(([topicId, t]) => ({ topicId, value: t.correct / t.total, weight: t.total }));
}

/**
 * Bằng chứng từ một phiên giải bài đã kết thúc.
 * - Tự giải ra đáp số: 1, trừ HINT_PENALTY mỗi gợi ý, thấp nhất SOLVED_FLOOR.
 * - Xem lời giải mà chưa tự giải xong: 0.
 * - Phiên còn mở hoặc bỏ dở: chưa có kết luận, không tính.
 */
export function solveEvidence(s: { topicId: string | null; status: string; hintsUsed: number }): Evidence | null {
  if (!s.topicId) return null;
  if (s.status === "solved") {
    return { topicId: s.topicId, value: Math.max(SOLVED_FLOOR, 1 - HINT_PENALTY * s.hintsUsed), weight: SOLVE_WEIGHT };
  }
  if (s.status === "revealed") return { topicId: s.topicId, value: 0, weight: SOLVE_WEIGHT };
  return null;
}

/** Cộng lần lượt các bằng chứng (theo thứ tự thời gian) vào bảng trạng thái theo bài. */
export function replay(evidence: Evidence[], start = new Map<string, MasteryState>()): Map<string, MasteryState> {
  const out = new Map(start);
  for (const e of evidence) out.set(e.topicId, applyEvidence(out.get(e.topicId) ?? null, e.value, e.weight));
  return out;
}

/** Các bài yếu nhất, đủ bằng chứng, điểm tăng dần. */
export function weakest<T extends MasteryState>(rows: T[], n = 3): T[] {
  return rows
    .filter((r) => r.evidence >= MIN_EVIDENCE)
    .sort((a, b) => a.score - b.score || b.evidence - a.evidence)
    .slice(0, n);
}

export type MasteryLevel = "chua-luyen" | "it-du-lieu" | "can-luyen" | "kha" | "vung";

export const LEVEL_LABEL: Record<MasteryLevel, string> = {
  "chua-luyen": "Chưa luyện",
  "it-du-lieu": "Mới luyện ít",
  "can-luyen": "Cần luyện thêm",
  kha: "Khá",
  vung: "Vững",
};

/** Mức hiển thị cho học sinh. Chưa đủ bằng chứng thì không kết luận giỏi hay yếu. */
export function masteryLevel(m: MasteryState | null | undefined): MasteryLevel {
  if (!m || m.evidence <= 0) return "chua-luyen";
  if (m.evidence < MIN_EVIDENCE) return "it-du-lieu";
  if (m.score < 0.5) return "can-luyen";
  if (m.score < 0.8) return "kha";
  return "vung";
}

export type QuizDifficulty = "de" | "trung-binh" | "kho";

/** Độ khó đề luyện gợi ý theo điểm (FR-PROG-03): yếu thì củng cố bằng câu dễ, khá thì nâng dần. */
export function suggestedDifficulty(score: number): QuizDifficulty {
  if (score < 0.4) return "de";
  if (score < 0.7) return "trung-binh";
  return "kho";
}

/** Link tạo đề luyện cho một bài, chọn sẵn bài và độ khó (/trac-nghiem/tao?bai=…&do-kho=…). */
export function practiceHref(topicId: string, score: number | null) {
  const q = new URLSearchParams({ bai: topicId });
  if (score !== null) q.set("do-kho", suggestedDifficulty(score));
  return `/trac-nghiem/tao?${q}`;
}
