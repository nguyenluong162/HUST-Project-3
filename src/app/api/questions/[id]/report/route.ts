import { z } from "zod";
import { handle, jsonError, readJson } from "@/lib/http";
import { reportQuestion } from "@/lib/quiz/service";
import { requireApiUser } from "@/lib/session";

const bodySchema = z.object({ reason: z.string().max(500).nullable().optional() });

/** Báo câu hỏi sai (FR-QUIZ-04). */
export async function POST(req: Request, ctx: RouteContext<"/api/questions/[id]/report">) {
  const { id } = await ctx.params;
  const body = bodySchema.safeParse((await readJson(req)) ?? {});
  if (!body.success) return jsonError(400, "bad_request", "Nội dung không hợp lệ.");
  return handle(async () => {
    const user = await requireApiUser();
    await reportQuestion(user.id, id, body.data.reason ?? null);
    return Response.json({ ok: true });
  });
}
