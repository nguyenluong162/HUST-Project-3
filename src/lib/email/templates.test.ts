import { describe, expect, it } from "vitest";
import { escapeHtml, parentConsentEmail, userText } from "./templates";

const link = "http://localhost:3000/phu-huynh/dong-y?token=AbC_123-x";
const base = { childName: "Nguyễn Văn An", childEmail: "an@example.com", grade: 6, link, validDays: 7 };

describe("parentConsentEmail", () => {
  it("có tên, lớp, link và thời hạn ở cả hai bản", () => {
    const e = parentConsentEmail(base);
    expect(e.subject).toBe("Nguyễn Văn An xin phép dùng Gia sư Toán AI");
    for (const body of [e.text, e.html]) {
      expect(body).toContain("Nguyễn Văn An");
      expect(body).toContain("an@example.com");
      expect(body).toContain("lớp 6");
      expect(body).toContain(link);
      expect(body).toContain("7 ngày");
    }
    expect(e.html).toContain(`href="${link}"`);
  });

  it("escape tên trong HTML: không chèn được thẻ hay link", () => {
    const e = parentConsentEmail({ ...base, childName: `<a href="https://evil.example">Bấm</a>` });
    expect(e.html).not.toContain("<a href=\"https://evil");
    expect(e.html).toContain("&lt;a href=&quot;https evil.example&quot;&gt;Bấm&lt;/a&gt;");
    // Chỉ còn đúng 2 link: nút và link dự phòng, cùng trỏ về app
    expect(e.html.match(/<a /g)).toHaveLength(2);
  });

  it("tên có xuống dòng không lọt vào tiêu đề (chống chèn header)", () => {
    const e = parentConsentEmail({ ...base, childName: "An\r\nBcc: x@evil.example" });
    expect(e.subject).not.toMatch(/[\r\n]/);
    expect(e.subject).toBe("An Bcc: x@evil.example xin phép dùng Gia sư Toán AI");
  });

  it("chưa có tên thì dùng cách gọi chung", () => {
    const e = parentConsentEmail({ ...base, childName: "  ", grade: null });
    expect(e.subject).toBe("Con bạn xin phép dùng Gia sư Toán AI");
    expect(e.text).toContain("Học sinh (an@example.com, lớp ?)");
  });
});

describe("userText", () => {
  it("gộp khoảng trắng, bỏ ký tự điều khiển và ://, cắt độ dài", () => {
    expect(userText("  An \t\n Bình  ")).toBe("An Bình");
    expect(userText("xem https://evil.example")).toBe("xem https evil.example");
    expect(userText("a".repeat(100))).toHaveLength(60);
    expect(userText(null)).toBe("");
  });
});

describe("escapeHtml", () => {
  it("escape 5 ký tự đặc biệt", () => {
    expect(escapeHtml(`<b>"Tom" & 'Jerry'</b>`)).toBe("&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;");
  });
});
