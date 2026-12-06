import "server-only";
import { AppError } from "@/lib/errors";

export function jsonError(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

/** Chuyển lỗi nghiệp vụ thành JSON `{ error: { code, message } }` (SRS mục 8.2). */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AppError) return jsonError(e.status, e.code, e.message);
    console.error("[api]", e);
    return jsonError(502, "ai_unavailable", "Gia sư đang bận, bạn thử lại sau ít phút nhé.");
  }
}

export async function readJson(req: Request): Promise<unknown> {
  return req.json().catch(() => null);
}
