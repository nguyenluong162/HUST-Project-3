import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { model } from "@/lib/ai/provider";
import { chatPrompt } from "@/lib/ai/prompts";

export const maxDuration = 60;

const bodySchema = z.object({
  messages: z.array(z.custom<UIMessage>()).min(1).max(100),
  grade: z.number().int().min(1).max(12).optional(),
  addressForm: z.enum(["minh-ban", "thay-em"]).optional(),
});

/** Hỏi đáp kiến thức Toán, streaming (FR-CHAT-01). Chưa có đăng nhập/hạn mức – sẽ thêm ở FR-AUTH. */
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: { code: "bad_request", message: "Yêu cầu không hợp lệ." } },
      { status: 400 },
    );
  }
  const { messages, grade, addressForm } = parsed.data;

  const result = streamText({
    model: model("response"),
    instructions: chatPrompt({ grade, addressForm }),
    messages: await convertToModelMessages(messages),
    maxOutputTokens: 2000,
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
