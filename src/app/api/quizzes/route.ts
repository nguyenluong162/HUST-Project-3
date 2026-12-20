import { z } from "zod";
import { AppError } from "@/lib/errors";
import { handle, jsonError, readJson } from "@/lib/http";
import { COUNT_OPTIONS, createQuiz } from "@/lib/quiz/service";
import { limitAiCalls } from "@/lib/rate-limit";
import { requireApiUser } from "@/lib/session";

export const maxDuration = 300;

// Không nhận lớp từ trình duyệt: đề luôn theo lớp trong hồ sơ, học sinh đổi lớp ở trang Tài khoản
const bodySchema = z.object({
  topic: z.string().trim().min(2).max(200),
  topicId: z.string().min(1).max(64).nullable().optional(),
  difficulty: z.enum(["de", "trung-binh", "kho"]),
  count: z.number().int().refine((n) => (COUNT_OPTIONS as readonly number[]).includes(n)),
  timeLimitS: z.number().int().min(60).max(3 * 3600).nullable(),
});

/**
 * Tạo đề trắc nghiệm (FR-QUIZ-01/02). Trả về NDJSON để hiện tiến trình:
 * {"type":"progress","message","done","total"} … rồi {"type":"done","quizId","count"} hoặc {"type":"error","message"}.
 * Học sinh đóng trang giữa chừng thì đề vẫn được soạn xong và lưu.
 */
export async function POST(req: Request) {
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return jsonError(400, "bad_request", "Thông tin tạo đề không hợp lệ.");

  return handle(async () => {
    const user = await requireApiUser();
    await limitAiCalls(user.id);
    const encoder = new TextEncoder();
    let open = true;
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (o: object) => {
          if (open) controller.enqueue(encoder.encode(`${JSON.stringify(o)}\n`));
        };
        try {
          const r = await createQuiz(user.id, { ...body.data, grade: user.profile.grade }, (p) => send({ type: "progress", ...p }));
          send({ type: "done", ...r });
        } catch (e) {
          if (!(e instanceof AppError)) console.error("[quiz]", e);
          send({
            type: "error",
            message: e instanceof AppError ? e.message : "Gia sư đang bận, bạn thử lại sau ít phút nhé.",
          });
        } finally {
          if (open) controller.close();
          open = false;
        }
      },
      cancel() {
        open = false; // trình duyệt ngắt: vẫn soạn tiếp và lưu, chỉ ngừng gửi tiến trình
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
    });
  });
}
