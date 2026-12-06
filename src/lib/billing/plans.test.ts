import { describe, expect, it } from "vitest";
import { vnDate } from "./plans";

describe("vnDate", () => {
  it("dùng giờ Việt Nam (UTC+7) để đổi ngày", () => {
    expect(vnDate(new Date("2026-12-06T16:59:59Z"))).toBe("2026-12-06"); // 23:59:59 giờ VN
    expect(vnDate(new Date("2026-12-06T17:00:00Z"))).toBe("2026-12-07"); // 00:00 giờ VN
  });
});
