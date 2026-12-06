import { describe, expect, it } from "vitest";
import { ocrHtmlToMarkdown, parseOcrHtml } from "./ocr-markdown";

// Đầu ra thật của Chandra OCR 2 khi thử ngày 06/12/2026
const SAMPLE =
  '<div data-bbox="24 145 487 282" data-label="Section-Header"><h3>Bài 3: Giải hệ phương trình</h3></div>' +
  '<div data-bbox="24 375 201 520" data-label="Equation-Block"><math display="block">x + y = 10</math></div>' +
  '<div data-bbox="23 572 193 673" data-label="Equation-Block"><math display="block">2x - y = 5</math></div>';

describe("parseOcrHtml", () => {
  it("tách khối, nhãn và toạ độ", () => {
    const blocks = parseOcrHtml(SAMPLE);
    expect(blocks).toHaveLength(3);
    expect(blocks[0]).toEqual({
      label: "Section-Header",
      bbox: [24, 145, 487, 282],
      markdown: "### Bài 3: Giải hệ phương trình",
    });
    expect(blocks[1].markdown).toBe("$$\nx + y = 10\n$$");
  });
});

describe("ocrHtmlToMarkdown", () => {
  it("chuyển cả trang sang Markdown + LaTeX", () => {
    expect(ocrHtmlToMarkdown(SAMPLE)).toBe(
      "### Bài 3: Giải hệ phương trình\n\n$$\nx + y = 10\n$$\n\n$$\n2x - y = 5\n$$",
    );
  });

  it("công thức trong dòng và ký tự HTML", () => {
    const html =
      '<div data-label="Text"><p>Tính <math>\\frac{1}{2} + \\frac{1}{3}</math> &amp; rút gọn.</p></div>';
    expect(ocrHtmlToMarkdown(html)).toBe("Tính $\\frac{1}{2} + \\frac{1}{3}$ & rút gọn.");
  });

  it("bảng", () => {
    const html =
      '<div data-label="Table"><table><tr><th>x</th><th>y</th></tr><tr><td>1</td><td>2</td></tr></table></div>';
    expect(ocrHtmlToMarkdown(html)).toBe("| x | y |\n| --- | --- |\n| 1 | 2 |");
  });

  it("bỏ đầu trang và chân trang", () => {
    const html =
      '<div data-label="Page-Header"><p>Trường THCS A</p></div><div data-label="Text"><p>Bài 1</p></div>';
    expect(ocrHtmlToMarkdown(html)).toBe("Bài 1");
  });

  it("chuỗi không có khối data-label", () => {
    expect(ocrHtmlToMarkdown("<p>1 + 1 = ?</p>")).toBe("1 + 1 = ?");
  });
});
