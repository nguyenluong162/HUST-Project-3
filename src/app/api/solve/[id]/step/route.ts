import { z } from "zod";
import { currentUserId } from "@/lib/guest";
import { handle, jsonError, readJson } from "@/lib/http";
import { reviewStep, STEP_MAX_CHARS } from "@/lib/solve/service";

export const maxDuration = 60;

const bodySchema = z.object({ text: z.string().min(1).max(STEP_MAX_CHARS) });

/** Gửi bước giải hoặc câu hỏi để nhận xét (FR-SOLVE-08). */
export async function POST(req: Request, ctx: RouteContext<"/api/solve/[id]/step">) {
  const { id } = await ctx.params;
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return jsonError(400, "bad_request", "Nội dung không hợp lệ.");
  const userId = await currentUserId();
  if (!userId) return jsonError(404, "not_found", "Không tìm thấy phiên giải bài.");
  return handle(async () => Response.json(await reviewStep(userId, id, body.data.text)));
}
