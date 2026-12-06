import { z } from "zod";
import { currentUserId } from "@/lib/guest";
import { handle, jsonError, readJson } from "@/lib/http";
import { STEP_MAX_CHARS, streamFollowUp } from "@/lib/solve/service";

export const maxDuration = 60;

const bodySchema = z.object({ question: z.string().min(1).max(STEP_MAX_CHARS) });

/** Hỏi thêm sau khi xong bài, stream dạng text (FR-SOLVE-10). */
export async function POST(req: Request, ctx: RouteContext<"/api/solve/[id]/ask">) {
  const { id } = await ctx.params;
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return jsonError(400, "bad_request", "Câu hỏi không hợp lệ.");
  const userId = await currentUserId();
  if (!userId) return jsonError(404, "not_found", "Không tìm thấy phiên giải bài.");
  return handle(() => streamFollowUp(userId, id, body.data.question));
}
