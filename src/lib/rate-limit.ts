import "server-only";
import { AppError } from "@/lib/errors";
import { slidingWindow } from "@/lib/rate-limit-core";
import { redis } from "@/lib/redis";

/** NFR-SEC-03: 30 lời gọi AI/phút mỗi người dùng, áp dụng thêm ngoài hạn mức gói. */
export const AI_CALLS_PER_MINUTE = 30;
const WINDOW_MS = 60_000;

export class RateLimitError extends AppError {
  constructor(public retryAfterS: number) {
    super(
      "rate_limited",
      429,
      `Bạn đang gửi hơi nhanh. Đợi khoảng ${retryAfterS} giây rồi thử lại nhé.`,
    );
  }
}

/**
 * Đếm 1 lời gọi AI của người dùng; ném RateLimitError (429) khi vượt 30 lần trong 60 giây gần nhất.
 * Đếm theo mỗi request tới endpoint AI (giải bài, gợi ý, nhận xét bước, lời giải, hỏi thêm, hỏi đáp,
 * OCR, tạo đề), không theo số lần gọi model bên trong: tạo một đề gọi model nhiều lần vẫn tính là 1.
 * Redis lỗi thì cho qua (ghi log): hạn mức theo ngày ở CSDL vẫn chặn phần lớn lạm dụng.
 */
export async function limitAiCalls(userId: string): Promise<void> {
  let result;
  try {
    result = await slidingWindow(redis(), `rl:ai:${userId}`, AI_CALLS_PER_MINUTE, WINDOW_MS);
  } catch (e) {
    console.error("[rate-limit] Redis unavailable, allowing request:", (e as Error).message);
    return;
  }
  if (!result.allowed) throw new RateLimitError(Math.max(1, Math.ceil(result.retryAfterMs / 1000)));
}
