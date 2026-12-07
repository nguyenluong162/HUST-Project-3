import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { model, modelId } from "@/lib/ai/provider";
import { chatPrompt } from "@/lib/ai/prompts";
import { logUsage } from "@/lib/ai/usage";
import { consumeQuota, refundQuota } from "@/lib/billing/quota";
import { handle, jsonError, readJson } from "@/lib/http";
import { limitAiCalls } from "@/lib/rate-limit";
import { requireApiUser } from "@/lib/session";

export const maxDuration = 60;

const bodySchema = z.object({
  messages: z.array(z.custom<UIMessage>()).min(1).max(100),
  grade: z.number().int().min(1).max(12).optional(),
});

/** Hỏi đáp kiến thức Toán, streaming (FR-CHAT-01). Trừ 1 tin nhắn hỏi đáp mỗi lần gửi. */
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "bad_request", "Yêu cầu không hợp lệ.");

  return handle(async () => {
    const user = await requireApiUser();
    await limitAiCalls(user.id);
    await consumeQuota(user.id, "messages");
    const started = Date.now();

    const result = streamText({
      model: model("response"),
      instructions: chatPrompt({
        grade: parsed.data.grade ?? user.profile.grade,
        addressForm: user.profile.addressForm,
      }),
      messages: await convertToModelMessages(parsed.data.messages),
      maxOutputTokens: 2000,
      onError: ({ error }) => {
        console.error("[chat] stream error", error);
        void refundQuota(user.id, "messages");
        logUsage({ userId: user.id, model: modelId("response"), purpose: "chat", latencyMs: Date.now() - started, status: "error" });
      },
      onEnd: ({ usage }) => {
        logUsage({ userId: user.id, model: modelId("response"), purpose: "chat", usage, latencyMs: Date.now() - started, status: "ok" });
      },
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({ stream: result.stream }),
    });
  });
}
