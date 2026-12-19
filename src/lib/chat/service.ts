import "server-only";
import { createUIMessageStream, createUIMessageStreamResponse, generateId, generateText, streamText, toUIMessageStream, type ModelMessage } from "ai";
import { db } from "@/lib/db";
import { BLOCKED_MESSAGE, moderate, safeOutput, SELF_HARM_SUPPORT, type ModerationCategory } from "@/lib/ai/moderation";
import { model, modelId } from "@/lib/ai/provider";
import * as P from "@/lib/ai/prompts";
import { logUsage, tracked } from "@/lib/ai/usage";
import { consumeQuota, refundQuota } from "@/lib/billing/quota";
import { AppError } from "@/lib/errors";
import type { Rating } from "@/lib/feedback/reasons";
import { myRatings } from "@/lib/feedback/service";
import { cleanTitle, fallbackTitle, likePattern, normalizeQuery, snippetAround } from "./search";

/** Mã hội thoại do trình duyệt sinh (generateId của AI SDK) trước tin nhắn đầu tiên. */
export const CONVERSATION_ID = /^[A-Za-z0-9_-]{10,40}$/;
export const QUESTION_MAX_CHARS = 4000;
/** Số tin nhắn gần nhất gửi kèm làm ngữ cảnh cho model. */
const HISTORY_LIMIT = 20;

export interface ChatMessageView {
  id: string;
  role: "user" | "assistant";
  text: string;
  rating: Rating | null;
}

export interface ConversationView {
  id: string;
  title: string;
  grade: number | null;
  messages: ChatMessageView[];
}

export interface ConversationListItem {
  id: string;
  title: string;
  updatedAt: Date;
  snippet: { before: string; match: string; after: string } | null;
}

const notFound = () => new AppError("not_found", 404, "Không tìm thấy cuộc hỏi đáp.");

/** Hội thoại của người dùng kèm toàn bộ tin nhắn; không phải của họ → null. */
export async function getConversation(userId: string, id: string): Promise<ConversationView | null> {
  if (!CONVERSATION_ID.test(id)) return null;
  const c = await db().conversation.findFirst({
    where: { id, userId },
    select: {
      id: true,
      title: true,
      grade: true,
      messages: { orderBy: { createdAt: "asc" }, select: { id: true, role: true, content: true } },
    },
  });
  if (!c) return null;
  const ratings = await myRatings(
    userId,
    c.messages.filter((m) => m.role === "assistant").map((m) => m.id),
  );
  return {
    id: c.id,
    title: c.title ?? "Hỏi đáp",
    grade: c.grade,
    messages: c.messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({ id: m.id, role: m.role as "user" | "assistant", text: m.content, rating: ratings.get(m.id) ?? null })),
  };
}

/**
 * Một lượt hỏi đáp (FR-CHAT-01/03): lưu câu hỏi, trả lời dạng stream với ngữ cảnh lấy từ CSDL
 * (không tin lịch sử do trình duyệt gửi), lưu câu trả lời. Hội thoại mới được tạo ở tin nhắn đầu tiên
 * và được gemma-latency đặt tiêu đề sau câu trả lời đầu tiên. Trừ 1 tin nhắn hỏi đáp.
 */
export async function streamChatTurn(
  user: { id: string; profile: { grade: number; addressForm: "minh-ban" | "thay-em"; goal: string | null } },
  input: { conversationId: string; text: string; grade: number },
): Promise<Response> {
  const text = input.text.trim();
  if (!text) throw new AppError("empty", 400, "Bạn chưa nhập câu hỏi.");
  if (text.length > QUESTION_MAX_CHARS) throw new AppError("too_long", 400, "Câu hỏi quá dài.");
  if (!CONVERSATION_ID.test(input.conversationId)) throw notFound();

  const existing = await db().conversation.findUnique({
    where: { id: input.conversationId },
    select: { userId: true },
  });
  if (existing && existing.userId !== user.id) throw notFound();
  const isNew = !existing;

  // NFR-AI-03: kiểm duyệt trước khi gọi model; bị chặn thì gia sư trả lời bằng câu cố định, không trừ lượt
  const category = await moderate(text, { userId: user.id, direction: "input" });
  if (category !== "safe") return blockedTurn(user.id, input.conversationId, isNew, input.grade, text, category);

  await consumeQuota(user.id, "messages");

  const conversationId = input.conversationId;
  let history: { role: "user" | "assistant"; content: string }[] = [];
  try {
    if (isNew) {
      await db().conversation.create({
        data: { id: conversationId, userId: user.id, grade: input.grade, title: fallbackTitle(text) },
      });
    } else {
      const rows = await db().message.findMany({
        where: { conversationId, role: { in: ["user", "assistant"] } },
        orderBy: { createdAt: "desc" },
        take: HISTORY_LIMIT,
        select: { role: true, content: true },
      });
      history = rows.reverse().map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
      await db().conversation.update({ where: { id: conversationId }, data: { grade: input.grade } });
    }
    await db().message.create({ data: { conversationId, role: "user", kind: "chat", content: text } });
  } catch (e) {
    await refundQuota(user.id, "messages");
    // Hai tab cùng gửi tin đầu tiên của một hội thoại: tab sau trùng khoá
    if ((e as { code?: string }).code === "P2002") throw new AppError("conflict", 409, "Bạn thử gửi lại nhé.");
    throw e;
  }

  const messages: ModelMessage[] = [...history, { role: "user", content: text }];
  const modelName = modelId("response");
  // Mã câu trả lời sinh trước: gửi kèm stream và dùng khi lưu, để trình duyệt gắn đánh giá (FR-SOLVE-12)
  const answerId = generateId();
  const started = Date.now();

  const result = streamText({
    model: model("response"),
    instructions: P.chatPrompt({ grade: input.grade, addressForm: user.profile.addressForm, goal: user.profile.goal }),
    messages,
    maxOutputTokens: 2000,
    // Proxy treo thì báo lỗi (và hoàn lượt) thay vì để học sinh chờ mãi
    timeout: { firstChunkMs: 30_000, chunkMs: 20_000 },
    onError: ({ error }) => {
      console.error("[chat] stream error", error);
      void refundQuota(user.id, "messages");
      logUsage({ userId: user.id, model: modelName, purpose: "chat", latencyMs: Date.now() - started, status: "error" });
    },
    onEnd: async ({ text: answer, usage }) => {
      const latencyMs = Date.now() - started;
      logUsage({ userId: user.id, model: modelName, purpose: "chat", usage, latencyMs, status: "ok" });
      if (!answer.trim()) return;
      // Đã stream cho học sinh; bị chặn thì bản lưu (xem lại, ngữ cảnh lượt sau) là câu thay thế
      const out = await safeOutput(user.id, answer);
      await db().message.create({
        data: {
          id: answerId,
          conversationId,
          role: "assistant",
          kind: "chat",
          content: out.text,
          ...(out.blocked ? { meta: { moderated: true } } : {}),
          model: modelName,
          tokensIn: usage?.inputTokens ?? null,
          tokensOut: usage?.outputTokens ?? null,
          latencyMs,
          // Mốc thời gian lúc bắt đầu trả lời: nếu học sinh bấm Dừng rồi hỏi tiếp ngay, câu trả lời cũ
          // (vẫn chạy nốt ở server) vẫn đứng ngay sau câu hỏi của nó khi xem lại.
          createdAt: new Date(started),
        },
      });
      await db().conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
      if (isNew) await nameConversation(user.id, conversationId, text, answer);
    },
  });
  // Chạy hết stream và lưu câu trả lời kể cả khi học sinh bấm Dừng hoặc rời trang giữa chừng
  result.consumeStream();
  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream, generateMessageId: () => answerId }),
  });
}

/**
 * Lượt hỏi bị kiểm duyệt chặn: lưu câu hỏi (đánh dấu nhóm, để quản trị xem lại) và câu trả lời cố định,
 * trả về như một câu trả lời bình thường của gia sư. Tự hại: lời động viên kèm đường dây hỗ trợ.
 */
async function blockedTurn(
  userId: string,
  conversationId: string,
  isNew: boolean,
  grade: number,
  text: string,
  category: Exclude<ModerationCategory, "safe">,
): Promise<Response> {
  const reply = category === "self_harm" ? SELF_HARM_SUPPORT : BLOCKED_MESSAGE;
  const answerId = generateId();
  if (isNew) {
    await db().conversation.create({
      data: { id: conversationId, userId, grade, title: category === "self_harm" ? "Cần được hỗ trợ" : "Nội dung không phù hợp" },
    });
  }
  const now = Date.now();
  await db().message.createMany({
    data: [
      { conversationId, role: "user", kind: "chat", content: text, meta: { moderation: category }, createdAt: new Date(now) },
      { id: answerId, conversationId, role: "assistant", kind: "chat", content: reply, meta: { moderated: category }, createdAt: new Date(now + 1) },
    ],
  });
  await db().conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });

  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      writer.write({ type: "start", messageId: answerId });
      writer.write({ type: "text-start", id: "t" });
      writer.write({ type: "text-delta", id: "t", delta: reply });
      writer.write({ type: "text-end", id: "t" });
      writer.write({ type: "finish" });
    },
  });
  return createUIMessageStreamResponse({ stream });
}

/** Đặt tiêu đề ngắn bằng gemma-latency. Lỗi thì giữ tiêu đề tạm (đầu câu hỏi). */
async function nameConversation(userId: string, id: string, question: string, answer: string) {
  try {
    const r = await tracked({ userId, model: modelId("fast"), purpose: "chat-title" }, () =>
      generateText({
        model: model("fast"),
        instructions: P.chatTitlePrompt(),
        prompt: `${P.wrap("cau_hoi", question.slice(0, 1000))}\n\n${P.wrap("tra_loi", answer.slice(0, 1000))}`,
        maxOutputTokens: 40,
        timeout: 10_000, // chạy ngầm sau câu trả lời: proxy treo thì bỏ, giữ tiêu đề tạm
      }),
    );
    const title = cleanTitle(r.text);
    if (title) await db().conversation.update({ where: { id }, data: { title } });
  } catch (e) {
    console.error("[chat] title failed", (e as Error).message);
  }
}

/**
 * Lịch sử hỏi đáp, mới nhất trước. Có từ khoá thì tìm trong tiêu đề và nội dung tin nhắn,
 * không phân biệt dấu và hoa thường ("phan so" khớp "Phân số"), kèm đoạn trích quanh chỗ khớp.
 */
export async function listConversations(
  userId: string,
  opts: { q?: string | null; take?: number } = {},
): Promise<ConversationListItem[]> {
  const take = opts.take ?? 50;
  const q = normalizeQuery(opts.q);

  if (!q) {
    const rows = await db().conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take,
      select: { id: true, title: true, updatedAt: true },
    });
    return rows.map((r) => ({ id: r.id, title: r.title ?? "Hỏi đáp", updatedAt: r.updatedAt, snippet: null }));
  }

  const pattern = likePattern(q);
  const rows = await db().$queryRaw<{ id: string; title: string | null; updatedAt: Date; content: string | null }[]>`
    SELECT c."id", c."title", c."updatedAt", m."content"
    FROM "Conversation" c
    LEFT JOIN LATERAL (
      SELECT "content" FROM "Message"
      WHERE "conversationId" = c."id" AND unaccent(lower("content")) LIKE unaccent(lower(${pattern}))
      ORDER BY "createdAt" ASC
      LIMIT 1
    ) m ON TRUE
    WHERE c."userId" = ${userId}
      AND (m."content" IS NOT NULL OR unaccent(lower(coalesce(c."title", ''))) LIKE unaccent(lower(${pattern})))
    ORDER BY c."updatedAt" DESC
    LIMIT ${take}
  `;
  return rows.map((r) => ({
    id: r.id,
    title: r.title ?? "Hỏi đáp",
    updatedAt: r.updatedAt,
    snippet: r.content ? snippetAround(r.content, q) : null,
  }));
}
