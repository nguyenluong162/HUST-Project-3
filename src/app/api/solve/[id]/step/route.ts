import { z } from "zod";
import { handle, jsonError, readJson } from "@/lib/http";
import { limitAiCalls } from "@/lib/rate-limit";
import { requireApiUser } from "@/lib/session";
import { reviewStep, STEP_MAX_CHARS } from "@/lib/solve/service";

export const maxDuration = 60;

const bodySchema = z.object({ text: z.string().min(1).max(STEP_MAX_CHARS) });

/** Gửi bước giải hoặc câu hỏi để nhận xét (FR-SOLVE-08). */
export async function POST(req: Request, ctx: RouteContext<"/api/solve/[id]/step">) {
  const { id } = await ctx.params;
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return jsonError(400, "bad_request", "Nội dung không hợp lệ.");
  return handle(async () => {
    const user = await requireApiUser();
    await limitAiCalls(user.id);
    return Response.json(await reviewStep(user.id, id, body.data.text));
  });
}
