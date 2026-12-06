import { z } from "zod";
import { ensureUserId } from "@/lib/guest";
import { handle, jsonError, readJson } from "@/lib/http";
import { createSession, PROBLEM_MAX_CHARS } from "@/lib/solve/service";

export const maxDuration = 60;

const bodySchema = z.object({
  problemText: z.string().min(1).max(PROBLEM_MAX_CHARS),
  grade: z.number().int().min(1).max(12).optional(),
});

/** Tạo phiên giải bài từ đề đã xác nhận (FR-SOLVE-03/05/06). */
export async function POST(req: Request) {
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return jsonError(400, "bad_request", "Đề bài không hợp lệ.");
  return handle(async () => {
    const userId = await ensureUserId();
    return Response.json(await createSession(userId, body.data), { status: 201 });
  });
}
