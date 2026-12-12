import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { groupByChapter, matchTopicByLabel, parseTopicCode, TEXTBOOK, topicCode } from "./parse";

/** Danh mục chương/bài SGK Kết nối tri thức (C5, FR-ADMIN-05): phân loại đề, tạo đề, quản trị. */

export interface TopicView {
  id: string;
  grade: number;
  chapter: string;
  lessonNo: number;
  title: string;
}

const VIEW = { id: true, grade: true, chapter: true, lessonNo: true, title: true } as const;

/** Các bài đang dùng (không bị ẩn), theo lớp, đúng thứ tự trong sách. */
export async function listTopics(grades?: number[]): Promise<TopicView[]> {
  return db().curriculumTopic.findMany({
    where: { textbook: TEXTBOOK, hiddenAt: null, ...(grades ? { grade: { in: grades } } : {}) },
    select: VIEW,
    orderBy: [{ grade: "asc" }, { lessonNo: "asc" }],
  });
}

/** Bài dùng được cho lớp này (tồn tại, chưa ẩn, đúng lớp); không thì báo lỗi 400. */
export async function usableTopic(id: string, grade: number): Promise<TopicView> {
  const t = await db().curriculumTopic.findFirst({ where: { id, grade, hiddenAt: null }, select: VIEW });
  if (!t) throw new AppError("bad_topic", 400, "Bài trong SGK không hợp lệ, bạn chọn lại nhé.");
  return t;
}

/** "Toán 7 · Chương VI. Tỉ lệ thức và đại lượng tỉ lệ · Bài 20. Tỉ lệ thức": ngữ cảnh cho prompt soạn đề. */
export function describeTopic(t: TopicView) {
  return `Toán ${t.grade} · ${t.chapter} · Bài ${t.lessonNo}. ${t.title}`;
}

// ---------- Phân loại đề (FR-SOLVE-05) ----------

/**
 * Lớp đưa vào mục lục cho model chọn: lớp của học sinh và lớp dưới (đề ôn lại kiến thức cũ).
 * Không gửi cả 12 lớp: ~450 bài làm prompt phân loại dài gấp nhiều lần.
 */
export function candidateGrades(studentGrade: number | undefined): number[] {
  if (!studentGrade) return [];
  return studentGrade > 1 ? [studentGrade - 1, studentGrade] : [studentGrade];
}

/**
 * Mục lục dạng chữ cho prompt: mỗi chương một dòng tiêu đề, mỗi bài "mã: tên".
 * Lớp của học sinh đứng trước: model hay chọn bài đầu tiên nghe khớp.
 */
export function curriculumPromptBlock(topics: TopicView[], studentGrade?: number): string {
  const lines: string[] = [];
  const grades = [...new Set(topics.map((t) => t.grade))].sort((a, b) => (a === studentGrade ? -1 : b === studentGrade ? 1 : b - a));
  for (const grade of grades) {
    for (const g of groupByChapter(topics.filter((t) => t.grade === grade))) {
      lines.push(`Toán ${grade} – ${g.chapter}`, ...g.topics.map((t) => `${topicCode(t)}: ${t.title}`));
    }
  }
  return lines.join("\n");
}

/**
 * Bài SGK cho đề vừa phân loại: ưu tiên mã model chọn trong mục lục đã gửi; không có thì so tên chủ đề
 * với các bài của lớp model đoán (đề lớp trên, hoặc học sinh chưa có lớp). Không chắc thì null.
 */
export async function resolveTopic(
  c: { grade: number | null; topic: string; lesson_code?: string | null },
  offered: TopicView[],
): Promise<TopicView | null> {
  const code = parseTopicCode(c.lesson_code);
  if (code) {
    const hit = offered.find((t) => t.grade === code.grade && t.lessonNo === code.lessonNo);
    if (hit) return hit;
  }
  if (!c.grade) return null;
  const pool = offered.some((t) => t.grade === c.grade) ? offered.filter((t) => t.grade === c.grade) : await listTopics([c.grade]);
  return matchTopicByLabel(c.topic, pool);
}

// ---------- Quản trị ----------

export interface AdminTopic extends TopicView {
  hiddenAt: Date | null;
  updatedAt: Date;
  solves: number;
  quizzes: number;
}

/** Mọi bài của một lớp, cả bài đã ẩn, kèm số bài giải và đề đã gắn. */
export async function adminListTopics(grade: number): Promise<AdminTopic[]> {
  const rows = await db().curriculumTopic.findMany({
    where: { textbook: TEXTBOOK, grade },
    select: { ...VIEW, hiddenAt: true, updatedAt: true, _count: { select: { solveSessions: true, quizzes: true } } },
    orderBy: { lessonNo: "asc" },
  });
  return rows.map(({ _count, ...t }) => ({ ...t, solves: _count.solveSessions, quizzes: _count.quizzes }));
}

/** Số bài đang dùng / đã ẩn theo lớp, cho thanh chọn lớp. */
export async function adminGradeCounts(): Promise<Map<number, { active: number; hidden: number }>> {
  const rows = await db().curriculumTopic.groupBy({
    by: ["grade"],
    where: { textbook: TEXTBOOK },
    _count: { _all: true, hiddenAt: true },
  });
  return new Map(rows.map((r) => [r.grade, { active: r._count._all - r._count.hiddenAt, hidden: r._count.hiddenAt }]));
}

const TITLE_MAX = 200;

function cleanText(v: unknown, label: string) {
  const s = String(v ?? "").replace(/\s+/g, " ").trim();
  if (s.length < 2) throw new AppError("bad_input", 400, `Hãy nhập ${label}.`);
  if (s.length > TITLE_MAX) throw new AppError("bad_input", 400, `${label[0].toUpperCase()}${label.slice(1)} dài quá ${TITLE_MAX} ký tự.`);
  return s;
}

function cleanLessonNo(v: unknown) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 200) throw new AppError("bad_input", 400, "Số bài phải là số nguyên từ 1 đến 200.");
  return n;
}

function cleanGrade(v: unknown) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 12) throw new AppError("bad_input", 400, "Lớp không hợp lệ.");
  return n;
}

/** Lỗi trùng số bài trong cùng lớp thành thông báo dễ hiểu. */
async function uniqueLesson<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw new AppError("duplicate_lesson", 409, "Lớp này đã có bài mang số đó.");
    }
    throw e;
  }
}

/** Sửa tên chương, số bài, tên bài. Bài đã gắn với đề cũ vẫn giữ liên kết. */
export async function updateTopic(id: string, input: { chapter: unknown; lessonNo: unknown; title: unknown }) {
  const data = { chapter: cleanText(input.chapter, "tên chương"), lessonNo: cleanLessonNo(input.lessonNo), title: cleanText(input.title, "tên bài") };
  await uniqueLesson(() => db().curriculumTopic.update({ where: { id }, data }));
}

/** Thêm bài (sách in lại có bài mới, hoặc bài bị thiếu trong dữ liệu gốc). */
export async function createTopic(input: { grade: unknown; chapter: unknown; lessonNo: unknown; title: unknown }) {
  const data = {
    textbook: TEXTBOOK,
    grade: cleanGrade(input.grade),
    chapter: cleanText(input.chapter, "tên chương"),
    lessonNo: cleanLessonNo(input.lessonNo),
    title: cleanText(input.title, "tên bài"),
  };
  return uniqueLesson(() => db().curriculumTopic.create({ data, select: { id: true } }));
}

/** Ẩn / hiện lại. Không xoá: bài giải và đề cũ vẫn trỏ tới bài này. */
export async function setTopicHidden(id: string, hidden: boolean) {
  await db().curriculumTopic.update({ where: { id }, data: { hiddenAt: hidden ? new Date() : null } });
}
