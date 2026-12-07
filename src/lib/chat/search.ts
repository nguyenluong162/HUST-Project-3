/** Bỏ dấu tiếng Việt và viết thường, giữ nguyên độ dài theo từng ký tự (để ánh xạ vị trí khớp về chuỗi gốc). */
function foldChar(ch: string) {
  if (ch === "đ" || ch === "Đ") return "d";
  return ch.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().charAt(0) || ch;
}

export function fold(s: string) {
  return Array.from(s, foldChar).join("");
}

/** Chuẩn hoá từ khoá tìm kiếm: gọn khoảng trắng, tối đa 100 ký tự. Rỗng → null. */
export function normalizeQuery(q: string | null | undefined): string | null {
  const t = (q ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  return t || null;
}

/** Thoát ký tự đặc biệt của LIKE để từ khoá như "50%" được tìm đúng nghĩa đen. */
export function likePattern(q: string) {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/**
 * Đoạn trích quanh chỗ khớp đầu tiên (không phân biệt dấu, hoa thường), có "…" ở hai đầu khi bị cắt.
 * Trả về các phần để tô đậm chỗ khớp mà không cần dangerouslySetInnerHTML.
 */
export function snippetAround(
  text: string,
  q: string,
  radius = 60,
): { before: string; match: string; after: string } | null {
  const chars = Array.from(text.replace(/\s+/g, " ").trim());
  const hay = chars.map(foldChar).join("");
  const needle = fold(q);
  const at = needle ? hay.indexOf(needle) : -1;
  if (at < 0) return null;
  const end = at + Array.from(needle).length;
  const from = Math.max(0, at - radius);
  const to = Math.min(chars.length, end + radius);
  return {
    before: (from > 0 ? "…" : "") + chars.slice(from, at).join(""),
    match: chars.slice(at, end).join(""),
    after: chars.slice(end, to).join("") + (to < chars.length ? "…" : ""),
  };
}

/** Tiêu đề tạm từ câu hỏi đầu tiên (khi model chưa đặt hoặc đặt lỗi). */
export function fallbackTitle(question: string, max = 60) {
  const t = question.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}

/** Làm sạch tiêu đề model trả về: một dòng, bỏ ngoặc kép/dấu chấm thừa, tối đa 80 ký tự. */
export function cleanTitle(raw: string): string | null {
  const t = (raw.split("\n").find((l) => l.trim()) ?? "")
    .replace(/^(tiêu đề|title)\s*:\s*/i, "")
    .replace(/^["'“”«»*#\s]+|["'“”«»*.\s]+$/g, "")
    .trim();
  if (t.length < 2 || t.length > 80) return null;
  return t;
}
