/** Tìm, lọc, phân trang danh sách người dùng (/quan-tri/nguoi-dung). Thuần, không phụ thuộc CSDL để test được. */

export const USER_FILTERS = {
  "": { label: "Tất cả" },
  premium: { label: "Premium" },
  admin: { label: "Quản trị" },
  "da-khoa": { label: "Đã khoá" },
} as const satisfies Record<string, { label: string }>;

export type UserFilter = keyof typeof USER_FILTERS;
export const USER_PAGE_SIZE = 25;

type Param = string | string[] | undefined;
const first = (v: Param) => (Array.isArray(v) ? v[0] : v);

/** Đọc ?q=&loc=&trang= từ URL; giá trị lạ thì về mặc định. Từ khoá gộp khoảng trắng, tối đa 100 ký tự. */
export function parseUserParams(sp: { q?: Param; loc?: Param; trang?: Param }): {
  q: string;
  filter: UserFilter;
  page: number;
} {
  const q = (first(sp.q) ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  const loc = first(sp.loc) ?? "";
  const filter: UserFilter = Object.hasOwn(USER_FILTERS, loc) ? (loc as UserFilter) : "";
  const n = Number.parseInt(first(sp.trang) ?? "", 10);
  return { q, filter, page: Number.isFinite(n) && n >= 1 ? Math.min(n, 10_000) : 1 };
}

/** Đường dẫn tới một bộ lọc / từ khoá / trang, bỏ tham số mặc định cho gọn. */
export function usersHref(filter: UserFilter, q = "", page = 1) {
  const s = new URLSearchParams();
  if (q) s.set("q", q);
  if (filter) s.set("loc", filter);
  if (page > 1) s.set("trang", String(page));
  const qs = s.toString();
  return qs ? `/quan-tri/nguoi-dung?${qs}` : "/quan-tri/nguoi-dung";
}

/** Số ngày Premium admin được chọn; null = không hết hạn. */
export const PREMIUM_DURATIONS = [
  { value: "30", label: "30 ngày", days: 30 },
  { value: "90", label: "90 ngày", days: 90 },
  { value: "365", label: "1 năm", days: 365 },
  { value: "vinh-vien", label: "Không hết hạn", days: null },
] as const;

export function parseDuration(v: unknown): number | null | undefined {
  return PREMIUM_DURATIONS.find((d) => d.value === v)?.days;
}
