import { describe, expect, it } from "vitest";
import { daysInRange, parseUsageParams, rangeBounds, usageHref, vnDate } from "./usage-params";

// 10/12/2026 08:00 giờ Việt Nam
const now = new Date("2026-12-10T01:00:00Z");

describe("vnDate", () => {
  it("tính theo giờ Việt Nam: 23:30 UTC đã sang ngày hôm sau", () => {
    expect(vnDate(new Date("2026-12-09T23:30:00Z"))).toBe("2026-12-10");
    expect(vnDate(new Date("2026-12-09T16:59:59Z"))).toBe("2026-12-09");
  });
});

describe("parseUsageParams", () => {
  it("mặc định 7 ngày gần nhất, không lọc", () => {
    expect(parseUsageParams({}, now)).toEqual({ from: "2026-12-04", to: "2026-12-10", model: "", purpose: "", user: "" });
  });

  it("đọc đủ bộ lọc; email về chữ thường", () => {
    expect(
      parseUsageParams({ tu: "2026-12-01", den: "2026-12-05", model: " gemma ", "muc-dich": "chat", "nguoi-dung": "A@B.vn" }, now),
    ).toEqual({ from: "2026-12-01", to: "2026-12-05", model: "gemma", purpose: "chat", user: "a@b.vn" });
  });

  it("ngày sai định dạng hoặc không tồn tại về mặc định", () => {
    expect(parseUsageParams({ tu: "2026-02-30", den: "hôm qua" }, now)).toMatchObject({ from: "2026-12-04", to: "2026-12-10" });
  });

  it("đảo ngược thì đổi chỗ; ngày tương lai cắt về hôm nay", () => {
    expect(parseUsageParams({ tu: "2026-12-08", den: "2026-12-02" }, now)).toMatchObject({ from: "2026-12-02", to: "2026-12-08" });
    expect(parseUsageParams({ tu: "2026-12-08", den: "2027-01-01" }, now)).toMatchObject({ from: "2026-12-08", to: "2026-12-10" });
  });

  it("quá 92 ngày thì cắt bớt đầu", () => {
    expect(parseUsageParams({ tu: "2025-01-01", den: "2026-12-10" }, now)).toMatchObject({ from: "2026-09-10", to: "2026-12-10" });
  });
});

describe("rangeBounds / daysInRange", () => {
  it("nửa đêm giờ Việt Nam, tính cả ngày cuối", () => {
    expect(rangeBounds({ from: "2026-12-01", to: "2026-12-02" })).toEqual({
      start: new Date("2026-11-30T17:00:00Z"),
      end: new Date("2026-12-02T17:00:00Z"),
    });
  });

  it("liệt kê mọi ngày, qua cả tháng", () => {
    expect(daysInRange({ from: "2026-11-29", to: "2026-12-02" })).toEqual(["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"]);
  });
});

describe("usageHref", () => {
  it("bỏ tham số rỗng", () => {
    expect(usageHref({})).toBe("/quan-tri/su-dung");
    expect(usageHref({ from: "2026-12-01", to: "2026-12-07", model: "", purpose: "chat", user: "a@b.vn" })).toBe(
      "/quan-tri/su-dung?tu=2026-12-01&den=2026-12-07&muc-dich=chat&nguoi-dung=a%40b.vn",
    );
  });
});
