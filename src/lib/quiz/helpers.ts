/**
 * Hàm thuần cho trắc nghiệm (FR-QUIZ-01/02/03): kiểm tra, loại trùng, xáo phương án, chấm điểm.
 */
import { normalizeMath } from "@/lib/solve/leak";

export interface QuizItem {
  stem: string;
  options: string[];
  answer_index: number;
  explanation: string;
}

export const OPTION_LABELS = ["A", "B", "C", "D"] as const;

/** Khoá so trùng: bỏ dấu câu, khoảng trắng, chữ hoa/thường. */
export function stemKey(stem: string) {
  return normalizeMath(stem)
    .replace(/[^\p{L}\p{N}/^+\-×:=<>]/gu, "")
    .slice(0, 300);
}

/** Câu hợp lệ: đề không rỗng, đúng 4 phương án khác nhau, chỉ số đáp án hợp lệ. */
export function isWellFormed(q: QuizItem) {
  if (!q.stem.trim() || !q.explanation.trim()) return false;
  if (q.options.length !== 4 || q.options.some((o) => !o.trim())) return false;
  if (!Number.isInteger(q.answer_index) || q.answer_index < 0 || q.answer_index > 3) return false;
  const keys = new Set(q.options.map((o) => normalizeMath(o).replace(/\s+/g, "")));
  return keys.size === 4;
}

/** Bỏ nhãn "A. " mà model hay tự thêm vào phương án. */
export function stripOptionLabel(option: string) {
  return option.replace(/^\s*(?:\(?[A-Da-d][.):]\s+)/, "").trim();
}

/** Giữ câu hợp lệ, không trùng với `seen` và với nhau. Cập nhật `seen`. */
export function dedupe(items: QuizItem[], seen: Set<string>): QuizItem[] {
  const out: QuizItem[] = [];
  for (const raw of items) {
    const q = { ...raw, options: raw.options.map(stripOptionLabel) };
    const key = stemKey(q.stem);
    if (!isWellFormed(q) || seen.has(key)) continue;
    seen.add(key);
    out.push(q);
  }
  return out;
}

/** Xáo phương án (model hay đặt đáp án đúng cố định ở một vị trí). `rand` để kiểm thử. */
export function shuffleOptions(q: QuizItem, rand: () => number = Math.random): QuizItem {
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    ...q,
    options: order.map((i) => q.options[i]),
    answer_index: order.indexOf(q.answer_index),
  };
}

/**
 * Chấm bài: đáp án -1 là bỏ trống. Điểm thang 10, làm tròn 0,1.
 * `removed[i]` = câu đã bị admin gỡ (C3): không tính vào số câu lẫn số câu đúng.
 */
export function scoreAttempt(answers: number[], keys: number[], removed: boolean[] = []) {
  const counted = keys.map((k, i) => ({ k, i })).filter(({ i }) => !removed[i]);
  const correct = counted.filter(({ k, i }) => answers[i] === k).length;
  const total = counted.length;
  return { correct, total, score: total ? Math.round((correct / total) * 100) / 10 : 0 };
}

/**
 * Bài làm gửi lên chỉ gồm các câu còn hiện; trả về mảng đủ độ dài theo thứ tự câu trong đề,
 * câu đã gỡ điền -1. Sai số lượng thì trả null.
 */
export function expandAnswers(visible: number[], removed: boolean[]): number[] | null {
  if (visible.length !== removed.filter((r) => !r).length) return null;
  let j = 0;
  return removed.map((r) => (r ? -1 : visible[j++]));
}
