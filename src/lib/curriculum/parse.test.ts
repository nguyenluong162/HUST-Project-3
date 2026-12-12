import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { groupByChapter, matchTopicByLabel, normalizeTitle, parseCurriculum, parseTopicCode, seedId, topicCode } from "./parse";

const data = parseCurriculum(readFileSync(new URL("../../../prisma/curriculum/kntt-toan.txt", import.meta.url), "utf8"));

describe("dữ liệu gốc prisma/curriculum/kntt-toan.txt", () => {
  it("có đủ 12 lớp, mỗi lớp có bài", () => {
    expect([...new Set(data.map((t) => t.grade))]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it("không bỏ sót bài nào trong lớp 6–12 (sách đánh số liền, không có bài luyện tập đánh số)", () => {
    for (const g of [6, 7, 8, 9, 10, 11, 12]) {
      const nos = data.filter((t) => t.grade === g).map((t) => t.lessonNo);
      expect(nos, `lớp ${g}`).toEqual(nos.map((_, i) => i + 1));
    }
  });

  it("id duy nhất, chương liền nhau trong mỗi lớp, không còn bài luyện tập / ôn tập chung", () => {
    expect(new Set(data.map((t) => t.id)).size).toBe(data.length);
    for (let g = 1; g <= 12; g++) {
      const groups = groupByChapter(data.filter((t) => t.grade === g)).map((x) => x.chapter);
      expect(new Set(groups).size, `lớp ${g}`).toBe(groups.length);
    }
    expect(data.filter((t) => /luyện tập chung|ôn tập chung|trải nghiệm/i.test(t.title))).toEqual([]);
  });

  it("lấy đúng một số bài tiêu biểu", () => {
    const find = (g: number, n: number) => data.find((t) => t.id === seedId(g, n));
    expect(find(7, 20)).toMatchObject({ chapter: "Chương VI. Tỉ lệ thức và đại lượng tỉ lệ", title: "Tỉ lệ thức" });
    expect(find(8, 25)?.title).toBe("Phương trình bậc nhất một ẩn");
    expect(find(9, 20)?.title).toBe("Định lí Viète và ứng dụng");
    expect(find(1, 6)).toBeUndefined(); // Luyện tập chung
  });
});

describe("parseCurriculum", () => {
  it("báo lỗi kèm số dòng", () => {
    expect(() => parseCurriculum("# Lớp 3\n1. Bài lạc")).toThrow("dòng 2: bài nằm ngoài chương");
    expect(() => parseCurriculum("# Lớp 3\n## C\n2. A\n2. B")).toThrow("dòng 4");
    expect(() => parseCurriculum("# Lớp 13")).toThrow("lớp 13");
    expect(() => parseCurriculum("# Lớp 3\n## C\nBài 1 không số")).toThrow("không đọc được");
  });

  it("bỏ qua chú thích và dòng trống", () => {
    expect(parseCurriculum("# chú thích\n\n# Lớp 2\n## Chủ đề 1. A\n3. B\n")).toEqual([
      { id: "kntt-2-3", grade: 2, chapter: "Chủ đề 1. A", lessonNo: 3, title: "B" },
    ]);
  });
});

describe("mã bài", () => {
  it("đi và về", () => {
    expect(topicCode({ grade: 7, lessonNo: 20 })).toBe("7-20");
    expect(parseTopicCode("7-20")).toEqual({ grade: 7, lessonNo: 20 });
    expect(parseTopicCode(" Bài 12 - 3 ")).toEqual({ grade: 12, lessonNo: 3 });
  });

  it("không phải mã thì null", () => {
    for (const c of [null, undefined, "", "null", "Tỉ lệ thức", "13-2"]) expect(parseTopicCode(c), String(c)).toBeNull();
  });
});

describe("matchTopicByLabel", () => {
  const g7 = data.filter((t) => t.grade === 7);

  it("khớp nguyên tên, không phân biệt dấu và hoa thường", () => {
    expect(matchTopicByLabel("tỉ lệ thức", g7)?.lessonNo).toBe(20);
    expect(matchTopicByLabel("TI LE THUC", g7)?.lessonNo).toBe(20);
  });

  it("khớp khi một tên chứa trọn tên kia và chỉ có một bài như thế", () => {
    expect(matchTopicByLabel("Đại lượng tỉ lệ nghịch", g7)?.lessonNo).toBe(23);
    expect(matchTopicByLabel("Biểu đồ đoạn thẳng trong thống kê", g7)?.lessonNo).toBe(19);
  });

  it("mơ hồ hoặc không khớp thì null", () => {
    expect(matchTopicByLabel("Tam giác", g7)).toBeNull(); // nhiều bài có "tam giác"
    expect(matchTopicByLabel("Hàm số bậc hai", g7)).toBeNull();
    expect(matchTopicByLabel("", g7)).toBeNull();
  });

  it("normalizeTitle", () => {
    expect(normalizeTitle("Định lí Thalès (trong tam giác)!")).toBe("dinh li thales trong tam giac");
  });
});
