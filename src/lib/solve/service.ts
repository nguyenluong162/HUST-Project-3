import "server-only";
import { generateId, generateText, Output, streamText } from "ai";
import { candidateGrades, curriculumPromptBlock, listTopics, resolveTopic, type TopicView } from "@/lib/curriculum/service";
import { db } from "@/lib/db";
import { model, modelId } from "@/lib/ai/provider";
import * as P from "@/lib/ai/prompts";
import {
  classificationSchema,
  EXAMPLES,
  jsonInstruction,
  solutionPlanSchema,
  stepReviewSchema,
  type Classification,
  type SolutionPlan,
  type StepReview,
} from "@/lib/ai/schemas";
import { repairDeep } from "@/lib/ai/latex-escapes";
import { logUsage, tracked } from "@/lib/ai/usage";
import { consumeQuota, refundQuota, withQuota } from "@/lib/billing/quota";
import { AppError } from "@/lib/errors";
import { assertSafeInput, safeOutput } from "@/lib/ai/moderation";
import { myRatings } from "@/lib/feedback/service";
import { recordSolveOutcome } from "@/lib/mastery/service";
import type { Rating } from "@/lib/feedback/reasons";
import { pageInfo, SOLVE_FILTERS, type SolveFilter } from "./list-params";
import { answerKey, findLeaks, maskLeaks, mentionsAnswer, type AnswerKey } from "./leak";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Luồng giải bài theo từng bước (SRS mục 4.2, UC-01):
 * phân loại → kế hoạch giải ẩn → gợi ý 1–3 / nhận xét bước giải → lời giải → hỏi thêm.
 */

export const MAX_HINTS = 3;
export const PROBLEM_MAX_CHARS = 4000;
export const STEP_MAX_CHARS = 2000;

export class SolveError extends AppError {}

/** Ngữ cảnh người học lấy từ hồ sơ (lớp, cách xưng hô, mục tiêu học). */
export interface Learner {
  grade?: number;
  addressForm?: P.AddressForm;
  goal?: string | null;
}

// ---------- Kiểu dữ liệu trả cho giao diện (không bao giờ chứa kế hoạch giải) ----------

export interface SolveMessageView {
  id: string;
  role: "user" | "assistant";
  kind: string;
  content: string;
  meta: Record<string, unknown> | null;
  /** Đánh giá của học sinh cho tin của gia sư (FR-SOLVE-12); chỉ có khi đọc từ CSDL. */
  rating?: Rating | null;
}

export interface SolveSessionView {
  id: string;
  problemText: string;
  grade: number | null;
  topic: string | null;
  problemType: string | null;
  status: "open" | "solved" | "revealed" | "abandoned";
  hintsUsed: number;
  maxHints: number;
  finalAnswer: string | null; // chỉ có khi đã giải xong hoặc đã xem lời giải
  messages: SolveMessageView[];
}

type SessionWithMessages = Prisma.SolveSessionGetPayload<{
  include: { messages: true; user: { select: { profile: { select: { addressForm: true; goal: true } } } } };
}>;

const SESSION_INCLUDE = {
  messages: { orderBy: { createdAt: "asc" } },
  user: { select: { profile: { select: { addressForm: true, goal: true } } } },
} satisfies Prisma.SolveSessionInclude;

function learnerOf(s: SessionWithMessages): Learner {
  return {
    grade: s.grade ?? undefined,
    addressForm: s.user.profile?.addressForm === "thay-em" ? "thay-em" : "minh-ban",
    goal: s.user.profile?.goal ?? null,
  };
}

function toMessageView(m: SessionWithMessages["messages"][number]): SolveMessageView {
  return {
    id: m.id,
    role: m.role === "user" ? "user" : "assistant",
    kind: m.kind,
    content: m.content,
    meta: (m.meta as Record<string, unknown> | null) ?? null,
  };
}

function toView(s: SessionWithMessages): SolveSessionView {
  const plan = s.plan as SolutionPlan | null;
  const done = s.status === "solved" || s.status === "revealed";
  return {
    id: s.id,
    problemText: s.problemText,
    grade: s.grade,
    topic: s.topicLabel,
    problemType: s.problemType,
    status: s.status,
    hintsUsed: s.hintsUsed,
    maxHints: MAX_HINTS,
    finalAnswer: done ? (plan?.final_answer ?? null) : null,
    messages: s.messages.map(toMessageView),
  };
}

// ---------- Tiện ích ----------

async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

async function loadOwned(userId: string, id: string): Promise<SessionWithMessages> {
  const s = await db().solveSession.findFirst({ where: { id, userId }, include: SESSION_INCLUDE });
  if (!s) throw new SolveError("not_found", 404, "Không tìm thấy phiên giải bài.");
  return s;
}

function planOf(s: SessionWithMessages): SolutionPlan {
  return solutionPlanSchema.parse(s.plan);
}

function planText(plan: SolutionPlan) {
  const steps = plan.steps.map((st, i) => `${i + 1}. ${st.description} → ${st.result}`).join("\n");
  const mistakes = plan.common_mistakes.map((m) => `- ${m}`).join("\n");
  return `Các bước:\n${steps}\n\nLỗi hay gặp:\n${mistakes || "- (không có)"}`;
}

const TRANSCRIPT_LABEL: Record<string, string> = {
  hint: "Gợi ý đã đưa",
  step: "Học sinh",
  feedback: "Nhận xét đã đưa",
  solution: "Lời giải đã trình bày",
  question: "Học sinh hỏi",
  answer: "Đã trả lời",
};

function context(s: SessionWithMessages, plan: SolutionPlan, opts: { withAnswer: boolean }) {
  const parts = [P.wrap("de_bai", s.problemText), P.wrap("ke_hoach", planText(plan))];
  if (opts.withAnswer) parts.push(P.wrap("dap_an_an", plan.final_answer));
  const transcript = s.messages
    .filter((m) => TRANSCRIPT_LABEL[m.kind])
    .map((m) => `[${TRANSCRIPT_LABEL[m.kind]}]\n${m.content}`)
    .join("\n\n");
  if (transcript) parts.push(P.wrap("lich_su", transcript));
  return parts.join("\n\n");
}

const RETRY_NO_LEAK =
  "LƯU Ý: Bản trước đã nêu đáp án cuối cùng. Viết lại, KHÔNG được nêu bất kỳ con số hay kết luận nào trong <dap_an_an>.";

/**
 * Sinh nội dung và chặn lộ đáp án: lộ thì sinh lại 1 lần, vẫn lộ thì che số.
 */
async function guardAgainstLeak<T>(
  key: AnswerKey,
  generate: (extraInstruction?: string) => Promise<T>,
  textOf: (r: T) => string,
): Promise<{ result: T; text: string; leakDetected: boolean; retried: boolean; masked: boolean }> {
  let result = await generate();
  let leaks = findLeaks(textOf(result), key);
  if (leaks.length === 0) return { result, text: textOf(result), leakDetected: false, retried: false, masked: false };

  result = await generate(RETRY_NO_LEAK);
  leaks = findLeaks(textOf(result), key);
  if (leaks.length === 0) return { result, text: textOf(result), leakDetected: true, retried: true, masked: false };

  return { result, text: maskLeaks(textOf(result), leaks), leakDetected: true, retried: true, masked: true };
}

// ---------- Nghiệp vụ ----------

export async function getSessionView(userId: string | null, id: string): Promise<SolveSessionView | null> {
  if (!userId) return null;
  const s = await db().solveSession.findFirst({ where: { id, userId }, include: SESSION_INCLUDE });
  if (!s) return null;
  const view = toView(s);
  const ratings = await myRatings(
    userId,
    view.messages.filter((m) => m.role === "assistant").map((m) => m.id),
  );
  return { ...view, messages: view.messages.map((m) => ({ ...m, rating: ratings.get(m.id) ?? null })) };
}

/** FR-SOLVE-05, FR-SOLVE-06: phân loại đề rồi lập kế hoạch giải ẩn. Trừ 1 lượt giải bài (hoàn lại nếu lỗi). */
export async function createSession(
  userId: string,
  input: { problemText: string } & Learner,
): Promise<SolveSessionView> {
  const problemText = input.problemText.trim();
  if (problemText.length < 3) throw new SolveError("problem_too_short", 400, "Đề bài quá ngắn.");
  if (problemText.length > PROBLEM_MAX_CHARS) throw new SolveError("problem_too_long", 400, "Đề bài quá dài.");
  await assertSafeInput(userId, problemText); // NFR-AI-03: chặn thì không trừ lượt, không gọi tiếp
  return withQuota(userId, "solves", () => createSessionUnmetered(userId, { ...input, problemText }));
}

/**
 * FR-SOLVE-05 + C5: phân loại đề và gắn vào bài SGK. Mục lục gửi kèm là lớp học sinh và lớp dưới;
 * thiếu mục lục hay không gắn được bài vẫn phân loại bình thường (topic = null).
 */
export async function classifyProblem(
  userId: string,
  problemText: string,
  studentGrade?: number,
): Promise<{ classification: Classification; topic: TopicView | null }> {
  const offered = await listTopics(candidateGrades(studentGrade)).catch((e) => {
    console.error("[solve] listTopics", e);
    return [];
  });
  const classification = await withRetry(() =>
    tracked({ userId, model: modelId("fast"), purpose: "classify" }, () =>
      generateText({
        model: model("fast"),
        instructions: `${P.classifyPrompt(curriculumPromptBlock(offered, studentGrade), offered.length ? studentGrade : undefined)}\n\n${jsonInstruction(classificationSchema, EXAMPLES.classification)}`,
        prompt: P.wrap("de_bai", problemText),
        output: Output.object({ schema: classificationSchema }),
        maxOutputTokens: 300,
      }),
    ),
  ).then((r) => repairDeep(r.output));
  const topic = classification.is_math
    ? await resolveTopic(classification, offered).catch((e) => {
        console.error("[solve] resolveTopic", e);
        return null;
      })
    : null;
  return { classification, topic };
}

async function createSessionUnmetered(
  userId: string,
  input: { problemText: string } & Learner,
): Promise<SolveSessionView> {
  const { problemText } = input;
  const { classification, topic } = await classifyProblem(userId, problemText, input.grade);

  if (!classification.is_math) {
    throw new SolveError(
      "not_math",
      422,
      "Đề này có vẻ không phải bài Toán. Gia sư hiện chỉ hỗ trợ môn Toán.",
    );
  }

  // Lớp của học sinh: dùng cho gợi ý và lời giải (giải thích vừa sức).
  const grade = input.grade ?? classification.grade ?? undefined;
  // Kế hoạch giải ẩn quyết định đáp án nên lập theo lớp của đề khi đề cao hơn: lập theo lớp học sinh
  // làm đáp án sai nhiều hơn (bài lớp 11 với hồ sơ lớp 6: sai 4/12, đúng lớp: 12/12, đo ngày 06/12/2026).
  const planGrade = grade && classification.grade ? Math.max(grade, classification.grade) : grade;

  const plan = await withRetry(() =>
    tracked({ userId, model: modelId("plan"), purpose: "plan" }, () =>
      generateText({
        model: model("plan"),
        instructions: `${P.planPrompt({ grade: planGrade, addressForm: input.addressForm, goal: input.goal })}\n\n${jsonInstruction(solutionPlanSchema, EXAMPLES.solutionPlan)}`,
        prompt: P.wrap("de_bai", problemText),
        output: Output.object({ schema: solutionPlanSchema }),
        maxOutputTokens: 2000,
      }),
    ),
  ).then((r) => repairDeep(r.output));

  const s = await db().solveSession.create({
    data: {
      userId,
      problemText,
      grade: grade ?? null,
      topicId: topic?.id ?? null,
      topicLabel: topic?.title ?? (classification.topic || null),
      problemType: classification.problem_type || null,
      plan,
    },
    include: SESSION_INCLUDE,
  });
  return toView(s);
}

/** FR-SOLVE-07: gợi ý mức tiếp theo, không lộ đáp án. */
export async function nextHint(userId: string, id: string): Promise<SolveMessageView> {
  const s = await loadOwned(userId, id);
  if (s.status !== "open") throw new SolveError("session_closed", 409, "Bài này đã kết thúc.");
  if (s.hintsUsed >= MAX_HINTS) throw new SolveError("no_more_hints", 409, "Bạn đã dùng hết 3 gợi ý.");

  const plan = planOf(s);
  const level = (s.hintsUsed + 1) as 1 | 2 | 3;
  const key = answerKey(plan.final_answer, s.problemText);
  const ctx = context(s, plan, { withAnswer: true });

  const guarded = await guardAgainstLeak(
    key,
    (extra) =>
      tracked({ userId, model: modelId("hint"), purpose: `hint-${level}` }, () =>
        generateText({
          model: model("hint"),
          instructions: [P.hintPrompt(learnerOf(s), level), extra].filter(Boolean).join("\n\n"),
          prompt: ctx,
          maxOutputTokens: 600,
        }),
      ),
    (r) => r.text,
  );
  const out = await safeOutput(userId, guarded.text); // NFR-AI-03: kiểm duyệt đầu ra

  const message = await db().$transaction(async (tx) => {
    // Chống bấm hai lần: chỉ tăng nếu chưa ai tăng trước
    const { count } = await tx.solveSession.updateMany({
      where: { id, hintsUsed: s.hintsUsed, status: "open" },
      data: { hintsUsed: { increment: 1 } },
    });
    if (count === 0) throw new SolveError("conflict", 409, "Gợi ý vừa được tạo, hãy tải lại trang.");
    return tx.message.create({
      data: {
        solveSessionId: id,
        role: "assistant",
        kind: "hint",
        content: out.text,
        model: modelId("hint"),
        meta: {
          level,
          leakDetected: guarded.leakDetected,
          retried: guarded.retried,
          masked: guarded.masked,
          ...(out.blocked ? { moderated: true } : {}),
        },
      },
    });
  });
  return toMessageView(message);
}

/** FR-SOLVE-08: nhận xét bước giải hoặc trả lời câu hỏi, không lộ đáp án. */
export async function reviewStep(
  userId: string,
  id: string,
  text: string,
): Promise<{ messages: SolveMessageView[]; status: SolveSessionView["status"]; finalAnswer: string | null }> {
  const studentText = text.trim();
  if (!studentText) throw new SolveError("empty", 400, "Bạn chưa nhập nội dung.");
  if (studentText.length > STEP_MAX_CHARS) throw new SolveError("too_long", 400, "Nội dung quá dài.");

  const s = await loadOwned(userId, id);
  if (s.status !== "open") throw new SolveError("session_closed", 409, "Bài này đã kết thúc.");
  await assertSafeInput(userId, studentText);

  const plan = planOf(s);
  const key = answerKey(plan.final_answer, s.problemText);
  const ctx = `${context(s, plan, { withAnswer: true })}\n\n${P.wrap("hoc_sinh_gui", studentText)}`;

  const generate = (extra?: string) =>
    withRetry(() =>
      tracked({ userId, model: modelId("hint"), purpose: "step-review" }, () =>
        generateText({
          model: model("hint"),
          instructions: [P.stepFeedbackPrompt(learnerOf(s)), extra, jsonInstruction(stepReviewSchema, EXAMPLES.stepReview)]
            .filter(Boolean)
            .join("\n\n"),
          prompt: ctx,
          output: Output.object({ schema: stepReviewSchema }),
          maxOutputTokens: 800,
        }),
      ),
    ).then((r) => repairDeep(r.output));

  let review: StepReview = await generate();
  // Đối chiếu: model nói "đã ra đáp án" nhưng bài làm không có đáp số → không tính
  if (review.reached_final_answer && !mentionsAnswer(studentText, key)) {
    review = { ...review, reached_final_answer: false };
  }

  let feedback = review.feedback;
  let leakMeta = { leakDetected: false, retried: false, masked: false };
  if (!review.reached_final_answer) {
    const first = review;
    const guarded = await guardAgainstLeak(
      key,
      async (extra) => (extra ? { ...(await generate(extra)), reached_final_answer: false } : first),
      (r) => r.feedback,
    );
    review = guarded.result;
    feedback = guarded.text;
    leakMeta = { leakDetected: guarded.leakDetected, retried: guarded.retried, masked: guarded.masked };
  }

  const solved = review.verdict === "correct" && review.reached_final_answer;
  const out = await safeOutput(userId, feedback);
  feedback = out.text;

  const created = await db().$transaction(async (tx) => {
    const user = await tx.message.create({
      data: { solveSessionId: id, role: "user", kind: "step", content: studentText },
    });
    const fb = await tx.message.create({
      data: {
        solveSessionId: id,
        role: "assistant",
        kind: "feedback",
        content: feedback,
        model: modelId("hint"),
        meta: { verdict: review.verdict, errorType: review.error_type, solved, ...leakMeta, ...(out.blocked ? { moderated: true } : {}) },
      },
    });
    // Chỉ chuyển từ "open": hai lần gửi cùng lúc thì chỉ một lần được tính là giải xong
    const closed = solved
      ? (await tx.solveSession.updateMany({ where: { id, status: "open" }, data: { status: "solved" } })).count === 1
      : false;
    return { pair: [user, fb], closed };
  });
  if (created.closed) await recordSolveOutcome(userId, { topicId: s.topicId, status: "solved", hintsUsed: s.hintsUsed });

  return {
    messages: created.pair.map(toMessageView),
    status: solved ? "solved" : "open",
    finalAnswer: solved ? plan.final_answer : null,
  };
}

/** Stream văn bản; `messageId` là mã tin nhắn sẽ được lưu, để trình duyệt gắn đánh giá (FR-SOLVE-12). */
function textResponse(stream: ReadableStream<string>, messageId: string) {
  return new Response(stream.pipeThrough(new TextEncoderStream()), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Message-Id": messageId },
  });
}

/** FR-SOLVE-09: lời giải đầy đủ, streaming. Gọi lại thì trả lời giải đã lưu. */
export async function streamSolution(userId: string, id: string): Promise<Response> {
  const s = await loadOwned(userId, id);
  const existing = s.messages.find((m) => m.kind === "solution");
  if (existing) {
    return textResponse(
      new ReadableStream({
        start(c) {
          c.enqueue(existing.content);
          c.close();
        },
      }),
      existing.id,
    );
  }

  const plan = planOf(s);
  await consumeQuota(userId, "solutions"); // chỉ trừ khi sinh lời giải mới
  const messageId = generateId();
  const started = Date.now();
  const result = streamText({
    model: model("response"),
    instructions: P.solutionPrompt(learnerOf(s)),
    prompt: context(s, plan, { withAnswer: true }),
    maxOutputTokens: 3000,
    onError: ({ error }) => {
      console.error("[solution] stream error", error);
      void refundQuota(userId, "solutions");
      logUsage({ userId, model: modelId("response"), purpose: "solution", latencyMs: Date.now() - started, status: "error" });
    },
    onEnd: async ({ text, usage }) => {
      logUsage({ userId, model: modelId("response"), purpose: "solution", usage, latencyMs: Date.now() - started, status: "ok" });
      if (!text.trim()) return;
      // Đã stream cho học sinh; bị chặn thì bản lưu (xem lại) là câu thay thế
      const out = await safeOutput(userId, text);
      const [, revealed] = await db().$transaction([
        db().message.create({
          data: {
            id: messageId,
            solveSessionId: id,
            role: "assistant",
            kind: "solution",
            content: out.text,
            model: modelId("response"),
            ...(out.blocked ? { meta: { moderated: true } } : {}),
          },
        }),
        db().solveSession.updateMany({ where: { id, status: "open" }, data: { status: "revealed" } }),
      ]);
      // Xem lời giải khi chưa tự giải xong (FR-PROG-02); hintsUsed lấy lúc mở phiên, lúc này không còn đổi được
      if (revealed.count === 1) await recordSolveOutcome(userId, { topicId: s.topicId, status: "revealed", hintsUsed: s.hintsUsed });
    },
  });
  // Chạy hết stream và lưu kết quả kể cả khi học sinh tải lại trang giữa chừng
  result.consumeStream();
  return textResponse(result.textStream, messageId);
}

/** FR-SOLVE-10: hỏi thêm sau khi đã giải xong hoặc xem lời giải, streaming. */
export async function streamFollowUp(userId: string, id: string, question: string): Promise<Response> {
  const q = question.trim();
  if (!q) throw new SolveError("empty", 400, "Bạn chưa nhập câu hỏi.");
  if (q.length > STEP_MAX_CHARS) throw new SolveError("too_long", 400, "Câu hỏi quá dài.");

  const s = await loadOwned(userId, id);
  if (s.status === "open") {
    throw new SolveError("not_finished", 409, "Hãy gửi câu hỏi trong ô bước giải khi bài chưa xong.");
  }

  await assertSafeInput(userId, q);
  const plan = planOf(s);
  await consumeQuota(userId, "messages");
  await db().message.create({ data: { solveSessionId: id, role: "user", kind: "question", content: q } });

  const messageId = generateId();
  const started = Date.now();
  const result = streamText({
    model: model("response"),
    instructions: P.followUpPrompt(learnerOf(s)),
    prompt: `${context(s, plan, { withAnswer: true })}\n\n${P.wrap("cau_hoi", q)}`,
    maxOutputTokens: 1500,
    onError: ({ error }) => {
      console.error("[follow-up] stream error", error);
      void refundQuota(userId, "messages");
      logUsage({ userId, model: modelId("response"), purpose: "follow-up", latencyMs: Date.now() - started, status: "error" });
    },
    onEnd: async ({ text, usage }) => {
      logUsage({ userId, model: modelId("response"), purpose: "follow-up", usage, latencyMs: Date.now() - started, status: "ok" });
      if (text.trim()) {
        const out = await safeOutput(userId, text);
        await db().message.create({
          data: {
            id: messageId,
            solveSessionId: id,
            role: "assistant",
            kind: "answer",
            content: out.text,
            model: modelId("response"),
            ...(out.blocked ? { meta: { moderated: true } } : {}),
          },
        });
      }
    },
  });
  // Chạy hết stream và lưu kết quả kể cả khi học sinh tải lại trang giữa chừng
  result.consumeStream();
  return textResponse(result.textStream, messageId);
}

// ---------- Danh sách phiên gần đây (trang chủ) ----------

export interface RecentSessionView {
  id: string;
  problemText: string;
  status: SolveSessionView["status"];
  hintsUsed: number;
  maxHints: number;
  createdAt: Date;
}

export async function listRecentSessions(userId: string, take = 5): Promise<RecentSessionView[]> {
  const rows = await db().solveSession.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    select: { id: true, problemText: true, status: true, hintsUsed: true, createdAt: true },
  });
  return rows.map((r) => ({ ...r, maxHints: MAX_HINTS }));
}

// ---------- Danh sách đầy đủ có lọc và phân trang (/bai-giai) ----------

export interface SessionPage {
  items: RecentSessionView[];
  filter: SolveFilter;
  page: number;
  pages: number;
  /** Số bài theo từng bộ lọc, hiện trên các tab. */
  counts: Record<SolveFilter, number>;
}

export async function listSessionsPage(userId: string, filter: SolveFilter, page: number): Promise<SessionPage> {
  const groups = await db().solveSession.groupBy({ by: ["status"], where: { userId }, _count: { _all: true } });
  const countOf = (f: SolveFilter) => {
    const statuses = SOLVE_FILTERS[f].statuses as readonly string[] | null;
    return groups.filter((g) => !statuses || statuses.includes(g.status)).reduce((n, g) => n + g._count._all, 0);
  };
  const counts = { "": countOf(""), "dang-lam": countOf("dang-lam"), "da-xong": countOf("da-xong") };

  const statuses = SOLVE_FILTERS[filter].statuses;
  const { pages, current, skip, take } = pageInfo(counts[filter], page);
  const rows = await db().solveSession.findMany({
    where: { userId, ...(statuses ? { status: { in: [...statuses] } } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
    select: { id: true, problemText: true, status: true, hintsUsed: true, createdAt: true },
  });
  return { items: rows.map((r) => ({ ...r, maxHints: MAX_HINTS })), filter, page: current, pages, counts };
}
