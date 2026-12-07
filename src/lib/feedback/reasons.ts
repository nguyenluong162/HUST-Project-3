/** Lý do khi học sinh chọn "không hữu ích" (FR-SOLVE-12). Dùng chung cho giao diện, API và trang quản trị. */
export const FEEDBACK_REASONS = {
  wrong: "Sai kiến thức",
  leak: "Lộ đáp án",
  unclear: "Khó hiểu",
  other: "Khác",
} as const;

export type FeedbackReason = keyof typeof FEEDBACK_REASONS;
export type Rating = 1 | -1;
export const FEEDBACK_COMMENT_MAX = 500;
