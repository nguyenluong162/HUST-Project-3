import { z } from "zod";
import { FEEDBACK_COMMENT_MAX, FEEDBACK_REASONS, type FeedbackReason } from "@/lib/feedback/reasons";
import { setFeedback } from "@/lib/feedback/service";
import { handle, jsonError, readJson } from "@/lib/http";
import { requireApiUser } from "@/lib/session";

const bodySchema = z.object({
  messageId: z.string().min(1).max(64),
  rating: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
  reason: z
    .enum(Object.keys(FEEDBACK_REASONS) as [FeedbackReason, ...FeedbackReason[]])
    .nullable()
    .optional(),
  comment: z.string().max(FEEDBACK_COMMENT_MAX).nullable().optional(),
});

/** Đánh giá câu trả lời của gia sư: hữu ích / không, kèm lý do và ghi chú (FR-SOLVE-12). rating 0 = bỏ đánh giá. */
export async function POST(req: Request) {
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return jsonError(400, "bad_request", "Đánh giá không hợp lệ.");
  return handle(async () => {
    const user = await requireApiUser();
    await setFeedback(user.id, body.data);
    return Response.json({ ok: true });
  });
}
