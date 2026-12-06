import { describe, expect, it } from "vitest";
import { answerKey, findLeaks, maskLeaks, mentionsAnswer, normalizeMath } from "./leak";

describe("normalizeMath", () => {
  it("đổi phân số LaTeX và bỏ ký hiệu", () => {
    expect(normalizeMath("$x = \\frac{3}{4}$")).toBe("x = 3/4");
    expect(normalizeMath("\\dfrac{1} {2}")).toBe("1/2");
  });
});

describe("answerKey", () => {
  it("bỏ các số đã có trong đề", () => {
    const key = answerKey("Số lớn 27, số bé 18", "Tổng hai số là 45, hiệu là 9.");
    expect(key.tokens.sort()).toEqual(["18", "27"]);
  });

  it("đáp án không có số thì dùng cụm từ", () => {
    const key = answerKey("Tam giác ABC cân tại A", "Cho tam giác ABC có AB = AC.");
    expect(key.tokens).toEqual([]);
    expect(key.phrase).toBe("tam giác abc cân tại a");
  });
});

describe("findLeaks", () => {
  const key = answerKey("Số lớn 27, số bé 18", "Tổng hai số là 45, hiệu là 9.");

  it("phát hiện gợi ý nêu đáp án", () => {
    expect(findLeaks("Vậy số lớn là 27 nhé!", key)).toEqual(["27"]);
  });

  it("không báo nhầm khi chỉ dùng số trong đề", () => {
    expect(findLeaks("Bạn thử lấy (45 + 9) rồi chia cho 2 xem.", key)).toEqual([]);
  });

  it("không khớp số nằm trong số lớn hơn", () => {
    expect(findLeaks("Có 270 quả và 2,7 kg", key)).toEqual([]);
  });

  it("số một chữ số chỉ tính khi đi sau =, là, bằng", () => {
    const k = answerKey("x = 4", "Giải phương trình 2x + 3 = 11");
    expect(findLeaks("Bước 4: chuyển vế", k)).toEqual([]);
    expect(findLeaks("Ta được $x = 4$", k)).toEqual(["4"]);
    expect(findLeaks("nghiệm là 4", k)).toEqual(["4"]);
  });

  it("phân số dạng LaTeX", () => {
    const k = answerKey("$\\frac{5}{6}$", "Tính 1/2 + 1/3");
    expect(findLeaks("Kết quả bằng $\\frac{5}{6}$", k)).toEqual(["5/6"]);
    expect(findLeaks("Quy đồng mẫu số 6", k)).toEqual([]);
  });

  it("đáp án dạng chữ", () => {
    const k = answerKey("Tam giác ABC cân tại A", "Cho tam giác ABC có AB = AC.");
    expect(findLeaks("Vậy tam giác ABC cân tại A.", k)).toHaveLength(1);
    expect(findLeaks("Hãy so sánh AB và AC.", k)).toEqual([]);
  });
});

describe("maskLeaks", () => {
  it("che đúng con số bị lộ", () => {
    expect(maskLeaks("Số lớn là 27, không phải 270.", ["27"])).toBe("Số lớn là …, không phải 270.");
  });
});

describe("mentionsAnswer", () => {
  const key = answerKey("x = 4", "Giải phương trình 2x + 3 = 11");
  it("học sinh có nêu đáp số", () => {
    expect(mentionsAnswer("2x = 8 nên x = 4", key)).toBe(true);
    expect(mentionsAnswer("4", key)).toBe(true);
  });
  it("học sinh chưa nêu đáp số", () => {
    expect(mentionsAnswer("2x = 11 - 3", key)).toBe(false);
  });
});
