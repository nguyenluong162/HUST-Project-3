import { describe, expect, it } from "vitest";
import { GOALS } from "@/lib/account/profile";
import { chatPrompt, goalGuidance, hintPrompt } from "./prompts";

describe("mục tiêu học trong prompt (FR-AUTH-02)", () => {
  it("đưa định hướng theo mục tiêu vào persona", () => {
    expect(chatPrompt({ grade: 9, goal: "thi-vao-10" })).toContain("thi vào lớp 10");
    expect(hintPrompt({ grade: 5, goal: "thi-vao-6" }, 1)).toContain("thi vào lớp 6");
  });

  it("mọi mục tiêu chọn được ở form hồ sơ đều có định hướng", () => {
    for (const goal of Object.keys(GOALS)) expect(goalGuidance(goal), goal).not.toBe("");
  });

  it("không có hoặc không biết mục tiêu thì không thêm gì", () => {
    expect(goalGuidance(null)).toBe("");
    expect(goalGuidance("khong-co")).toBe("");
    expect(chatPrompt({ grade: 9 })).not.toContain("Mục tiêu của học sinh");
  });
});
