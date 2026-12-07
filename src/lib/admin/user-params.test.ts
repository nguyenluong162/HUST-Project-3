import { describe, expect, it } from "vitest";
import { parseDuration, parseUserParams, usersHref } from "./user-params";

describe("parseUserParams", () => {
  it("mặc định: không từ khoá, tất cả, trang 1", () => {
    expect(parseUserParams({})).toEqual({ q: "", filter: "", page: 1 });
  });

  it("đọc từ khoá, bộ lọc, trang", () => {
    expect(parseUserParams({ q: "  Lương   Nguyễn ", loc: "da-khoa", trang: "3" })).toEqual({
      q: "Lương Nguyễn",
      filter: "da-khoa",
      page: 3,
    });
  });

  it("giá trị lạ về mặc định; không nhận khoá của Object.prototype", () => {
    expect(parseUserParams({ loc: "constructor", trang: "-2" })).toMatchObject({ filter: "", page: 1 });
    expect(parseUserParams({ loc: ["admin", "premium"], trang: "abc" })).toMatchObject({ filter: "admin", page: 1 });
  });

  it("cắt từ khoá 100 ký tự, kẹp trang tối đa", () => {
    expect(parseUserParams({ q: "x".repeat(300) }).q).toHaveLength(100);
    expect(parseUserParams({ trang: "999999" }).page).toBe(10_000);
  });
});

describe("usersHref", () => {
  it("bỏ tham số mặc định, mã hoá từ khoá", () => {
    expect(usersHref("")).toBe("/quan-tri/nguoi-dung");
    expect(usersHref("premium", "Lương & co", 2)).toBe("/quan-tri/nguoi-dung?q=L%C6%B0%C6%A1ng+%26+co&loc=premium&trang=2");
  });
});

describe("parseDuration", () => {
  it("chỉ nhận các lựa chọn có sẵn", () => {
    expect(parseDuration("30")).toBe(30);
    expect(parseDuration("vinh-vien")).toBeNull();
    expect(parseDuration("7")).toBeUndefined();
    expect(parseDuration(null)).toBeUndefined();
  });
});
