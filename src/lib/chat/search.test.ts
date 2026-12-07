import { describe, expect, it } from "vitest";
import { cleanTitle, fallbackTitle, fold, likePattern, normalizeQuery, snippetAround } from "./search";

describe("fold", () => {
  it("bỏ dấu tiếng Việt, đ → d, viết thường, giữ độ dài", () => {
    expect(fold("Phân SỐ Đường thẳng")).toBe("phan so duong thang");
    expect(fold("Phân SỐ Đường thẳng")).toHaveLength("Phân SỐ Đường thẳng".length);
  });
});

describe("normalizeQuery", () => {
  it("gọn khoảng trắng, rỗng thành null", () => {
    expect(normalizeQuery("  phân   số ")).toBe("phân số");
    expect(normalizeQuery("   ")).toBeNull();
    expect(normalizeQuery(undefined)).toBeNull();
  });
});

describe("likePattern", () => {
  it("thoát ký tự đặc biệt của LIKE", () => {
    expect(likePattern("50%_a\\b")).toBe("%50\\%\\_a\\\\b%");
  });
});

describe("snippetAround", () => {
  it("khớp không phân biệt dấu và trả về đúng đoạn gốc", () => {
    const s = snippetAround("Muốn cộng hai phân số khác mẫu, ta quy đồng mẫu số.", "phan so");
    expect(s).toEqual({ before: "Muốn cộng hai ", match: "phân số", after: " khác mẫu, ta quy đồng mẫu số." });
  });

  it("cắt hai đầu và thêm dấu …", () => {
    const text = `${"a".repeat(100)} đạo hàm ${"b".repeat(100)}`;
    const s = snippetAround(text, "dao ham", 10)!;
    expect(s.match).toBe("đạo hàm");
    expect(s.before.startsWith("…")).toBe(true);
    expect(s.after.endsWith("…")).toBe(true);
    expect(s.before).toHaveLength(11);
  });

  it("không khớp → null", () => {
    expect(snippetAround("tam giác vuông", "hình tròn")).toBeNull();
  });
});

describe("fallbackTitle", () => {
  it("giữ nguyên câu ngắn, cắt câu dài", () => {
    expect(fallbackTitle("  Phân số là gì? ")).toBe("Phân số là gì?");
    const t = fallbackTitle("x".repeat(100));
    expect(t).toHaveLength(60);
    expect(t.endsWith("…")).toBe(true);
  });
});

describe("cleanTitle", () => {
  it("bỏ tiền tố, ngoặc kép, dấu chấm cuối", () => {
    expect(cleanTitle('Tiêu đề: "Cộng phân số khác mẫu."')).toBe("Cộng phân số khác mẫu");
    expect(cleanTitle("\n**Định lý Pytago**\nGiải thích thêm")).toBe("Định lý Pytago");
  });
  it("quá ngắn hoặc quá dài → null", () => {
    expect(cleanTitle("a")).toBeNull();
    expect(cleanTitle("x".repeat(81))).toBeNull();
  });
});
