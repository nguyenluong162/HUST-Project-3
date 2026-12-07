import { describe, expect, it } from "vitest";
import { listHref, pageInfo, parseListParams } from "./list-params";

describe("parseListParams", () => {
  it("mặc định: tất cả, trang 1", () => {
    expect(parseListParams({})).toEqual({ filter: "", page: 1 });
  });
  it("đọc bộ lọc và trang hợp lệ", () => {
    expect(parseListParams({ loc: "da-xong", trang: "3" })).toEqual({ filter: "da-xong", page: 3 });
    expect(parseListParams({ loc: ["dang-lam", "x"], trang: ["2"] })).toEqual({ filter: "dang-lam", page: 2 });
  });
  it("giá trị lạ về mặc định", () => {
    expect(parseListParams({ loc: "hack", trang: "-4" })).toEqual({ filter: "", page: 1 });
    expect(parseListParams({ trang: "abc" }).page).toBe(1);
    expect(parseListParams({ loc: "constructor" }).filter).toBe("");
  });
});

describe("pageInfo", () => {
  it("không có bài nào vẫn là 1 trang", () => {
    expect(pageInfo(0, 1, 20)).toEqual({ pages: 1, current: 1, skip: 0, take: 20 });
  });
  it("tính số trang và vị trí bắt đầu", () => {
    expect(pageInfo(41, 3, 20)).toEqual({ pages: 3, current: 3, skip: 40, take: 20 });
  });
  it("trang vượt quá thì kẹp về trang cuối", () => {
    expect(pageInfo(41, 99, 20).current).toBe(3);
  });
});

describe("listHref", () => {
  it("bỏ tham số mặc định", () => {
    expect(listHref("")).toBe("/bai-giai");
    expect(listHref("", 2)).toBe("/bai-giai?trang=2");
    expect(listHref("da-xong", 1)).toBe("/bai-giai?loc=da-xong");
    expect(listHref("dang-lam", 4)).toBe("/bai-giai?loc=dang-lam&trang=4");
  });
});
