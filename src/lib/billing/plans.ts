/**
 * Gói dịch vụ và hạn mức theo ngày (SRS mục 4.10). Số liệu là đề xuất ban đầu, chưa chốt giá.
 */
export type PlanId = "free" | "premium";
export type QuotaKind = "solves" | "solutions" | "messages" | "quizzes" | "grades";

export const UNLIMITED = 1_000_000;

export const PLAN_LIMITS: Record<PlanId, Record<QuotaKind, number>> = {
  free: { solves: 5, solutions: 3, messages: 20, quizzes: 2, grades: 1 },
  premium: { solves: 50, solutions: UNLIMITED, messages: 200, quizzes: 20, grades: 20 },
};

export const PLAN_NAME: Record<PlanId, string> = { free: "Free", premium: "Premium" };

export const QUOTA_LABEL: Record<QuotaKind, string> = {
  solves: "lượt giải bài",
  solutions: "lượt xem lời giải",
  messages: "tin nhắn hỏi đáp",
  quizzes: "đề trắc nghiệm",
  grades: "lượt chấm bài",
};

/** Ngày hiện tại theo giờ Việt Nam, dạng YYYY-MM-DD. Hạn mức đặt lại lúc 00:00 (FR-AUTH-05). */
export function vnDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
