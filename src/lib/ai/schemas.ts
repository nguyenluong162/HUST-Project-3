import { z } from "zod";

/** Kết quả phân loại đề (FR-SOLVE-05). */
export const classificationSchema = z.object({
  is_math: z.boolean(),
  grade: z.number().int().min(1).max(12).nullable(),
  topic: z.string().describe("Tên chương hoặc chủ đề theo SGK Kết nối tri thức"),
  problem_type: z.string().describe("Dạng bài, ví dụ: giải phương trình, toán chuyển động"),
});
export type Classification = z.infer<typeof classificationSchema>;

/** Kế hoạch giải ẩn (FR-SOLVE-06). */
export const solutionPlanSchema = z.object({
  steps: z
    .array(
      z.object({
        description: z.string(),
        result: z.string().describe("Kết quả trung gian của bước"),
      }),
    )
    .min(1),
  final_answer: z.string(),
  common_mistakes: z.array(z.string()),
});
export type SolutionPlan = z.infer<typeof solutionPlanSchema>;

/** Câu hỏi trắc nghiệm (FR-QUIZ-01). */
export const quizQuestionSchema = z.object({
  stem: z.string(),
  options: z.array(z.string()).length(4),
  answer_index: z.number().int().min(0).max(3),
  explanation: z.string(),
});
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;

/** Nhận xét bước giải / câu hỏi của học sinh (FR-SOLVE-08). */
export const stepReviewSchema = z.object({
  verdict: z.enum(["correct", "partial", "incorrect", "question"]),
  reached_final_answer: z.boolean(),
  error_type: z.enum(["khai-niem", "tinh-toan", "trinh-bay"]).nullable(),
  feedback: z.string(),
});
export type StepReview = z.infer<typeof stepReviewSchema>;
