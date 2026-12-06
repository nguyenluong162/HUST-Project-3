import { z } from "zod";

/**
 * Hướng dẫn trả JSON, nối vào system prompt (provider dùng json_object, không gửi schema).
 * Có ví dụ mẫu ở cuối: thiếu ví dụ, model nhanh hay chép nguyên schema thay vì trả dữ liệu.
 * Kết quả vẫn được Zod kiểm tra lại bởi Output.object.
 */
export function jsonInstruction(schema: z.ZodType, example: unknown) {
  const { $schema: _ignored, ...jsonSchema } = z.toJSONSchema(schema) as Record<string, unknown>;
  void _ignored;
  return [
    "ĐỊNH DẠNG TRẢ LỜI: chỉ trả về MỘT đối tượng JSON chứa dữ liệu, không thêm chữ nào khác.",
    `Cấu trúc (JSON Schema, chỉ để tham khảo, KHÔNG chép lại): ${JSON.stringify(jsonSchema)}`,
    'Trong chuỗi JSON, dấu gạch chéo ngược của LaTeX phải viết đôi, ví dụ "\\\\frac{1}{2}".',
    `Ví dụ một câu trả lời đúng định dạng (nội dung là của bài khác): ${JSON.stringify(example)}`,
  ].join("\n");
}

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

// Ví dụ mẫu cho jsonInstruction
export const EXAMPLES = {
  classification: { is_math: true, grade: 7, topic: "Phương trình bậc nhất một ẩn", problem_type: "Giải phương trình" },
  solutionPlan: {
    steps: [
      { description: "Chuyển các hạng tử chứa x sang vế trái, số sang vế phải", result: "3x - 2x = 5 + 7" },
      { description: "Thu gọn hai vế", result: "x = 12" },
    ],
    final_answer: "x = 12",
    common_mistakes: ["Quên đổi dấu khi chuyển vế"],
  },
  stepReview: {
    verdict: "incorrect",
    reached_final_answer: false,
    error_type: "tinh-toan",
    feedback: "Bạn chuyển vế đúng rồi, nhưng kiểm tra lại dấu của số 7 khi sang vế phải nhé.",
  },
} satisfies {
  classification: Classification;
  solutionPlan: SolutionPlan;
  stepReview: StepReview;
};
