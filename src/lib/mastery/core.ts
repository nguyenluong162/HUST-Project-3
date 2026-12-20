/**
 * Mức thành thạo theo bài SGK (FR-PROG-02): hàm thuần, không đọc CSDL.
 * File này không import gì để `scripts/mastery-rebuild.mjs` dùng lại được (Node tự bỏ kiểu TypeScript).
 *
 * Mỗi bài có hai con số, cùng thang 0–1:
 *
 * 1. Tiến độ (`progress`): hiện thành vạch và mức. Bắt đầu từ 0 và tăng dần qua nhiều lần luyện.
 *    Mỗi lần luyện (một đề trắc nghiệm hoặc một bài giải) có tỉ lệ đúng q, bước tiến α và mốc trần
 *    theo độ khó (Dễ 0,5 · Trung bình 0,8 · Khó 1; bài giải 0,8):
 *      tiến độ mới = tiến độ + α·q·max(0, trần − tiến độ) − α·(1 − q)·tiến độ
 *    Câu đúng kéo lên về phía mốc trần (đã vượt trần thì không cộng), câu sai luôn kéo xuống.
 *    Về lâu dài tiến độ dừng ở q × trần: chỉ làm đề Dễ, Trung bình thì không lên được Vững.
 *
 * 2. Độ chính xác gần đây (`score`, `evidence`): trung bình có trọng số với "bộ nhớ" giới hạn,
 *    dùng để biết bài nào đang làm sai nhiều (bài nên luyện) và chọn độ khó gợi ý.
 *      điểm mới = (điểm cũ × min(bằng chứng cũ, MEMORY) + giá trị × trọng số) / (min(bằng chứng cũ, MEMORY) + trọng số)
 */

export type QuizDifficulty = "de" | "trung-binh" | "kho";

const DIFFICULTY_NAME: Record<QuizDifficulty, string> = { de: "Dễ", "trung-binh": "Trung bình", kho: "Khó" };

// ---------- Hằng số ----------

/** Trọng số tối đa của quá khứ khi cập nhật độ chính xác. */
export const MASTERY_MEMORY = 6;
/** Cần ít nhất chừng này bằng chứng (câu) mới coi độ chính xác là đáng tin để gọi bài là "đang sai nhiều". */
export const MIN_EVIDENCE = 3;
/** Độ chính xác gần đây dưới mức này thì bài được ưu tiên luyện lại. */
export const WEAK_ACCURACY = 0.8;

/** Một bài giải tính bằng chừng này câu trắc nghiệm (cho độ chính xác). */
export const SOLVE_WEIGHT = 2;
/** Mỗi gợi ý đã dùng trừ chừng này vào kết quả bài giải. */
export const HINT_PENALTY = 0.2;
/** Giải xong dù dùng hết gợi ý vẫn được ít nhất chừng này. */
export const SOLVED_FLOOR = 0.4;

/** Bước tiến của một đề trắc nghiệm đủ câu. */
export const QUIZ_STEP = 0.3;
/** Đề có ít hơn chừng này câu của bài thì bước tiến giảm theo tỉ lệ. */
export const FULL_QUIZ_QUESTIONS = 5;
/** Bước tiến của một bài giải. */
export const SOLVE_STEP = 0.17;
/** Từ lần luyện thứ (chừng này + 1) trong cùng một ngày trên cùng bài, bước tiến giảm một nửa. */
export const DAILY_FULL_SESSIONS = 2;

/** Mốc trần tiến độ theo độ khó. */
export const CEILING: Record<QuizDifficulty, number> = { de: 0.5, "trung-binh": 0.8, kho: 1 };
/** Bài giải không rõ độ khó: tính như đề Trung bình. */
export const SOLVE_CEILING = CEILING["trung-binh"];

/** Ngưỡng tiến độ của từng vạch trong thang 5 vạch. */
export const BAR_THRESHOLDS = [0.2, 0.4, 0.55, 0.7, 0.9] as const;
/** Tiến độ từ mức này là Vững (vạch thứ 5). */
export const MASTERED = BAR_THRESHOLDS[4];

// ---------- Kiểu dữ liệu ----------

/** Lần luyện gần nhất, để hiện căn cứ cụ thể ("đúng 5/5 câu, đề Trung bình"). */
export type LastPractice =
  | { kind: "quiz"; correct: number; total: number; difficulty: QuizDifficulty }
  | { kind: "solve"; status: "solved" | "revealed"; hints: number };

export interface MasteryState {
  /** Độ chính xác gần đây, 0–1 */
  score: number;
  /** Tổng trọng số đã tính cho độ chính xác (số câu; mỗi bài giải tính SOLVE_WEIGHT) */
  evidence: number;
  /** Tiến độ, 0–1 */
  progress: number;
  /** Số lần luyện (mỗi đề, mỗi bài giải là một lần) */
  sessions: number;
  /** Số lần luyện trong ngày của lastAt (giờ Việt Nam) */
  daySessions: number;
  lastAt: Date | null;
  last: LastPractice | null;
}

/** Kết quả một lần luyện trên một bài. */
export interface Evidence {
  topicId: string;
  /** Tỉ lệ đúng 0–1 */
  value: number;
  /** Trọng số cho độ chính xác (> 0) */
  weight: number;
  /** Bước tiến trước khi giảm theo ngày */
  step: number;
  /** Mốc trần tiến độ */
  ceiling: number;
  last: LastPractice;
}

export const EMPTY_STATE: MasteryState = { score: 0, evidence: 0, progress: 0, sessions: 0, daySessions: 0, lastAt: null, last: null };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Ngày theo giờ Việt Nam (UTC+7), dạng YYYY-MM-DD. */
export function vnDay(d: Date) {
  return new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

// ---------- Công thức ----------

/** Độ chính xác: trung bình có trọng số với bộ nhớ giới hạn. */
export function applyAccuracy(prev: { score: number; evidence: number }, value: number, weight: number) {
  const v = clamp01(value);
  if (!(weight > 0)) return { score: prev.score, evidence: prev.evidence };
  if (prev.evidence <= 0) return { score: v, evidence: weight };
  const past = Math.min(prev.evidence, MASTERY_MEMORY);
  return { score: clamp01((prev.score * past + v * weight) / (past + weight)), evidence: prev.evidence + weight };
}

/** Tiến độ sau một lần luyện có tỉ lệ đúng q, bước tiến step, mốc trần ceiling. */
export function applyProgress(progress: number, q: number, step: number, ceiling: number) {
  const v = clamp01(q);
  const up = step * v * Math.max(0, ceiling - progress);
  const down = step * (1 - v) * progress;
  return clamp01(progress + up - down);
}

/** Cộng một lần luyện vào trạng thái hiện có (null = chưa có gì về bài này). */
export function applyEvidence(prev: MasteryState | null, e: Evidence, at: Date): MasteryState {
  const p = prev ?? EMPTY_STATE;
  const sameDay = p.lastAt !== null && vnDay(p.lastAt) === vnDay(at);
  const daySessions = sameDay ? p.daySessions + 1 : 1;
  const step = daySessions > DAILY_FULL_SESSIONS ? e.step / 2 : e.step;
  return {
    ...applyAccuracy(p, e.value, e.weight),
    progress: applyProgress(p.progress, e.value, step, e.ceiling),
    sessions: p.sessions + 1,
    daySessions,
    lastAt: at,
    last: e.last,
  };
}

const isDifficulty = (d: string): d is QuizDifficulty => d in CEILING;

/**
 * Kết quả một lần làm trắc nghiệm, theo từng bài: câu không gắn bài lấy bài của đề (không có thì bỏ qua),
 * câu đã gỡ không tính, bỏ trống tính là sai. Đề có ít câu của bài thì bước tiến nhỏ hơn.
 */
export function quizEvidence(
  quiz: { topicId: string | null; difficulty: string },
  questions: { topicId: string | null; answerIndex: number; removed: boolean }[],
  answers: number[],
): Evidence[] {
  const difficulty = isDifficulty(quiz.difficulty) ? quiz.difficulty : "trung-binh";
  const byTopic = new Map<string, { correct: number; total: number }>();
  questions.forEach((q, i) => {
    const topicId = q.topicId ?? quiz.topicId;
    if (!topicId || q.removed) return;
    const t = byTopic.get(topicId) ?? { correct: 0, total: 0 };
    t.total += 1;
    if (answers[i] === q.answerIndex) t.correct += 1;
    byTopic.set(topicId, t);
  });
  return [...byTopic].map(([topicId, t]) => ({
    topicId,
    value: t.correct / t.total,
    weight: t.total,
    step: QUIZ_STEP * Math.min(1, t.total / FULL_QUIZ_QUESTIONS),
    ceiling: CEILING[difficulty],
    last: { kind: "quiz", correct: t.correct, total: t.total, difficulty },
  }));
}

/**
 * Kết quả một phiên giải bài đã kết thúc.
 * - Tự giải ra đáp số: 1, trừ HINT_PENALTY mỗi gợi ý, thấp nhất SOLVED_FLOOR.
 * - Xem lời giải mà chưa tự giải xong: 0.
 * - Phiên còn mở hoặc bỏ dở: chưa có kết luận, không tính.
 */
export function solveEvidence(s: { topicId: string | null; status: string; hintsUsed: number }): Evidence | null {
  if (!s.topicId) return null;
  if (s.status !== "solved" && s.status !== "revealed") return null;
  const value = s.status === "solved" ? Math.max(SOLVED_FLOOR, 1 - HINT_PENALTY * s.hintsUsed) : 0;
  return {
    topicId: s.topicId,
    value,
    weight: SOLVE_WEIGHT,
    step: SOLVE_STEP,
    ceiling: SOLVE_CEILING,
    last: { kind: "solve", status: s.status, hints: s.hintsUsed },
  };
}

/** Cộng lần lượt các lần luyện (theo thứ tự thời gian) vào bảng trạng thái theo bài. */
export function replay(events: { at: Date; evidence: Evidence[] }[], start = new Map<string, MasteryState>()) {
  const out = new Map(start);
  for (const { at, evidence } of events) {
    for (const e of evidence) out.set(e.topicId, applyEvidence(out.get(e.topicId) ?? null, e, at));
  }
  return out;
}

// ---------- Hiển thị ----------

/** Tiến độ dạng % để hiển thị: làm tròn xuống, để "90%" luôn đi cùng mức Vững. */
export function progressPercent(progress: number) {
  return Math.floor(progress * 100 + 1e-9);
}

/** Số vạch (0–5) của một tiến độ. */
export function bars(progress: number) {
  return BAR_THRESHOLDS.filter((t) => progress >= t).length;
}

export type MasteryLevel = "chua-luyen" | "moi-bat-dau" | "tien-bo" | "kha" | "vung";

export const LEVEL_LABEL: Record<MasteryLevel, string> = {
  "chua-luyen": "Chưa luyện",
  "moi-bat-dau": "Mới bắt đầu",
  "tien-bo": "Đang tiến bộ",
  kha: "Khá",
  vung: "Vững",
};

/** Mức hiển thị theo tiến độ. */
export function masteryLevel(m: Pick<MasteryState, "progress" | "sessions"> | null | undefined): MasteryLevel {
  if (!m || m.sessions <= 0) return "chua-luyen";
  if (m.progress >= MASTERED) return "vung";
  if (m.progress >= BAR_THRESHOLDS[3]) return "kha";
  if (m.progress >= BAR_THRESHOLDS[1]) return "tien-bo";
  return "moi-bat-dau";
}

/** Căn cứ của lần luyện gần nhất, bằng lời. */
export function describeLast(last: LastPractice): string {
  if (last.kind === "quiz") return `đúng ${last.correct}/${last.total} câu, đề ${DIFFICULTY_NAME[last.difficulty]}`;
  if (last.status === "revealed") return "xem lời giải";
  return last.hints ? `tự giải xong, dùng ${last.hints} gợi ý` : "tự giải xong, không cần gợi ý";
}

/** Số lần làm đúng hết đề Khó (đủ câu, không quá 2 lần một ngày) còn cần để từ tiến độ này lên Vững. */
export function sessionsToMaster(progress: number) {
  if (progress >= MASTERED) return 0;
  return Math.ceil(Math.log((1 - MASTERED) / (1 - progress)) / Math.log(1 - QUIZ_STEP) - 1e-9);
}

/**
 * Lời chỉ cách lên mức: nếu tiến độ đã gần mốc trần của loại bài vừa làm thì nói thẳng phải làm đề khó hơn,
 * nếu chưa thì cho biết còn khoảng bao nhiêu lần làm tốt nữa.
 */
export function progressHint(m: Pick<MasteryState, "score" | "evidence" | "progress" | "sessions" | "last">): string | null {
  if (m.sessions <= 0 || m.progress >= MASTERED || !m.last) return null;
  if (m.evidence > 0 && m.score < 0.5) return "Gần đây còn sai nhiều. Luyện lại đề Dễ hoặc Trung bình cho chắc trước.";
  const ceiling = m.last.kind === "quiz" ? CEILING[m.last.difficulty] : SOLVE_CEILING;
  if (ceiling < 1 && m.progress >= ceiling - 0.1) {
    const kind = m.last.kind === "quiz" ? `Đề ${DIFFICULTY_NAME[m.last.difficulty]}` : "Bài giải";
    if (ceiling <= CEILING.de) return `${kind} chỉ đưa tới mức ${LEVEL_LABEL["tien-bo"]}. Làm đề Trung bình để lên ${LEVEL_LABEL.kha}, đề Khó để lên ${LEVEL_LABEL.vung}.`;
    return `${kind} chỉ đưa tới mức ${LEVEL_LABEL.kha}. Làm đề Khó để lên ${LEVEL_LABEL.vung}.`;
  }
  return `Cần thêm khoảng ${sessionsToMaster(m.progress)} lần làm đúng hết đề Khó để lên ${LEVEL_LABEL.vung}.`;
}

/** Bài đang làm sai nhiều: đủ bằng chứng và độ chính xác gần đây thấp. */
export function isWeak(m: Pick<MasteryState, "score" | "evidence">) {
  return m.evidence >= MIN_EVIDENCE && m.score < WEAK_ACCURACY;
}

/**
 * Các bài nên luyện, theo thứ tự ưu tiên: bài đang làm sai nhiều (độ chính xác thấp trước),
 * rồi bài đã luyện nhưng chưa Vững (tiến độ thấp trước). Bài chưa luyện không có ở đây.
 */
export function toPractice<T extends Pick<MasteryState, "score" | "evidence" | "progress" | "sessions">>(rows: T[], n = 3): T[] {
  const open = rows.filter((r) => r.sessions > 0 && (r.progress < MASTERED || isWeak(r)));
  const weak = open.filter(isWeak).sort((a, b) => a.score - b.score || b.evidence - a.evidence);
  const rest = open.filter((r) => !isWeak(r)).sort((a, b) => a.progress - b.progress);
  return [...weak, ...rest].slice(0, n);
}

/**
 * Độ khó đề luyện gợi ý (FR-PROG-03): đang sai nhiều thì củng cố bằng đề dễ hơn;
 * tiến độ đã gần mốc trần của đề Dễ / Trung bình thì nâng lên một bậc để còn tăng được.
 */
export function suggestedDifficulty(m: Pick<MasteryState, "score" | "evidence" | "progress">): QuizDifficulty {
  const byProgress: QuizDifficulty = m.progress >= BAR_THRESHOLDS[3] ? "kho" : "trung-binh";
  if (m.evidence <= 0) return byProgress;
  const byAccuracy: QuizDifficulty = m.score < 0.4 ? "de" : m.score < 0.7 ? "trung-binh" : "kho";
  const order: QuizDifficulty[] = ["de", "trung-binh", "kho"];
  return order[Math.min(order.indexOf(byProgress), order.indexOf(byAccuracy))];
}

/** Link tạo đề luyện cho một bài, chọn sẵn bài và độ khó (/trac-nghiem/tao?bai=…&do-kho=…). */
export function practiceHref(topicId: string, m: Pick<MasteryState, "score" | "evidence" | "progress"> | null) {
  const q = new URLSearchParams({ bai: topicId });
  if (m) q.set("do-kho", suggestedDifficulty(m));
  return `/trac-nghiem/tao?${q}`;
}
