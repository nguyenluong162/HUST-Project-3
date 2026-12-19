import { assertSafeInput } from "@/lib/ai/moderation";
import "server-only";
import { generateText, Output } from "ai";
import { describeTopic, usableTopic } from "@/lib/curriculum/service";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { repairDeep } from "@/lib/ai/latex-escapes";
import { model, modelId } from "@/lib/ai/provider";
import * as P from "@/lib/ai/prompts";
import { jsonInstruction, QUIZ_EXAMPLES, quizBatchSchema, quizVerifySchema } from "@/lib/ai/schemas";
import { tracked } from "@/lib/ai/usage";
import { withQuota } from "@/lib/billing/quota";
import { dedupe, expandAnswers, OPTION_LABELS, scoreAttempt, shuffleOptions, stemKey, type QuizItem } from "./helpers";
import { recordQuizAttempt } from "@/lib/mastery/service";

/**
 * Trắc nghiệm (SRS 4.4, UC-02): soạn đề → kiểm tra từng đáp án bằng một lượt giải độc lập
 * → bỏ / soạn lại câu lệch → làm bài → chấm → báo câu sai.
 */

export const BATCH_SIZE = 3; // lô nhỏ chạy song song nhanh hơn lô lớn
// Soạn dư để ít phải chạy thêm vòng; đề khó bị loại nhiều hơn nên soạn dư nhiều hơn
const OVERGENERATE: Record<P.Difficulty, number> = { de: 1.3, "trung-binh": 1.4, kho: 2 };
export const MAX_ROUNDS = 3; // lô đầu + tối đa 2 lần soạn lại câu lệch (FR-QUIZ-02)
export const COUNT_OPTIONS = [5, 10, 15, 20, 30] as const;

export interface QuizRequest {
  grade: number;
  topic: string;
  /** Bài trong danh mục SGK (C5). Có thì soạn theo bài đó, `topic` chỉ để dự phòng. */
  topicId?: string | null;
  difficulty: P.Difficulty;
  count: number;
  timeLimitS: number | null;
}

export interface QuizProgress {
  message: string;
  done: number;
  total: number;
}

// ---------- Soạn đề ----------

async function generateBatch(userId: string, req: QuizRequest, n: number, batch: number, batches: number, avoid: string[]) {
  const prompt = [
    P.wrap("chu_de", req.topic),
    avoid.length ? P.wrap("tranh", `Không lặp lại các câu sau:\n${avoid.map((s) => `- ${s}`).join("\n")}`) : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  const r = await tracked({ userId, model: modelId("tool"), purpose: "quiz-generate" }, () =>
    generateText({
      model: model("tool"),
      instructions: `${P.quizGeneratePrompt({ grade: req.grade, difficulty: req.difficulty, count: n, batch, batches })}\n\n${jsonInstruction(quizBatchSchema, QUIZ_EXAMPLES.batch)}`,
      prompt,
      output: Output.object({ schema: quizBatchSchema }),
      maxOutputTokens: 4000,
    }),
  );
  // Bỏ trường nháp `design`, chỉ giữ câu hỏi
  return repairDeep(r.output).questions.map(({ stem, options, explanation, answer_index }) => ({
    stem,
    options,
    explanation,
    answer_index,
  }));
}

/** Giải lại câu hỏi mà không biết đáp án đã gán; trả về phương án model chọn và đề có hợp lệ không. */
async function solveIndependently(
  userId: string,
  grade: number,
  q: QuizItem,
  role: "plan",
): Promise<{ answer: number; valid: boolean }> {
  const text = `${q.stem}\n\n${q.options.map((o, i) => `${OPTION_LABELS[i]}. ${o}`).join("\n")}`;
  const r = await tracked({ userId, model: modelId(role), purpose: "quiz-verify" }, () =>
    generateText({
      model: model(role),
      instructions: `${P.quizVerifyPrompt(grade)}\n\n${jsonInstruction(quizVerifySchema, QUIZ_EXAMPLES.verify)}`,
      prompt: P.wrap("cau_hoi", text),
      output: Output.object({ schema: quizVerifySchema }),
      maxOutputTokens: 800,
    }),
  );
  return { answer: r.output.answer_index, valid: r.output.valid };
}

/**
 * FR-QUIZ-02: chỉ giữ câu khi lượt giải độc lập khớp đáp án đã gán và đánh giá đề hợp lệ.
 * Đã thử "hỏi ý kiến thứ hai khi lệch": làm lọt câu sai (kiểm tra chéo: 0 → 2 câu đáng ngờ / 40) nên bỏ.
 */
async function verifyQuestion(userId: string, grade: number, q: QuizItem): Promise<boolean> {
  const r = await solveIndependently(userId, grade, q, "plan");
  return r.valid && r.answer === q.answer_index;
}

/** FR-QUIZ-01/02/04. Trừ 1 lượt "đề trắc nghiệm"; không soạn được câu nào thì hoàn lượt. */
export async function createQuiz(
  userId: string,
  req: QuizRequest,
  onProgress: (p: QuizProgress) => void = () => {},
): Promise<{ quizId: string; count: number; rejected: number }> {
  const lesson = req.topicId ? await usableTopic(req.topicId, req.grade) : null;
  const topic = lesson ? lesson.title : req.topic.trim();
  if (topic.length < 2) throw new AppError("topic_required", 400, "Hãy nhập chủ đề.");
  // NFR-AI-03: chặn thì không trừ lượt, không soạn đề. Bài trong danh mục do admin soạn, không cần kiểm duyệt.
  if (!lesson) await assertSafeInput(userId, topic);
  // Prompt soạn đề: kèm lớp, chương, số bài để model bám đúng phạm vi của bài trong sách
  const promptTopic = lesson ? describeTopic(lesson) : topic;

  return withQuota(userId, "quizzes", async () => {
    // Câu không được ra lại (FR-QUIZ-04, C3), cùng lớp: mọi câu admin đã gỡ, và câu bị báo sai đang chờ xem.
    // Bộ lọc trùng đề (stemKey) loại hết các câu này; prompt chỉ nhắc 30 câu gần nhất cho ngắn.
    const reported = await db().question.findMany({
      where: {
        quiz: { grade: req.grade },
        OR: [{ hiddenAt: { not: null } }, { reported: true, reviewStatus: null }],
      },
      select: { stem: true },
      orderBy: { id: "desc" },
      take: 2000,
    });
    const seen = new Set(reported.map((r) => stemKey(r.stem)));

    const accepted: QuizItem[] = [];
    let rejected = 0;

    for (let round = 0; round < MAX_ROUNDS && accepted.length < req.count; round++) {
      const missing = req.count - accepted.length;
      const want = Math.ceil(missing * OVERGENERATE[req.difficulty]);
      const sizes = Array.from({ length: Math.ceil(want / BATCH_SIZE) }, (_, i) =>
        Math.min(BATCH_SIZE, want - i * BATCH_SIZE),
      );
      onProgress({
        message: round === 0 ? `Đang soạn ${req.count} câu hỏi…` : `Đang soạn ${missing} câu thay thế…`,
        done: accepted.length,
        total: req.count,
      });

      const avoid = [...accepted.map((q) => q.stem), ...reported.slice(0, 30).map((r) => r.stem)].slice(0, 30);
      const batches = await Promise.allSettled(
        sizes.map((n, i) => generateBatch(userId, { ...req, topic: promptTopic }, n, i + 1, sizes.length, avoid)),
      );
      const candidates = dedupe(
        batches.flatMap((b) => (b.status === "fulfilled" ? b.value : [])),
        seen,
      );

      let checked = 0;
      const verdicts = await Promise.all(
        candidates.map(async (q) => {
          const ok = await verifyQuestion(userId, req.grade, q).catch(() => false);
          checked++;
          onProgress({
            message: `Đang kiểm tra đáp án (${checked}/${candidates.length})…`,
            done: accepted.length,
            total: req.count,
          });
          return ok;
        }),
      );
      candidates.forEach((q, i) => {
        if (!verdicts[i]) rejected++;
        else if (accepted.length < req.count) accepted.push(shuffleOptions(q));
      });
    }

    if (accepted.length === 0) {
      throw new AppError("generation_failed", 502, "Chưa soạn được câu hỏi nào cho chủ đề này. Bạn thử chủ đề khác nhé.");
    }

    const quiz = await db().quiz.create({
      data: {
        userId,
        grade: req.grade,
        difficulty: req.difficulty,
        topicLabel: topic,
        topicId: lesson?.id ?? null,
        timeLimitS: req.timeLimitS,
        questions: {
          create: accepted.slice(0, req.count).map((q, i) => ({
            stem: q.stem,
            options: q.options,
            answerIndex: q.answer_index,
            explanation: q.explanation,
            verified: true,
            position: i,
            topicId: lesson?.id ?? null,
          })),
        },
      },
      select: { id: true, _count: { select: { questions: true } } },
    });
    onProgress({ message: "Xong!", done: quiz._count.questions, total: req.count });
    return { quizId: quiz.id, count: quiz._count.questions, rejected };
  });
}

// ---------- Làm bài ----------

export interface QuizTakeView {
  id: string;
  topic: string;
  grade: number;
  difficulty: P.Difficulty;
  timeLimitS: number | null;
  questions: { id: string; stem: string; options: string[] }[]; // không có đáp án
}

export interface QuizResultView {
  attemptId: string;
  correct: number;
  total: number;
  score: number;
  durationS: number | null;
  items: {
    id: string;
    stem: string;
    options: string[];
    answerIndex: number;
    chosen: number;
    explanation: string;
    reported: boolean;
    /** Admin đã gỡ câu này vì sai (C3): không tính điểm */
    removed: boolean;
  }[];
}

function asDifficulty(d: string): P.Difficulty {
  return d in P.DIFFICULTY_LABEL ? (d as P.Difficulty) : "trung-binh";
}

export async function getQuizForTaking(userId: string, quizId: string): Promise<QuizTakeView | null> {
  const quiz = await db().quiz.findFirst({
    where: { id: quizId, userId },
    include: {
      // Câu admin đã gỡ (C3) không còn trong lần làm bài mới
      questions: { where: { hiddenAt: null }, orderBy: { position: "asc" }, select: { id: true, stem: true, options: true } },
    },
  });
  if (!quiz) return null;
  return {
    id: quiz.id,
    topic: quiz.topicLabel,
    grade: quiz.grade,
    difficulty: asDifficulty(quiz.difficulty),
    timeLimitS: quiz.timeLimitS,
    questions: quiz.questions,
  };
}

/** FR-QUIZ-03: chấm tại server, không cần gọi AI. */
export async function submitAttempt(
  userId: string,
  quizId: string,
  answers: number[],
  durationS: number | null,
): Promise<QuizResultView> {
  const quiz = await db().quiz.findFirst({
    where: { id: quizId, userId },
    include: { questions: { orderBy: { position: "asc" } } },
  });
  if (!quiz) throw new AppError("not_found", 404, "Không tìm thấy đề.");
  // Bài làm chỉ gồm các câu còn hiện; lưu đủ độ dài theo thứ tự câu trong đề (câu đã gỡ là -1)
  const removed = quiz.questions.map((q) => q.hiddenAt !== null);
  const full = expandAnswers(answers, removed);
  if (!full || answers.some((a) => !Number.isInteger(a) || a < -1 || a > 3)) {
    throw new AppError("bad_answers", 400, "Bài làm không hợp lệ.");
  }

  const { correct, total, score } = scoreAttempt(full, quiz.questions.map((q) => q.answerIndex), removed);
  const attempt = await db().quizAttempt.create({
    data: { quizId, userId, answers: full, score, durationS: durationS === null ? null : Math.max(0, Math.round(durationS)) },
  });
  await recordQuizAttempt(userId, quiz, full); // FR-PROG-02; lỗi chỉ ghi log
  return {
    attemptId: attempt.id,
    correct,
    total,
    score,
    durationS: attempt.durationS,
    items: quiz.questions.map((q, i) => ({
      id: q.id,
      stem: q.stem,
      options: q.options,
      answerIndex: q.answerIndex,
      chosen: full[i],
      explanation: q.explanation,
      reported: q.reported,
      removed: removed[i],
    })),
  };
}

export async function getAttemptResult(userId: string, attemptId: string): Promise<QuizResultView | null> {
  const a = await db().quizAttempt.findFirst({
    where: { id: attemptId, userId },
    include: { quiz: { include: { questions: { orderBy: { position: "asc" } } } } },
  });
  if (!a) return null;
  const removed = a.quiz.questions.map((q) => q.hiddenAt !== null);
  // Chấm lại theo đáp án hiện tại: admin có thể đã sửa đáp án hoặc gỡ câu (C3)
  const { correct, total, score } = scoreAttempt(a.answers, a.quiz.questions.map((q) => q.answerIndex), removed);
  return {
    attemptId: a.id,
    correct,
    total,
    score,
    durationS: a.durationS,
    items: a.quiz.questions.map((q, i) => ({
      id: q.id,
      stem: q.stem,
      options: q.options,
      answerIndex: q.answerIndex,
      chosen: a.answers[i] ?? -1,
      explanation: q.explanation,
      reported: q.reported,
      removed: removed[i],
    })),
  };
}

/** FR-QUIZ-04: báo câu sai. Chỉ báo được câu trong đề của mình và sau khi đã nộp bài. */
export async function reportQuestion(userId: string, questionId: string, reason: string | null) {
  const q = await db().question.findFirst({
    where: { id: questionId, hiddenAt: null, quiz: { userId, attempts: { some: { userId } } } },
    select: { id: true },
  });
  if (!q) throw new AppError("not_found", 404, "Không tìm thấy câu hỏi.");
  await db().question.update({
    where: { id: q.id },
    // Báo lại câu admin từng xem (đã sửa / cho là đúng): mở lại để admin xem lần nữa
    data: { reported: true, reportReason: reason?.trim().slice(0, 500) || null, reviewStatus: null },
  });
}

/** Chấm lại mọi bài đã nộp của một đề sau khi admin sửa đáp án hoặc gỡ câu (C3). */
export async function rescoreQuiz(quizId: string): Promise<number> {
  const quiz = await db().quiz.findUnique({
    where: { id: quizId },
    select: {
      questions: { orderBy: { position: "asc" }, select: { answerIndex: true, hiddenAt: true } },
      attempts: { select: { id: true, answers: true, score: true } },
    },
  });
  if (!quiz) return 0;
  const keys = quiz.questions.map((q) => q.answerIndex);
  const removed = quiz.questions.map((q) => q.hiddenAt !== null);
  const changed = quiz.attempts
    .map((a) => ({ id: a.id, old: a.score, score: scoreAttempt(a.answers, keys, removed).score }))
    .filter((a) => a.score !== a.old);
  await db().$transaction(changed.map((a) => db().quizAttempt.update({ where: { id: a.id }, data: { score: a.score } })));
  return changed.length;
}

export interface QuizListItem {
  id: string;
  topic: string;
  grade: number;
  difficulty: P.Difficulty;
  questionCount: number;
  bestScore: number | null;
  attempts: number;
  createdAt: Date;
}

export async function listQuizzes(userId: string): Promise<QuizListItem[]> {
  const quizzes = await db().quiz.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { _count: { select: { questions: { where: { hiddenAt: null } } } }, attempts: { select: { score: true } } },
  });
  return quizzes.map((q) => ({
    id: q.id,
    topic: q.topicLabel,
    grade: q.grade,
    difficulty: asDifficulty(q.difficulty),
    questionCount: q._count.questions,
    bestScore: q.attempts.length ? Math.max(...q.attempts.map((a) => a.score)) : null,
    attempts: q.attempts.length,
    createdAt: q.createdAt,
  }));
}
