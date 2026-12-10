import { describe, expect, it } from "vitest";
import { aiErrorAlert, fingerprintSource, scrubPath, Throttle } from "./rules";

describe("aiErrorAlert", () => {
  it("cần đủ số lời gọi và tỉ lệ lỗi ≥ 20%", () => {
    expect(aiErrorAlert(10, 10)).toBe(false);
    expect(aiErrorAlert(20, 3)).toBe(false);
    expect(aiErrorAlert(20, 4)).toBe(true);
  });
});

describe("scrubPath", () => {
  it("bỏ query và hash", () => {
    expect(scrubPath("/hoi-dap?q=ten%20em&x=1#a")).toBe("/hoi-dap");
  });
});

describe("fingerprintSource", () => {
  it("lỗi cùng loại khác id, khác số gộp làm một", () => {
    const a = fingerprintSource("Error", "Không tìm thấy phiên cmiq0x8ab0000abcdefghijklm sau 3012 ms", "/giai/[id]");
    const b = fingerprintSource("Error", "Không tìm thấy phiên cmiq9zz990000zyxwvutsrqpo sau 87 ms", "/giai/[id]");
    expect(a).toBe(b);
  });
});

describe("Throttle", () => {
  it("chỉ cho qua lại sau thời gian chờ", () => {
    const t = new Throttle(1000);
    expect(t.allow("k", 0)).toBe(true);
    expect(t.allow("k", 500)).toBe(false);
    expect(t.allow("x", 500)).toBe(true);
    expect(t.allow("k", 1000)).toBe(true);
  });
});
