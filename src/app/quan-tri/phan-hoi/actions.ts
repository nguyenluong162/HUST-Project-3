"use server";

import { refresh } from "next/cache";
import { requireAdminApi } from "@/lib/admin/guard";
import { reviewQuestion, setFeedbackReviewed, type QuestionReview } from "@/lib/admin/review";
import { AppError } from "@/lib/errors";

export interface ReviewActionState {
  error?: string;
  ok?: string;
}

/** Mỗi action tự kiểm tra quyền admin; lỗi nghiệp vụ trả về form. */
async function run(fn: (adminId: string) => Promise<string>): Promise<ReviewActionState> {
  try {
    const admin = await requireAdminApi();
    const ok = await fn(admin.id);
    refresh();
    return { ok };
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
}

export async function feedbackReviewedAction(id: string, reviewed: boolean): Promise<ReviewActionState> {
  return run(async (adminId) => {
    await setFeedbackReviewed(adminId, id, reviewed);
    return reviewed ? "Đã đánh dấu đã xem." : "Đã chuyển về chờ xem.";
  });
}

const DONE: Record<QuestionReview["action"], string> = {
  hide: "Đã gỡ câu khỏi đề",
  dismiss: "Đã đánh dấu câu đúng",
  restore: "Đã khôi phục câu",
  fix: "Đã lưu câu đã sửa",
};

/** Gỡ / bỏ qua / khôi phục (trường `op`), hoặc sửa câu (op=fix kèm nội dung). */
export async function questionReviewAction(id: string, _prev: ReviewActionState, form: FormData) {
  return run(async (adminId) => {
    const op = String(form.get("op"));
    let input: QuestionReview;
    if (op === "fix") {
      input = {
        action: "fix",
        stem: String(form.get("stem") ?? ""),
        options: [0, 1, 2, 3].map((i) => String(form.get(`option${i}`) ?? "")),
        answerIndex: Number(form.get("answerIndex") ?? Number.NaN),
        explanation: String(form.get("explanation") ?? ""),
      };
    } else if (op === "hide" || op === "dismiss" || op === "restore") {
      input = { action: op };
    } else {
      throw new AppError("bad_op", 400, "Thao tác không hợp lệ.");
    }
    const rescored = await reviewQuestion(adminId, id, input);
    return rescored ? `${DONE[input.action]}, chấm lại ${rescored} bài đã nộp.` : `${DONE[input.action]}.`;
  });
}
