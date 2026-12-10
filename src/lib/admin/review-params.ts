/** Tham số các trang xem phản hồi (/quan-tri/phan-hoi/...). Thuần, không phụ thuộc CSDL để test được. */

export const REVIEW_PAGE_SIZE = 20;

/** Đánh giá không hữu ích và câu bị báo sai: chờ xem / đã xử lý. */
export const REVIEW_STATES = {
  "": { label: "Chờ xem" },
  "da-xu-ly": { label: "Đã xử lý" },
} as const satisfies Record<string, { label: string }>;
export type ReviewState = keyof typeof REVIEW_STATES;

type Param = string | string[] | undefined;
const first = (v: Param) => (Array.isArray(v) ? v[0] : v);

export function parseReviewParams(sp: { loc?: Param; trang?: Param }): { state: ReviewState; page: number } {
  const loc = first(sp.loc) ?? "";
  const state: ReviewState = Object.hasOwn(REVIEW_STATES, loc) ? (loc as ReviewState) : "";
  const n = Number.parseInt(first(sp.trang) ?? "", 10);
  return { state, page: Number.isFinite(n) && n >= 1 ? Math.min(n, 10_000) : 1 };
}

export function reviewHref(base: string, state: ReviewState = "", page = 1) {
  const s = new URLSearchParams();
  if (state) s.set("loc", state);
  if (page > 1) s.set("trang", String(page));
  const qs = s.toString();
  return qs ? `${base}?${qs}` : base;
}

/** Nhãn loại tin nhắn của gia sư (Message.kind) trên trang quản trị. */
export const MESSAGE_KIND_LABEL: Record<string, string> = {
  hint: "Gợi ý",
  feedback: "Nhận xét bước giải",
  solution: "Lời giải",
  answer: "Trả lời câu hỏi thêm",
  chat: "Hỏi đáp",
};

/** Sửa câu trắc nghiệm: kiểm tra dữ liệu admin nhập. Trả lỗi đầu tiên, hoặc null nếu hợp lệ. */
export function validateQuestionEdit(q: { stem: string; options: string[]; answerIndex: number; explanation: string }): string | null {
  if (!q.stem.trim()) return "Đề bài không được để trống.";
  if (q.stem.length > 2000) return "Đề bài quá dài (tối đa 2000 ký tự).";
  if (q.options.length !== 4 || q.options.some((o) => !o.trim())) return "Cần đủ 4 phương án, không để trống.";
  if (q.options.some((o) => o.length > 500)) return "Mỗi phương án tối đa 500 ký tự.";
  const norm = q.options.map((o) => o.replace(/\s+/g, " ").trim().toLowerCase());
  if (new Set(norm).size !== 4) return "Các phương án phải khác nhau.";
  if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) return "Hãy chọn đáp án đúng.";
  if (!q.explanation.trim()) return "Lời giải không được để trống.";
  if (q.explanation.length > 4000) return "Lời giải quá dài (tối đa 4000 ký tự).";
  return null;
}
