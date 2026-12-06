import { describe, expect, it } from "vitest";
import { repairDeep, repairLatexEscapes } from "./latex-escapes";

// Mô phỏng đúng cái JSON.parse trả về khi model viết "\frac" thay vì "\\frac"
const parsed = (raw: string) => JSON.parse(`"${raw}"`) as string;

describe("repairLatexEscapes", () => {
  it("khôi phục \\frac, \\times, \\text (lỗi thật gặp ngày 06/12/2026)", () => {
    const broken = parsed("45 \\times \\frac{2}{5} = 18 \\text{ (kg)}");
    expect(broken).not.toContain("\\frac");
    expect(repairLatexEscapes(broken)).toBe("45 \\times \\frac{2}{5} = 18 \\text{ (kg)}");
  });

  it("khôi phục \\beta, \\right, \\neq", () => {
    // JSON không có escape \v nên \vec không thể xuất hiện ở dạng hỏng này
    const broken = parsed("\\beta + ( x \\right) \\neq 0");
    expect(repairLatexEscapes(broken)).toBe("\\beta + ( x \\right) \\neq 0");
  });

  it("giữ nguyên xuống dòng và tab thật", () => {
    expect(repairLatexEscapes("Bước 1\nBước 2")).toBe("Bước 1\nBước 2");
    expect(repairLatexEscapes("a\t= 1")).toBe("a\t= 1");
    expect(repairLatexEscapes("dòng 1\nnếu x > 0")).toBe("dòng 1\nnếu x > 0");
  });

  it("chuỗi đã đúng thì không đổi", () => {
    const ok = "$\\frac{1}{2} \\times 3$";
    expect(repairLatexEscapes(ok)).toBe(ok);
  });
});

describe("repairDeep", () => {
  it("sửa mọi chuỗi trong object lồng nhau", () => {
    const obj = { steps: [{ result: parsed("\\frac{1}{5}") }], n: 3, ok: true, x: null };
    expect(repairDeep(obj)).toEqual({ steps: [{ result: "\\frac{1}{5}" }], n: 3, ok: true, x: null });
  });
});
