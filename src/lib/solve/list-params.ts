/** Lọc và phân trang danh sách bài giải (/bai-giai). Thuần, không phụ thuộc CSDL để test được. */

export const SOLVE_FILTERS = {
  "": { label: "Tất cả", statuses: null },
  "dang-lam": { label: "Đang làm", statuses: ["open", "abandoned"] },
  "da-xong": { label: "Đã xong", statuses: ["solved", "revealed"] },
} as const satisfies Record<string, { label: string; statuses: readonly string[] | null }>;

export type SolveFilter = keyof typeof SOLVE_FILTERS;
export const SOLVE_PAGE_SIZE = 20;

type Param = string | string[] | undefined;
const first = (v: Param) => (Array.isArray(v) ? v[0] : v);

/** Đọc ?loc=&trang= từ URL; giá trị lạ thì về mặc định (tất cả, trang 1). */
export function parseListParams(sp: { loc?: Param; trang?: Param }): { filter: SolveFilter; page: number } {
  const loc = first(sp.loc) ?? "";
  const filter: SolveFilter = Object.hasOwn(SOLVE_FILTERS, loc) ? (loc as SolveFilter) : "";
  const n = Number.parseInt(first(sp.trang) ?? "", 10);
  return { filter, page: Number.isFinite(n) && n >= 1 ? Math.min(n, 10_000) : 1 };
}

/** Số trang (ít nhất 1) và trang hiện tại đã kẹp vào khoảng hợp lệ. */
export function pageInfo(total: number, page: number, size = SOLVE_PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, page), pages);
  return { pages, current, skip: (current - 1) * size, take: size };
}

/** Đường dẫn tới một bộ lọc / trang, bỏ tham số mặc định cho gọn. */
export function listHref(filter: SolveFilter, page = 1) {
  const q = new URLSearchParams();
  if (filter) q.set("loc", filter);
  if (page > 1) q.set("trang", String(page));
  const s = q.toString();
  return s ? `/bai-giai?${s}` : "/bai-giai";
}
