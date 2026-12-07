import { z } from "zod";
import { handle, jsonError, readJson } from "@/lib/http";
import { limitAiCalls } from "@/lib/rate-limit";
import { requireApiUser } from "@/lib/session";
import { STEP_MAX_CHARS, streamFollowUp } from "@/lib/solve/service";

export const maxDuration = 60;

const bodySchema = z.object({ question: z.string().min(1).max(STEP_MAX_CHARS) });

/** Hỏi thêm sau khi xong bài, stream dạng text (FR-SOLVE-10). Trừ 1 tin nhắn hỏi đáp. */
export async function POST(req: Request, ctx: RouteContext<"/api/solve/[id]/ask">) {
  const { id } = await ctx.params;
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return jsonError(400, "bad_request", "Câu hỏi không hợp lệ.");
  return handle(async () => {
    const user = await requireApiUser();
    await limitAiCalls(user.id);
    return streamFollowUp(user.id, id, body.data.question);
  });
}
