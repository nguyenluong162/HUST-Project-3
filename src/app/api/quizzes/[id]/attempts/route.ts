import { z } from "zod";
import { handle, jsonError, readJson } from "@/lib/http";
import { submitAttempt } from "@/lib/quiz/service";
import { requireApiUser } from "@/lib/session";

const bodySchema = z.object({
  answers: z.array(z.number().int().min(-1).max(3)).min(1).max(50),
  durationS: z.number().min(0).max(24 * 3600).nullable(),
});

/** Nộp bài và chấm (FR-QUIZ-03). Đáp án chỉ trả về sau khi nộp. */
export async function POST(req: Request, ctx: RouteContext<"/api/quizzes/[id]/attempts">) {
  const { id } = await ctx.params;
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return jsonError(400, "bad_request", "Bài làm không hợp lệ.");
  return handle(async () => {
    const user = await requireApiUser();
    return Response.json(await submitAttempt(user.id, id, body.data.answers, body.data.durationS), { status: 201 });
  });
}
