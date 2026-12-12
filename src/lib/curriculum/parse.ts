/**
 * Phần thuần của danh mục SGK (C5): đọc file mục lục, mã bài cho prompt, so khớp tên chủ đề.
 * Không import gì để scripts/curriculum-sql.mjs chạy thẳng bằng Node (bỏ kiểu TypeScript).
 */

export const TEXTBOOK = "KNTT";

export interface TopicSeed {
  id: string;
  grade: number;
  chapter: string;
  lessonNo: number;
  title: string;
}

/** Id cố định của dữ liệu gốc: chạy lại migration hay so sánh với file không tạo bản trùng. */
export function seedId(grade: number, lessonNo: number) {
  return `kntt-${grade}-${lessonNo}`;
}

/**
 * Đọc prisma/curriculum/kntt-toan.txt: "# Lớp N", "## <chương>", "<số bài>. <tên bài>".
 * Dòng "#" khác (chú thích) bị bỏ qua. Báo lỗi kèm số dòng khi sai cú pháp, trùng hoặc lùi số bài.
 */
export function parseCurriculum(text: string): TopicSeed[] {
  const out: TopicSeed[] = [];
  let grade: number | null = null;
  let chapter: string | null = null;
  let last = 0;
  text.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    const where = `dòng ${i + 1}`;
    if (!line) return;
    const g = /^# Lớp (\d{1,2})$/.exec(line);
    if (g) {
      grade = Number(g[1]);
      if (grade < 1 || grade > 12) throw new Error(`${where}: lớp ${grade} không hợp lệ`);
      if (out.some((t) => t.grade === grade)) throw new Error(`${where}: lớp ${grade} xuất hiện hai lần`);
      chapter = null;
      last = 0;
      return;
    }
    if (line.startsWith("## ")) {
      if (grade === null) throw new Error(`${where}: chương nằm ngoài lớp`);
      chapter = line.slice(3).trim();
      return;
    }
    if (line.startsWith("#")) return; // chú thích
    const l = /^(\d{1,3})\. (.+)$/.exec(line);
    if (!l) throw new Error(`${where}: không đọc được "${line}"`);
    if (grade === null || chapter === null) throw new Error(`${where}: bài nằm ngoài chương`);
    const lessonNo = Number(l[1]);
    if (lessonNo <= last) throw new Error(`${where}: số bài ${lessonNo} phải lớn hơn bài trước (${last})`);
    last = lessonNo;
    out.push({ id: seedId(grade, lessonNo), grade, chapter, lessonNo, title: l[2].trim() });
  });
  return out;
}

/** Mã bài trong prompt phân loại: "<lớp>-<bài>", ví dụ "7-20". */
export function topicCode(t: { grade: number; lessonNo: number }) {
  return `${t.grade}-${t.lessonNo}`;
}

/** "7-20", " 7 - 20 ", "Bài 7-20" → {grade: 7, lessonNo: 20}; không phải mã thì null. */
export function parseTopicCode(code: string | null | undefined): { grade: number; lessonNo: number } | null {
  const m = /(\d{1,2})\s*-\s*(\d{1,3})/.exec(code ?? "");
  if (!m) return null;
  const grade = Number(m[1]);
  if (grade < 1 || grade > 12) return null;
  return { grade, lessonNo: Number(m[2]) };
}

/** Bỏ dấu, chữ thường, chỉ giữ chữ và số: so khớp tên chủ đề do model viết với tên bài. */
export function normalizeTitle(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Dự phòng khi model không trả mã bài: tìm bài có tên trùng khớp với chủ đề model đặt.
 * Chỉ nhận khi khớp nguyên tên, hoặc tên này chứa trọn tên kia và chỉ đúng MỘT bài như thế; còn lại null
 * (gắn nhầm bài tệ hơn không gắn).
 */
export function matchTopicByLabel<T extends { title: string }>(label: string | null | undefined, topics: T[]): T | null {
  const want = normalizeTitle(label ?? "");
  if (want.length < 3) return null;
  const exact = topics.filter((t) => normalizeTitle(t.title) === want);
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return null;
  const wrap = (a: string, b: string) => ` ${a} `.includes(` ${b} `);
  const partial = topics.filter((t) => {
    const title = normalizeTitle(t.title);
    return title.length >= 3 && (wrap(title, want) || wrap(want, title));
  });
  return partial.length === 1 ? partial[0] : null;
}

/** Nhóm các bài liền nhau cùng chương (đã sắp theo lessonNo) để hiển thị. */
export function groupByChapter<T extends { chapter: string }>(topics: T[]): { chapter: string; topics: T[] }[] {
  const groups: { chapter: string; topics: T[] }[] = [];
  for (const t of topics) {
    const g = groups.at(-1);
    if (g && g.chapter === t.chapter) g.topics.push(t);
    else groups.push({ chapter: t.chapter, topics: [t] });
  }
  return groups;
}
