import { describe, expect, it } from "vitest";
import { parseReviewParams, reviewHref, validateQuestionEdit } from "./review-params";

describe("parseReviewParams", () => {
  it("mặc định chờ xem, trang 1; giá trị lạ về mặc định", () => {
    expect(parseReviewParams({})).toEqual({ state: "", page: 1 });
    expect(parseReviewParams({ loc: "da-xu-ly", trang: "2" })).toEqual({ state: "da-xu-ly", page: 2 });
    expect(parseReviewParams({ loc: "toString", trang: "0" })).toEqual({ state: "", page: 1 });
  });
});

describe("reviewHref", () => {
  it("bỏ tham số mặc định", () => {
    expect(reviewHref("/quan-tri/phan-hoi")).toBe("/quan-tri/phan-hoi");
    expect(reviewHref("/quan-tri/phan-hoi/cau-hoi", "da-xu-ly", 3)).toBe("/quan-tri/phan-hoi/cau-hoi?loc=da-xu-ly&trang=3");
  });
});

describe("validateQuestionEdit", () => {
  const ok = { stem: "Tính $2+3$", options: ["4", "5", "6", "7"], answerIndex: 1, explanation: "$2+3=5$" };
  it("hợp lệ", () => expect(validateQuestionEdit(ok)).toBeNull());
  it("bắt lỗi từng trường", () => {
    expect(validateQuestionEdit({ ...ok, stem: "  " })).toMatch(/Đề bài/);
    expect(validateQuestionEdit({ ...ok, options: ["4", "5", "6"] })).toMatch(/4 phương án/);
    expect(validateQuestionEdit({ ...ok, options: ["4", "5", " ", "7"] })).toMatch(/4 phương án/);
    expect(validateQuestionEdit({ ...ok, options: ["5", " 5 ", "6", "7"] })).toMatch(/khác nhau/);
    expect(validateQuestionEdit({ ...ok, answerIndex: 4 })).toMatch(/đáp án/);
    expect(validateQuestionEdit({ ...ok, answerIndex: Number.NaN })).toMatch(/đáp án/);
    expect(validateQuestionEdit({ ...ok, explanation: "" })).toMatch(/Lời giải/);
  });
});
