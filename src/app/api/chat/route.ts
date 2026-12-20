import { z } from "zod";
import { CONVERSATION_ID, QUESTION_MAX_CHARS, streamChatTurn } from "@/lib/chat/service";
import { handle, jsonError, readJson } from "@/lib/http";
import { limitAiCalls } from "@/lib/rate-limit";
import { requireApiUser } from "@/lib/session";

export const maxDuration = 60;

// Chỉ nhận tin nhắn mới: lịch sử lấy từ CSDL, trình duyệt không sửa được (FR-CHAT-03).
// Lớp không nhận từ trình duyệt: luôn theo lớp trong hồ sơ, học sinh đổi lớp ở trang Tài khoản.
const bodySchema = z.object({
  id: z.string().regex(CONVERSATION_ID),
  text: z.string().trim().min(1).max(QUESTION_MAX_CHARS),
});

/** Hỏi đáp kiến thức Toán, streaming (FR-CHAT-01), có lưu lịch sử (FR-CHAT-03). Trừ 1 tin nhắn hỏi đáp mỗi lần gửi. */
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "bad_request", "Yêu cầu không hợp lệ.");

  return handle(async () => {
    const user = await requireApiUser();
    await limitAiCalls(user.id);
    return streamChatTurn(user, {
      conversationId: parsed.data.id,
      text: parsed.data.text,
      grade: user.profile.grade,
    });
  });
}
