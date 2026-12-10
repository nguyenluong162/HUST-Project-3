import "server-only";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { rescoreQuiz } from "@/lib/quiz/service";
import { pageInfo } from "@/lib/solve/list-params";
import { REVIEW_PAGE_SIZE, validateQuestionEdit, type ReviewState } from "./review-params";

/**
 * Xem phản hồi (C3, FR-ADMIN-04): đánh giá không hữu ích, câu trắc nghiệm bị báo sai, câu hỏi bị kiểm duyệt chặn.
 * Admin không mở được trang của học sinh, nên mỗi mục kèm đủ ngữ cảnh để đánh giá ngay tại đây.
 */

const DAY = 24 * 60 * 60 * 1000;

/** Số mục chờ xem, cho thanh tab và trang tổng quan. */
export async function reviewCounts() {
  const [feedback, questions, moderated] = await Promise.all([
    db().feedback.count({ where: { rating: -1, reviewedAt: null } }),
    db().question.count({ where: { reported: true, reviewStatus: null } }),
    db().$queryRaw<{ n: bigint }[]>`
      SELECT count(*) AS n FROM "Message"
      WHERE "role" = 'user' AND "createdAt" >= ${new Date(Date.now() - 7 * DAY)} AND "meta" ? 'moderation'`,
  ]);
  return { feedback, questions, moderated7d: Number(moderated[0]?.n ?? 0) };
}

// ---------- Đánh giá không hữu ích ----------

export interface FeedbackItem {
  id: string;
  reason: string | null;
  comment: string | null;
  updatedAt: Date;
  reviewedAt: Date | null;
  reviewer: string | null;
  user: { id: string; email: string; name: string };
  /** Tin nhắn bị đánh giá; null nếu đã bị xoá (người dùng xoá tài khoản/phiên) */
  message: {
    kind: string;
    content: string;
    /** Đề bài (giải bài) hoặc câu hỏi của học sinh ngay trước đó (hỏi đáp) */
    context: string | null;
    grade: number | null;
  } | null;
}

export async function listNegativeFeedback(state: ReviewState, page: number) {
  const where = { rating: -1, reviewedAt: state === "" ? null : { not: null } } as const;
  const total = await db().feedback.count({ where });
  const p = pageInfo(total, page, REVIEW_PAGE_SIZE);
  const rows = await db().feedback.findMany({
    where,
    orderBy: state === "" ? { updatedAt: "desc" } : { reviewedAt: "desc" },
    skip: p.skip,
    take: p.take,
    include: { user: { select: { id: true, email: true, name: true } }, reviewedBy: { select: { email: true } } },
  });

  const messages = await db().message.findMany({
    where: { id: { in: rows.map((r) => r.targetId) } },
    select: {
      id: true,
      kind: true,
      content: true,
      createdAt: true,
      conversationId: true,
      solveSession: { select: { problemText: true, grade: true } },
    },
  });
  const byId = new Map(messages.map((m) => [m.id, m]));
  // Hỏi đáp: câu hỏi của học sinh ngay trước câu trả lời bị đánh giá
  const questions = await Promise.all(
    messages
      .filter((m) => m.conversationId)
      .map(async (m) => {
        const q = await db().message.findFirst({
          where: { conversationId: m.conversationId, role: "user", createdAt: { lte: m.createdAt } },
          orderBy: { createdAt: "desc" },
          select: { content: true },
        });
        return [m.id, q?.content ?? null] as const;
      }),
  );
  const asked = new Map(questions);

  const items: FeedbackItem[] = rows.map((r) => {
    const m = byId.get(r.targetId);
    return {
      id: r.id,
      reason: r.reason,
      comment: r.comment,
      updatedAt: r.updatedAt,
      reviewedAt: r.reviewedAt,
      reviewer: r.reviewedBy?.email ?? null,
      user: r.user,
      message: m
        ? {
            kind: m.kind,
            content: m.content,
            context: m.solveSession?.problemText ?? asked.get(m.id) ?? null,
            grade: m.solveSession?.grade ?? null,
          }
        : null,
    };
  });
  return { items, total, page: p.current, pages: p.pages };
}

/** Đánh dấu đã xem / chờ xem lại. */
export async function setFeedbackReviewed(adminId: string, id: string, reviewed: boolean) {
  const r = await db().feedback.updateMany({
    where: { id, rating: -1 },
    data: reviewed ? { reviewedAt: new Date(), reviewedById: adminId } : { reviewedAt: null, reviewedById: null },
  });
  if (r.count === 0) throw new AppError("not_found", 404, "Không tìm thấy phản hồi.");
}

// ---------- Câu trắc nghiệm bị báo sai ----------

const QUESTION_SELECT = {
  id: true,
  stem: true,
  options: true,
  answerIndex: true,
  explanation: true,
  reported: true,
  reportReason: true,
  reviewStatus: true,
  hiddenAt: true,
  reviewedAt: true,
  reviewedBy: { select: { email: true } },
  quiz: {
    select: {
      id: true,
      grade: true,
      topicLabel: true,
      difficulty: true,
      createdAt: true,
      user: { select: { id: true, email: true } },
      _count: { select: { attempts: true } },
    },
  },
} as const;

export async function listReportedQuestions(state: ReviewState, page: number) {
  const where = { reported: true, reviewStatus: state === "" ? null : { not: null } };
  const total = await db().question.count({ where });
  const p = pageInfo(total, page, REVIEW_PAGE_SIZE);
  const items = await db().question.findMany({
    where,
    // Chờ xem: cũ nhất lên trước (xử lý theo thứ tự); đã xử lý: mới nhất lên trước
    orderBy: state === "" ? { id: "asc" } : { reviewedAt: "desc" },
    skip: p.skip,
    take: p.take,
    select: QUESTION_SELECT,
  });
  return { items, total, page: p.current, pages: p.pages };
}

export type ReportedQuestion = Awaited<ReturnType<typeof listReportedQuestions>>["items"][number];

export async function getQuestionForReview(id: string) {
  return db().question.findUnique({ where: { id }, select: QUESTION_SELECT });
}

export type QuestionReview =
  | { action: "hide" }
  | { action: "dismiss" }
  | { action: "restore" }
  | { action: "fix"; stem: string; options: string[]; answerIndex: number; explanation: string };

/**
 * Xử lý câu bị báo sai:
 * - hide: gỡ khỏi đề (không ra trong lần làm mới, không tính điểm), không ra lại trong đề mới cùng lớp;
 * - fix: sửa đề / phương án / đáp án / lời giải;
 * - dismiss: câu đúng, không cần sửa;
 * - restore: đưa câu đã gỡ trở lại, về trạng thái chờ xem.
 * Gỡ, sửa, khôi phục đều chấm lại các bài đã nộp của đề đó. Trả số bài được chấm lại.
 */
export async function reviewQuestion(adminId: string, id: string, input: QuestionReview): Promise<number> {
  const q = await db().question.findUnique({ where: { id }, select: { id: true, quizId: true, hiddenAt: true } });
  if (!q) throw new AppError("not_found", 404, "Không tìm thấy câu hỏi.");
  const reviewed = { reviewedAt: new Date(), reviewedById: adminId };

  switch (input.action) {
    case "hide":
      await db().question.update({ where: { id }, data: { ...reviewed, reviewStatus: "hidden", hiddenAt: new Date() } });
      break;
    case "dismiss":
      if (q.hiddenAt) throw new AppError("hidden", 400, "Câu đang bị gỡ: khôi phục trước.");
      await db().question.update({ where: { id }, data: { ...reviewed, reviewStatus: "dismissed" } });
      return 0;
    case "restore":
      await db().question.update({
        where: { id },
        data: { reviewStatus: null, hiddenAt: null, reviewedAt: null, reviewedById: null },
      });
      break;
    case "fix": {
      const edit = {
        stem: input.stem.trim(),
        options: input.options.map((o) => o.trim()),
        answerIndex: input.answerIndex,
        explanation: input.explanation.trim(),
      };
      const error = validateQuestionEdit(edit);
      if (error) throw new AppError("invalid_question", 400, error);
      await db().question.update({
        where: { id },
        data: { ...edit, ...reviewed, reviewStatus: "fixed", hiddenAt: null },
      });
      break;
    }
  }
  return rescoreQuiz(q.quizId);
}

// ---------- Câu hỏi bị kiểm duyệt chặn (A2) ----------

export interface ModeratedItem {
  id: string;
  content: string;
  category: string;
  createdAt: Date;
  userId: string | null;
  email: string | null;
}

/** Câu hỏi học sinh bị chặn (lưu với meta.moderation). Chỉ xem, để phát hiện chặn nhầm và nội dung đáng lo. */
export async function listModerated(page: number) {
  const [{ n }] = await db().$queryRaw<{ n: bigint }[]>`
    SELECT count(*) AS n FROM "Message" WHERE "role" = 'user' AND "meta" ? 'moderation'`;
  const total = Number(n);
  const p = pageInfo(total, page, REVIEW_PAGE_SIZE);
  const items = await db().$queryRaw<ModeratedItem[]>`
    SELECT m."id", m."content", m."meta"->>'moderation' AS "category", m."createdAt", u."id" AS "userId", u."email"
    FROM "Message" m
    LEFT JOIN "Conversation" c ON c."id" = m."conversationId"
    LEFT JOIN "SolveSession" s ON s."id" = m."solveSessionId"
    LEFT JOIN "User" u ON u."id" = coalesce(c."userId", s."userId")
    WHERE m."role" = 'user' AND m."meta" ? 'moderation'
    ORDER BY m."createdAt" DESC
    LIMIT ${p.take} OFFSET ${p.skip}
  `;
  return { items, total, page: p.current, pages: p.pages };
}
