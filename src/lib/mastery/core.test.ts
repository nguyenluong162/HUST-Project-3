import { describe, expect, it } from "vitest";
import {
  applyAccuracy,
  applyEvidence,
  applyProgress,
  bars,
  describeLast,
  type Evidence,
  MASTERY_MEMORY,
  type MasteryState,
  masteryLevel,
  progressHint,
  progressPercent,
  quizEvidence,
  replay,
  sessionsToMaster,
  solveEvidence,
  suggestedDifficulty,
  toPractice,
  vnDay,
} from "./core";

const q = (topicId: string | null, answerIndex: number, removed = false) => ({ topicId, answerIndex, removed });
/** Một đề 5 câu của bài "a", đúng `correct` câu. */
const quiz = (difficulty: string, correct: number): Evidence =>
  quizEvidence(
    { topicId: "a", difficulty },
    Array.from({ length: 5 }, () => q("a", 0)),
    Array.from({ length: 5 }, (_, i) => (i < correct ? 0 : 1)),
  )[0];
/** Mỗi lần luyện một ngày khác nhau, để không dính quy tắc giảm theo ngày. */
const day = (i: number) => new Date(Date.UTC(2026, 11, 1 + i, 3));
function run(list: Evidence[]): MasteryState[] {
  const out: MasteryState[] = [];
  let s: MasteryState | null = null;
  list.forEach((e, i) => out.push((s = applyEvidence(s, e, day(i)))));
  return out;
}
const progressOf = (list: Evidence[]) => run(list).map((s) => Number(s.progress.toFixed(2)));
const barsOf = (list: Evidence[]) => run(list).map((s) => bars(s.progress));

describe("tiến độ tăng dần, có mốc trần theo độ khó", () => {
  it("lần đầu đúng hết cũng chỉ 30%; đề Khó đúng hết 7 lần thì Vững", () => {
    const seven = Array.from({ length: 7 }, () => quiz("kho", 5));
    expect(progressOf(seven)).toEqual([0.3, 0.51, 0.66, 0.76, 0.83, 0.88, 0.92]);
    expect(barsOf(seven)).toEqual([1, 2, 3, 4, 4, 4, 5]);
    expect(masteryLevel(run(seven)[5])).toBe("kha");
    expect(masteryLevel(run(seven)[6])).toBe("vung");
  });

  it("chỉ làm đề Trung bình: dừng ở 4 vạch (Khá), không bao giờ Vững", () => {
    const many = Array.from({ length: 30 }, () => quiz("trung-binh", 5));
    expect(progressOf(many.slice(0, 5))).toEqual([0.24, 0.41, 0.53, 0.61, 0.67]);
    const end = run(many).at(-1)!;
    expect(end.progress).toBeLessThan(0.8);
    expect(bars(end.progress)).toBe(4);
    expect(masteryLevel(end)).toBe("kha");
  });

  it("chỉ làm đề Dễ: dừng ở 2 vạch (Đang tiến bộ)", () => {
    const end = run(Array.from({ length: 30 }, () => quiz("de", 5))).at(-1)!;
    expect(end.progress).toBeLessThan(0.5);
    expect(bars(end.progress)).toBe(2);
    expect(masteryLevel(end)).toBe("tien-bo");
  });

  it("3 đề Trung bình rồi chuyển sang Khó: Vững ở lần thứ 8", () => {
    const list = [...Array.from({ length: 3 }, () => quiz("trung-binh", 5)), ...Array.from({ length: 5 }, () => quiz("kho", 5))];
    expect(barsOf(list)).toEqual([1, 2, 2, 3, 4, 4, 4, 5]);
  });

  it("làm đề dễ đúng hết khi đã vượt mốc trần thì không tụt; làm sai thì tụt", () => {
    expect(applyProgress(0.85, 1, 0.3, 0.5)).toBeCloseTo(0.85);
    expect(applyProgress(0.85, 0.6, 0.3, 0.5)).toBeCloseTo(0.85 - 0.3 * 0.4 * 0.85);
  });

  it("lâu dài tiến độ dừng ở tỉ lệ đúng × mốc trần", () => {
    let p = 0;
    for (let i = 0; i < 200; i++) p = applyProgress(p, 0.8, 0.3, 1);
    expect(p).toBeCloseTo(0.8);
  });

  it("từ lần thứ 3 trong cùng một ngày, bước tiến giảm một nửa", () => {
    const e = quiz("kho", 5);
    const at = (h: number) => new Date(Date.UTC(2026, 11, 1, h));
    let s = applyEvidence(null, e, at(1));
    s = applyEvidence(s, e, at(2));
    const before = s.progress;
    s = applyEvidence(s, e, at(3));
    expect(s.daySessions).toBe(3);
    expect(s.progress).toBeCloseTo(applyProgress(before, 1, 0.3 / 2, 1));
    // sang ngày mới (giờ Việt Nam) thì đếm lại
    expect(applyEvidence(s, e, new Date(Date.UTC(2026, 11, 1, 17))).daySessions).toBe(1);
  });

  it("đề ít câu của bài thì bước tiến nhỏ hơn", () => {
    const [e] = quizEvidence({ topicId: null, difficulty: "kho" }, [q("a", 0), q("a", 0)], [0, 0]);
    expect(e.step).toBeCloseTo(0.3 * (2 / 5));
  });
});

describe("độ chính xác gần đây", () => {
  it("lần đầu là kết quả luôn; nhiều bằng chứng thì quá khứ chỉ nặng tối đa MASTERY_MEMORY", () => {
    expect(applyAccuracy({ score: 0, evidence: 0 }, 1, 3)).toEqual({ score: 1, evidence: 3 });
    const s = applyAccuracy({ score: 0, evidence: 40 }, 1, 6);
    expect(s.score).toBeCloseTo(6 / (MASTERY_MEMORY + 6));
  });
});

describe("quizEvidence và solveEvidence", () => {
  it("gộp theo bài, bỏ trống tính sai, câu đã gỡ không tính, ghi lại lần luyện", () => {
    const ev = quizEvidence({ topicId: null, difficulty: "de" }, [q("a", 0), q("a", 1), q("b", 2), q("b", 3, true)], [0, -1, 2, 0]);
    expect(ev.map((e) => [e.topicId, e.value, e.weight, e.ceiling])).toEqual([
      ["a", 0.5, 2, 0.5],
      ["b", 1, 1, 0.5],
    ]);
    expect(ev[0].last).toEqual({ kind: "quiz", correct: 1, total: 2, difficulty: "de" });
  });

  it("câu không gắn bài lấy bài của đề; độ khó lạ tính như Trung bình", () => {
    expect(quizEvidence({ topicId: "de", difficulty: "?" }, [q(null, 0)], [0])[0].ceiling).toBe(0.8);
    expect(quizEvidence({ topicId: null, difficulty: "kho" }, [q(null, 0)], [0])).toEqual([]);
  });

  it("bài giải: mỗi gợi ý trừ điểm, có sàn; xem lời giải là 0; còn mở hay bỏ dở thì không tính", () => {
    expect(solveEvidence({ topicId: "a", status: "solved", hintsUsed: 0 })?.value).toBe(1);
    expect(solveEvidence({ topicId: "a", status: "solved", hintsUsed: 2 })?.value).toBeCloseTo(0.6);
    expect(solveEvidence({ topicId: "a", status: "solved", hintsUsed: 9 })?.value).toBe(0.4);
    expect(solveEvidence({ topicId: "a", status: "revealed", hintsUsed: 1 })).toMatchObject({ value: 0, ceiling: 0.8 });
    expect(solveEvidence({ topicId: "a", status: "open", hintsUsed: 0 })).toBeNull();
    expect(solveEvidence({ topicId: "a", status: "abandoned", hintsUsed: 0 })).toBeNull();
    expect(solveEvidence({ topicId: null, status: "solved", hintsUsed: 0 })).toBeNull();
  });

  it("replay giống ghi từng lần", () => {
    const e = quiz("kho", 5);
    const m = replay([
      { at: day(0), evidence: [e] },
      { at: day(1), evidence: [e] },
    ]);
    expect(m.get("a")).toEqual(applyEvidence(applyEvidence(null, e, day(0)), e, day(1)));
  });
});

describe("hiển thị", () => {
  const s = (progress: number, extra: Partial<MasteryState> = {}): MasteryState => ({
    score: 1,
    evidence: 5,
    progress,
    sessions: 1,
    daySessions: 1,
    lastAt: day(0),
    last: { kind: "quiz", correct: 5, total: 5, difficulty: "trung-binh" },
    ...extra,
  });

  it("% hiển thị làm tròn xuống, khớp với mức", () => {
    expect(progressPercent(0.8997)).toBe(89);
    expect(progressPercent(0.29)).toBe(29);
    expect(progressPercent(0.9)).toBe(90);
  });

  it("vạch và mức", () => {
    expect([0, 0.19, 0.2, 0.4, 0.55, 0.7, 0.9].map(bars)).toEqual([0, 0, 1, 2, 3, 4, 5]);
    expect(masteryLevel(null)).toBe("chua-luyen");
    expect(masteryLevel(s(0.1))).toBe("moi-bat-dau");
    expect(masteryLevel(s(0.5))).toBe("tien-bo");
    expect(masteryLevel(s(0.75))).toBe("kha");
    expect(masteryLevel(s(0.95))).toBe("vung");
  });

  it("mô tả lần luyện gần nhất", () => {
    expect(describeLast({ kind: "quiz", correct: 5, total: 5, difficulty: "trung-binh" })).toBe("đúng 5/5 câu, đề Trung bình");
    expect(describeLast({ kind: "solve", status: "solved", hints: 2 })).toBe("tự giải xong, dùng 2 gợi ý");
    expect(describeLast({ kind: "solve", status: "revealed", hints: 0 })).toBe("xem lời giải");
  });

  it("lời chỉ cách lên mức", () => {
    expect(sessionsToMaster(0.28)).toBe(6);
    expect(sessionsToMaster(0.95)).toBe(0);
    expect(progressHint(s(0.28))).toBe("Cần thêm khoảng 6 lần làm đúng hết đề Khó để lên Vững.");
    expect(progressHint(s(0.75))).toBe("Đề Trung bình chỉ đưa tới mức Khá. Làm đề Khó để lên Vững.");
    expect(progressHint(s(0.45, { last: { kind: "quiz", correct: 5, total: 5, difficulty: "de" } }))).toMatch(/^Đề Dễ chỉ đưa tới mức Đang tiến bộ/);
    expect(progressHint(s(0.2, { score: 0.3 }))).toMatch(/^Gần đây còn sai nhiều/);
    expect(progressHint(s(0.95))).toBeNull();
  });

  it("bài nên luyện: đang sai nhiều trước, rồi bài chưa Vững tiến độ thấp; bỏ bài chưa luyện và bài Vững", () => {
    const rows = [
      { id: "chua", ...s(0, { sessions: 0, evidence: 0 }) },
      { id: "vung", ...s(0.95) },
      { id: "moi", ...s(0.28) },
      { id: "kha", ...s(0.75) },
      { id: "sai", ...s(0.6, { score: 0.5 }) },
      { id: "sai-hon", ...s(0.6, { score: 0.2 }) },
    ];
    expect(toPractice(rows, 5).map((r) => r.id)).toEqual(["sai-hon", "sai", "moi", "kha"]);
  });

  it("độ khó gợi ý: sai nhiều thì dễ hơn, tiến độ gần mốc Trung bình thì lên Khó", () => {
    expect(suggestedDifficulty({ score: 1, evidence: 5, progress: 0.28 })).toBe("trung-binh");
    expect(suggestedDifficulty({ score: 1, evidence: 5, progress: 0.75 })).toBe("kho");
    expect(suggestedDifficulty({ score: 0.3, evidence: 5, progress: 0.75 })).toBe("de");
    expect(suggestedDifficulty({ score: 0.6, evidence: 5, progress: 0.75 })).toBe("trung-binh");
  });

  it("ngày theo giờ Việt Nam", () => {
    expect(vnDay(new Date(Date.UTC(2026, 11, 1, 16, 59)))).toBe("2026-12-01");
    expect(vnDay(new Date(Date.UTC(2026, 11, 1, 17, 0)))).toBe("2026-12-02");
  });
});
