import "server-only";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { FeedbackReason, Rating } from "./reasons";

const TARGET = "message";

/**
 * Tin nhắn của gia sư mà người dùng được đánh giá: thuộc phiên giải bài hoặc cuộc hỏi đáp của chính họ.
 * Câu trả lời dạng stream được lưu ngay khi stream xong; học sinh bấm nhanh hơn thế thì chờ thêm một nhịp.
 */
async function findOwnMessage(userId: string, messageId: string) {
  const find = () =>
    db().message.findFirst({
      where: {
        id: messageId,
        role: "assistant",
        OR: [{ solveSession: { userId } }, { conversation: { userId } }],
      },
      select: { id: true },
    });
  return (await find()) ?? (await new Promise((r) => setTimeout(r, 1500)).then(find));
}

/**
 * Lưu đánh giá (FR-SOLVE-12). rating 0 = bỏ đánh giá. Đánh giá lại thì cập nhật bản cũ.
 * Lý do và ghi chú chỉ giữ khi "không hữu ích".
 */
export async function setFeedback(
  userId: string,
  input: { messageId: string; rating: Rating | 0; reason?: FeedbackReason | null; comment?: string | null },
): Promise<void> {
  if (!(await findOwnMessage(userId, input.messageId))) {
    throw new AppError("not_found", 404, "Không tìm thấy câu trả lời này.");
  }
  const key = { userId_targetType_targetId: { userId, targetType: TARGET, targetId: input.messageId } };
  if (input.rating === 0) {
    await db().feedback.deleteMany({ where: { userId, targetType: TARGET, targetId: input.messageId } });
    return;
  }
  const negative = input.rating === -1;
  const data = {
    rating: input.rating,
    reason: negative ? (input.reason ?? null) : null,
    comment: negative ? input.comment?.trim() || null : null,
  };
  await db().feedback.upsert({
    where: key,
    create: { userId, targetType: TARGET, targetId: input.messageId, ...data },
    // Học sinh sửa đánh giá: admin cần xem lại (C3)
    update: { ...data, reviewedAt: null, reviewedById: null },
  });
}

/** Đánh giá hiện có của người dùng cho các tin nhắn (để hiện trạng thái nút khi mở lại trang). */
export async function myRatings(userId: string, messageIds: string[]): Promise<Map<string, Rating>> {
  if (messageIds.length === 0) return new Map();
  const rows = await db().feedback.findMany({
    where: { userId, targetType: TARGET, targetId: { in: messageIds } },
    select: { targetId: true, rating: true },
  });
  return new Map(rows.map((r) => [r.targetId, r.rating === 1 ? 1 : -1]));
}
