import { describe, expect, it } from "vitest";
import { displayFractions } from "./markdown";

describe("displayFractions", () => {
  it("đổi \\frac thành \\dfrac, cả phân số lồng nhau", () => {
    expect(displayFractions("$1 - \\frac{2}{5}$")).toBe("$1 - \\dfrac{2}{5}$");
    expect(displayFractions("$\\frac{\\frac{1}{2}}{3}$")).toBe("$\\dfrac{\\dfrac{1}{2}}{3}$");
  });
  it("giữ nguyên \\dfrac, \\tfrac và chữ thường", () => {
    expect(displayFractions("$\\dfrac{1}{2} + \\tfrac{1}{3}$")).toBe("$\\dfrac{1}{2} + \\tfrac{1}{3}$");
    expect(displayFractions("fraction 3/4")).toBe("fraction 3/4");
  });
});
