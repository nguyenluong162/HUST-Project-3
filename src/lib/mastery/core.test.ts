import { describe, expect, it } from "vitest";
import { applyEvidence, MASTERY_MEMORY, masteryLevel, quizEvidence, replay, solveEvidence, suggestedDifficulty, weakest } from "./core";

describe("applyEvidence", () => {
  it("bằng chứng đầu tiên là điểm luôn, không bị kéo về 0", () => {
    expect(applyEvidence(null, 1, 3)).toEqual({ score: 1, evidence: 3 });
  });

  it("lúc ít bằng chứng là trung bình cộng thường", () => {
    const s = applyEvidence(applyEvidence(null, 1, 2), 0, 2);
    expect(s.score).toBeCloseTo(0.5);
    expect(s.evidence).toBe(4);
  });

  it("nhiều bằng chứng thì quá khứ chỉ nặng tối đa MASTERY_MEMORY: tiến bộ được ghi nhận nhanh", () => {
    let s = applyEvidence(null, 0, 40); // sai rất nhiều lần trước đây
    s = applyEvidence(s, 1, 6); // nay làm đúng một đề 6 câu
    expect(s.score).toBeCloseTo(6 / (MASTERY_MEMORY + 6));
    expect(s.evidence).toBe(46);
  });

  it("giá trị ngoài 0–1 bị kẹp, trọng số không dương thì bỏ qua", () => {
    expect(applyEvidence(null, 2, 1).score).toBe(1);
    expect(applyEvidence({ score: 0.5, evidence: 2 }, 1, 0)).toEqual({ score: 0.5, evidence: 2 });
  });
});

describe("quizEvidence", () => {
  const q = (topicId: string | null, answerIndex: number, removed = false) => ({ topicId, answerIndex, removed });

  it("gộp theo bài, bỏ trống tính sai, câu đã gỡ không tính", () => {
    const ev = quizEvidence(null, [q("a", 0), q("a", 1), q("b", 2), q("b", 3, true)], [0, -1, 2, 0]);
    expect(ev).toEqual([
      { topicId: "a", value: 0.5, weight: 2 },
      { topicId: "b", value: 1, weight: 1 },
    ]);
  });

  it("câu không gắn bài lấy bài của đề; không có bài nào thì bỏ qua", () => {
    expect(quizEvidence("de", [q(null, 0)], [0])).toEqual([{ topicId: "de", value: 1, weight: 1 }]);
    expect(quizEvidence(null, [q(null, 0)], [0])).toEqual([]);
  });
});

describe("solveEvidence", () => {
  it("tự giải: mỗi gợi ý trừ điểm, có mức sàn", () => {
    expect(solveEvidence({ topicId: "a", status: "solved", hintsUsed: 0 })?.value).toBe(1);
    expect(solveEvidence({ topicId: "a", status: "solved", hintsUsed: 2 })?.value).toBeCloseTo(0.6);
    expect(solveEvidence({ topicId: "a", status: "solved", hintsUsed: 9 })?.value).toBe(0.4);
  });

  it("xem lời giải là 0; còn mở, bỏ dở hoặc không gắn bài thì không tính", () => {
    expect(solveEvidence({ topicId: "a", status: "revealed", hintsUsed: 1 })?.value).toBe(0);
    expect(solveEvidence({ topicId: "a", status: "open", hintsUsed: 0 })).toBeNull();
    expect(solveEvidence({ topicId: "a", status: "abandoned", hintsUsed: 0 })).toBeNull();
    expect(solveEvidence({ topicId: null, status: "solved", hintsUsed: 0 })).toBeNull();
  });
});

describe("replay và weakest", () => {
  it("cập nhật tuần tự giống ghi từng lần", () => {
    const m = replay([
      { topicId: "a", value: 1, weight: 2 },
      { topicId: "b", value: 0, weight: 1 },
      { topicId: "a", value: 0, weight: 2 },
    ]);
    expect(m.get("a")).toEqual(applyEvidence(applyEvidence(null, 1, 2), 0, 2));
    expect(m.get("b")).toEqual({ score: 0, evidence: 1 });
  });

  it("chỉ xếp hạng bài đủ bằng chứng, điểm thấp trước", () => {
    const rows = [
      { id: "it-qua", score: 0, evidence: 1 },
      { id: "kha", score: 0.7, evidence: 5 },
      { id: "yeu", score: 0.2, evidence: 4 },
      { id: "vua", score: 0.5, evidence: 3 },
      { id: "gioi", score: 0.9, evidence: 8 },
    ];
    expect(weakest(rows).map((r) => r.id)).toEqual(["yeu", "vua", "kha"]);
  });
});

describe("masteryLevel", () => {
  it("chưa đủ bằng chứng thì không kết luận", () => {
    expect(masteryLevel(null)).toBe("chua-luyen");
    expect(masteryLevel({ score: 0, evidence: 2 })).toBe("it-du-lieu");
    expect(masteryLevel({ score: 1, evidence: 2 })).toBe("it-du-lieu");
  });

  it("đủ bằng chứng thì xếp theo điểm", () => {
    expect(masteryLevel({ score: 0.49, evidence: 3 })).toBe("can-luyen");
    expect(masteryLevel({ score: 0.5, evidence: 3 })).toBe("kha");
    expect(masteryLevel({ score: 0.8, evidence: 3 })).toBe("vung");
  });
});

describe("suggestedDifficulty", () => {
  it("yếu thì dễ, khá thì trung bình, gần vững thì khó", () => {
    expect(suggestedDifficulty(0.2)).toBe("de");
    expect(suggestedDifficulty(0.4)).toBe("trung-binh");
    expect(suggestedDifficulty(0.69)).toBe("trung-binh");
    expect(suggestedDifficulty(0.7)).toBe("kho");
  });
});
