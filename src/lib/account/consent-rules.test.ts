import { describe, expect, it } from "vitest";
import { isValidBirthYear, needsParentConsent } from "./consent-rules";

describe("needsParentConsent", () => {
  it("học sinh lớp 1–9 (sinh 2011–2020) cần phụ huynh đồng ý vào năm 2026", () => {
    expect(needsParentConsent(2020, 2026)).toBe(true);
    expect(needsParentConsent(2011, 2026)).toBe(true);
  });
  it("sinh 2010: có thể chưa đủ 16 tuổi nên vẫn cần (thận trọng)", () => {
    expect(needsParentConsent(2010, 2026)).toBe(true);
  });
  it("sinh 2009 trở về trước: đã đủ 16 tuổi", () => {
    expect(needsParentConsent(2009, 2026)).toBe(false);
  });
});

describe("isValidBirthYear", () => {
  it("chỉ nhận năm sinh hợp lý cho học sinh", () => {
    expect(isValidBirthYear(2014, 2026)).toBe(true);
    expect(isValidBirthYear(2023, 2026)).toBe(false);
    expect(isValidBirthYear(1990, 2026)).toBe(false);
    expect(isValidBirthYear(2014.5, 2026)).toBe(false);
  });
});
