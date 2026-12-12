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
  // Có thể thiếu: không có <muc_luc> thì model thường bỏ trường này
  lesson_code: z.string().nullable().optional().describe('Mã bài trong <muc_luc>, ví dụ "8-25"; null nếu không có bài nào khớp'),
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

/**
 * Câu hỏi trắc nghiệm (FR-QUIZ-01). Thứ tự trường có chủ ý: model viết lời giải (explanation)
 * TRƯỚC khi chọn answer_index, nên chọn đáp án sau khi đã tính.
 */
export const quizQuestionSchema = z.object({
  stem: z.string(),
  options: z.array(z.string()).length(4),
  explanation: z.string(),
  answer_index: z.number().int().min(0).max(3),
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
  classification: {
    is_math: true,
    grade: 8,
    topic: "Phương trình bậc nhất một ẩn",
    problem_type: "Giải phương trình",
    lesson_code: "8-25",
  },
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

/**
 * Câu nháp khi soạn: `design` đứng đầu để model thiết kế ngược (chọn đáp án, dựng số liệu, tính thử)
 * TRƯỚC khi viết đề. Không có bước này, model viết đề trước rồi mới phát hiện số liệu không ra đáp án.
 */
export const quizDraftSchema = z.object({
  design: z.string().describe("Nháp: đáp án dự định, số liệu chọn, phép tính kiểm tra. Tối đa 3 câu."),
  ...quizQuestionSchema.shape,
});

/** Một lô câu trắc nghiệm (FR-QUIZ-01). */
export const quizBatchSchema = z.object({ questions: z.array(quizDraftSchema).min(1) });
export type QuizBatch = z.infer<typeof quizBatchSchema>;

/** Giải độc lập một câu trắc nghiệm để kiểm tra đáp án (FR-QUIZ-02). */
export const quizVerifySchema = z.object({
  working: z.string().describe("Lời giải ngắn, tối đa 3 câu"),
  answer_index: z.number().int().min(0).max(3),
  valid: z.boolean().describe("true khi đề rõ ràng và có ĐÚNG MỘT phương án đúng"),
});
export type QuizVerify = z.infer<typeof quizVerifySchema>;

export const QUIZ_EXAMPLES = {
  batch: {
    questions: [
      {
        design: "Chọn đáp án 5/6. Lấy 2/3 = 4/6 cộng 1/6 = 5/6. Nhiễu: cộng tử cộng mẫu 3/9, quên quy đồng 3/6, trừ nhầm 1/2.",
        stem: "Kết quả của phép tính $\\frac{2}{3} + \\frac{1}{6}$ là:",
        options: ["$\\frac{5}{6}$", "$\\frac{3}{9}$", "$\\frac{1}{2}$", "$\\frac{3}{6}$"],
        explanation: "Quy đồng: $\\frac{2}{3} = \\frac{4}{6}$, nên tổng là $\\frac{4}{6} + \\frac{1}{6} = \\frac{5}{6}$ (phương án thứ nhất).",
        answer_index: 0,
      },
    ],
  },
  verify: { working: "Quy đồng mẫu 6: 4/6 + 1/6 = 5/6, là phương án A.", answer_index: 0, valid: true },
} satisfies { batch: QuizBatch; verify: QuizVerify };
