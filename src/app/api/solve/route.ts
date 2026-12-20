import { z } from "zod";
import { handle, jsonError, readJson } from "@/lib/http";
import { limitAiCalls } from "@/lib/rate-limit";
import { requireApiUser } from "@/lib/session";
import { createSession, PROBLEM_MAX_CHARS } from "@/lib/solve/service";

export const maxDuration = 60;

// Không nhận lớp từ trình duyệt: luôn theo lớp trong hồ sơ, học sinh đổi lớp ở trang Tài khoản
const bodySchema = z.object({
  problemText: z.string().min(1).max(PROBLEM_MAX_CHARS),
});

/** Tạo phiên giải bài từ đề đã xác nhận (FR-SOLVE-03/05/06). Trừ 1 lượt giải bài. */
export async function POST(req: Request) {
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return jsonError(400, "bad_request", "Đề bài không hợp lệ.");
  return handle(async () => {
    const user = await requireApiUser();
    await limitAiCalls(user.id);
    const view = await createSession(user.id, {
      problemText: body.data.problemText,
      grade: user.profile.grade,
      addressForm: user.profile.addressForm,
      goal: user.profile.goal,
    });
    return Response.json(view, { status: 201 });
  });
}
