/** Bộ lọc trang log sử dụng AI (/quan-tri/su-dung, C4). Thuần, không phụ thuộc CSDL để test được. */

type Param = string | string[] | undefined;
const first = (v: Param) => (Array.isArray(v) ? v[0] : v);

/** Khoảng ngày tối đa một lần xem, để truy vấn gom nhóm không quét quá nhiều dòng. */
export const MAX_RANGE_DAYS = 92;
export const DEFAULT_RANGE_DAYS = 7;
const DAY = 24 * 3600 * 1000;
const VN_OFFSET = 7 * 3600 * 1000; // Asia/Ho_Chi_Minh, không có giờ mùa hè

export interface UsageParams {
  /** Ngày bắt đầu và kết thúc (giờ Việt Nam), dạng YYYY-MM-DD, tính cả hai đầu */
  from: string;
  to: string;
  model: string;
  purpose: string;
  /** Email người dùng (khớp chính xác, không phân biệt hoa thường) */
  user: string;
}

/** Ngày theo giờ Việt Nam của một thời điểm, dạng YYYY-MM-DD. */
export function vnDate(d: Date) {
  return new Date(d.getTime() + VN_OFFSET).toISOString().slice(0, 10);
}

function isDate(s: string | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function addDays(s: string, n: number) {
  return new Date(new Date(`${s}T00:00:00Z`).getTime() + n * DAY).toISOString().slice(0, 10);
}

function clean(v: Param, max: number) {
  return (first(v) ?? "").trim().slice(0, max);
}

/**
 * Đọc ?tu=&den=&model=&muc-dich=&nguoi-dung= từ URL.
 * Mặc định 7 ngày gần nhất; ngày sai về mặc định; đảo ngược thì đổi chỗ; dài quá 92 ngày thì cắt bớt đầu.
 */
export function parseUsageParams(
  sp: { tu?: Param; den?: Param; model?: Param; "muc-dich"?: Param; "nguoi-dung"?: Param },
  now = new Date(),
): UsageParams {
  const today = vnDate(now);
  let to = isDate(first(sp.den)) ? first(sp.den)! : today;
  if (to > today) to = today;
  let from = isDate(first(sp.tu)) ? first(sp.tu)! : addDays(to, -(DEFAULT_RANGE_DAYS - 1));
  if (from > to) [from, to] = [to, from];
  const minFrom = addDays(to, -(MAX_RANGE_DAYS - 1));
  if (from < minFrom) from = minFrom;
  return {
    from,
    to,
    model: clean(sp.model, 100),
    purpose: clean(sp["muc-dich"], 50),
    user: clean(sp["nguoi-dung"], 200).toLowerCase(),
  };
}

/** Khoảng thời gian thật [start, end) tương ứng các ngày giờ Việt Nam đã chọn. */
export function rangeBounds(p: Pick<UsageParams, "from" | "to">) {
  return {
    start: new Date(new Date(`${p.from}T00:00:00Z`).getTime() - VN_OFFSET),
    end: new Date(new Date(`${addDays(p.to, 1)}T00:00:00Z`).getTime() - VN_OFFSET),
  };
}

/** Danh sách mọi ngày trong khoảng (để hiện cả ngày không có lời gọi nào). */
export function daysInRange(p: Pick<UsageParams, "from" | "to">) {
  const out: string[] = [];
  for (let d = p.from; d <= p.to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Đường dẫn với bộ lọc đã cho, bỏ tham số rỗng cho gọn. */
export function usageHref(p: Partial<UsageParams>) {
  const s = new URLSearchParams();
  if (p.from) s.set("tu", p.from);
  if (p.to) s.set("den", p.to);
  if (p.model) s.set("model", p.model);
  if (p.purpose) s.set("muc-dich", p.purpose);
  if (p.user) s.set("nguoi-dung", p.user);
  const qs = s.toString();
  return qs ? `/quan-tri/su-dung?${qs}` : "/quan-tri/su-dung";
}

/** Nhóm mục đích hiển thị: hint-1..3 gộp thành "Gợi ý", moderation-in/out thành "Kiểm duyệt"… */
export const PURPOSE_LABEL: Record<string, string> = {
  plan: "Kế hoạch giải",
  classify: "Phân loại đề",
  "hint-1": "Gợi ý mức 1",
  "hint-2": "Gợi ý mức 2",
  "hint-3": "Gợi ý mức 3",
  "step-review": "Nhận xét bước giải",
  solution: "Lời giải",
  "follow-up": "Hỏi thêm sau bài",
  chat: "Hỏi đáp",
  "chat-title": "Đặt tiêu đề hội thoại",
  "quiz-generate": "Soạn đề trắc nghiệm",
  "quiz-verify": "Kiểm tra đáp án đề",
  "moderation-input": "Kiểm duyệt đầu vào",
  "moderation-output": "Kiểm duyệt đầu ra",
  ocr: "Đọc chữ từ ảnh",
};

export function purposeLabel(p: string) {
  return PURPOSE_LABEL[p] ?? p;
}
