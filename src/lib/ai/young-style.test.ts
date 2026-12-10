import { describe, expect, it } from "vitest";
import { checkYoungStyle, sentences, wordCount } from "./young-style";

describe("sentences / wordCount", () => {
  it("tách theo dấu câu, xuống dòng, gạch đầu dòng; bỏ công thức khi đếm", () => {
    const s = sentences("Bạn đếm số táo nhé. Có mấy quả?\n- Thêm $3$ quả nữa!\n1. Cộng lại");
    expect(s).toEqual(["Bạn đếm số táo nhé.", "Có mấy quả?", "Thêm CÔNGTHỨC quả nữa!", "Cộng lại"]);
    expect(wordCount("Bạn đếm số táo nhé.")).toBe(5);
  });
});

describe("checkYoungStyle", () => {
  it("câu ngắn, đúng ký hiệu thì đạt", () => {
    const r = checkYoungStyle("Lan có 5 quả táo. Mẹ cho thêm 3 quả. Bạn thử cộng 5 với 3 xem nhé!", 1);
    expect(r.ok).toBe(true);
    expect(r.violations).toEqual([]);
  });

  it("câu quá dài thì không đạt", () => {
    const long = "Để giải bài toán này chúng ta cần đọc kỹ đề bài và tìm ra xem bài toán cho biết những gì và hỏi những gì rồi mới làm phép tính.";
    const r = checkYoungStyle(long, 2);
    expect(r.ok).toBe(false);
    expect(r.maxWords).toBeGreaterThan(22);
  });

  it("lớp 1 chưa học dấu nhân; lớp 2 thì được", () => {
    expect(checkYoungStyle("Ta tính 2 × 6 = 12.", 1).violations.map((v) => v.id)).toEqual(["mul"]);
    expect(checkYoungStyle("Ta tính 2 × 6 = 12.", 2).ok).toBe(true);
  });

  it("phân số: lớp 2 cấm, lớp 3–4 được", () => {
    expect(checkYoungStyle("Lấy $\\frac{1}{4}$ số cam.", 2).violations.map((v) => v.id)).toContain("frac");
    expect(checkYoungStyle("Lấy $\\frac{1}{4}$ số cam.", 3).ok).toBe(true);
  });

  it("lớp 4: không dùng số thập phân, phần trăm, phương trình, số âm, luỹ thừa", () => {
    const ids = (t: string) => checkYoungStyle(t, 4).violations.map((v) => v.id);
    expect(ids("Kết quả là 2,5 kg.")).toContain("decimal");
    expect(ids("Giảm 20%.")).toContain("percent");
    expect(ids("Đặt x = số bé rồi giải phương trình.")).toContain("equation");
    expect(ids("Nhiệt độ là -3 độ.")).toContain("negative");
    expect(ids("Tính $5^2$.")).toContain("power");
  });

  it("không nhầm hiệu số, số có dấu chấm hàng nghìn, giờ phút", () => {
    expect(checkYoungStyle("Ta tính 45 - 18 = 27.", 2).ok).toBe(true);
    expect(checkYoungStyle("Có 1.000 quyển sách.", 4).violations).toEqual([]);
  });

  it("lớp 5 trở lên luôn đạt", () => {
    expect(checkYoungStyle("Giải phương trình x = 2,5 với 20%.", 5).ok).toBe(true);
  });
});
