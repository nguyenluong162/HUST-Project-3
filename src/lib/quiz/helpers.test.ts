import { describe, expect, it } from "vitest";
import { dedupe, expandAnswers, isWellFormed, scoreAttempt, shuffleOptions, stemKey, stripOptionLabel, type QuizItem } from "./helpers";

const q = (over: Partial<QuizItem> = {}): QuizItem => ({
  stem: "Tính $\\frac{1}{2} + \\frac{1}{3}$",
  options: ["$\\frac{5}{6}$", "$\\frac{2}{5}$", "$\\frac{1}{6}$", "$\\frac{2}{6}$"],
  answer_index: 0,
  explanation: "Quy đồng mẫu số 6.",
  ...over,
});

describe("isWellFormed", () => {
  it("câu đúng chuẩn", () => expect(isWellFormed(q())).toBe(true));
  it("thiếu phương án", () => expect(isWellFormed(q({ options: ["1", "2", "3"] }))).toBe(false));
  it("phương án trùng nhau (kể cả khác cách viết LaTeX)", () =>
    expect(isWellFormed(q({ options: ["$\\frac{1}{2}$", "1/2", "3", "4"] }))).toBe(false));
  it("chỉ số đáp án sai", () => expect(isWellFormed(q({ answer_index: 4 }))).toBe(false));
});

describe("stripOptionLabel", () => {
  it("bỏ nhãn A. B) (C)", () => {
    expect(stripOptionLabel("A. 12")).toBe("12");
    expect(stripOptionLabel("b) x = 3")).toBe("x = 3");
    expect(stripOptionLabel("(C) 5")).toBe("5");
  });
  it("không cắt nhầm nội dung", () => {
    expect(stripOptionLabel("Tam giác ABC")).toBe("Tam giác ABC");
    expect(stripOptionLabel("A = 5")).toBe("A = 5");
  });
});

describe("dedupe", () => {
  it("bỏ câu trùng (khác khoảng trắng / dấu câu) và câu hỏng", () => {
    const seen = new Set<string>();
    const out = dedupe([q(), q({ stem: "Tính  $\\frac{1}{2}+\\frac{1}{3}$ ." }), q({ stem: "Câu khác", options: ["1", "1", "2", "3"] })], seen);
    expect(out).toHaveLength(1);
    expect(seen.has(stemKey(q().stem))).toBe(true);
  });
  it("bỏ câu đã có từ lô trước", () => {
    const seen = new Set([stemKey(q().stem)]);
    expect(dedupe([q()], seen)).toHaveLength(0);
  });
});

describe("shuffleOptions", () => {
  it("giữ đúng đáp án sau khi xáo", () => {
    let seed = 0.37;
    const rand = () => (seed = (seed * 9301 + 49297) % 233280 / 233280);
    for (let i = 0; i < 20; i++) {
      const s = shuffleOptions(q(), rand);
      expect(s.options[s.answer_index]).toBe("$\\frac{5}{6}$");
      expect([...s.options].sort()).toEqual([...q().options].sort());
    }
  });
});

describe("scoreAttempt", () => {
  it("chấm thang 10, bỏ trống tính sai", () => {
    expect(scoreAttempt([0, 1, -1, 3], [0, 1, 2, 2])).toEqual({ correct: 2, total: 4, score: 5 });
    expect(scoreAttempt([1, 2, 0], [1, 2, 1])).toEqual({ correct: 2, total: 3, score: 6.7 });
  });

  it("câu đã gỡ không tính vào tổng lẫn số câu đúng", () => {
    expect(scoreAttempt([0, 1, 2], [0, 1, 2], [false, true, false])).toEqual({ correct: 2, total: 2, score: 10 });
    expect(scoreAttempt([0, 3, 2], [0, 1, 1], [false, false, true])).toEqual({ correct: 1, total: 2, score: 5 });
    expect(scoreAttempt([0], [0], [true])).toEqual({ correct: 0, total: 0, score: 0 });
  });
});

describe("expandAnswers", () => {
  it("điền -1 vào vị trí câu đã gỡ", () => {
    expect(expandAnswers([2, 3], [false, true, false])).toEqual([2, -1, 3]);
    expect(expandAnswers([1, 0, 2], [false, false, false])).toEqual([1, 0, 2]);
  });

  it("sai số lượng thì null", () => {
    expect(expandAnswers([1, 2, 3], [false, true, false])).toBeNull();
    expect(expandAnswers([1], [false, false])).toBeNull();
  });
});
