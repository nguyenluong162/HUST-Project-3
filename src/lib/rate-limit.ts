import "server-only";
import { createHash } from "node:crypto";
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

/** Chống dùng app để gửi thư rác: mỗi địa chỉ nhận ≤ 3 email/giờ, mỗi tài khoản ≤ 5 email/ngày. */
export const EMAIL_LIMITS = {
  perRecipient: { limit: 3, windowMs: 60 * 60_000 },
  perUser: { limit: 5, windowMs: 24 * 60 * 60_000 },
} as const;

/**
 * Đếm 1 email hệ thống sắp gửi; ném AppError 429 khi vượt hạn mức. Đếm cả lần gửi thất bại, để
 * bấm "Gửi lại" liên tục khi dịch vụ email lỗi cũng không gửi dồn. Redis lỗi thì cho qua (ghi log):
 * vẫn còn thời gian chờ 2 phút giữa hai lần gửi, kiểm tra trong CSDL.
 */
export async function limitEmails(userId: string, to: string): Promise<void> {
  const recipient = createHash("sha256").update(to.trim().toLowerCase()).digest("hex");
  const checks = [
    { key: `rl:email:to:${recipient}`, ...EMAIL_LIMITS.perRecipient, what: "tới địa chỉ này" },
    { key: `rl:email:user:${userId}`, ...EMAIL_LIMITS.perUser, what: "hôm nay" },
  ];
  for (const c of checks) {
    let result;
    try {
      result = await slidingWindow(redis(), c.key, c.limit, c.windowMs);
    } catch (e) {
      console.error("[rate-limit] Redis unavailable, allowing email:", (e as Error).message);
      return;
    }
    if (!result.allowed) {
      const minutes = Math.max(1, Math.ceil(result.retryAfterMs / 60_000));
      const wait = minutes >= 60 ? `${Math.ceil(minutes / 60)} giờ` : `${minutes} phút`;
      throw new AppError("email_rate_limited", 429, `Đã gửi đủ số email cho phép ${c.what}. Bạn thử lại sau khoảng ${wait} nhé.`);
    }
  }
}
