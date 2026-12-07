import "server-only";
import { AppError } from "@/lib/errors";
import { RateLimitError } from "@/lib/rate-limit";

export function jsonError(status: number, code: string, message: string, headers?: HeadersInit) {
  return Response.json({ error: { code, message } }, { status, headers });
}

/** Lỗi nghiệp vụ thành response; vượt giới hạn tần suất thì kèm header Retry-After. */
export function appErrorResponse(e: AppError) {
  const headers = e instanceof RateLimitError ? { "Retry-After": String(e.retryAfterS) } : undefined;
  return jsonError(e.status, e.code, e.message, headers);
}

/** Chuyển lỗi nghiệp vụ thành JSON `{ error: { code, message } }` (SRS mục 8.2). */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AppError) return appErrorResponse(e);
    console.error("[api]", e);
    return jsonError(502, "ai_unavailable", "Gia sư đang bận, bạn thử lại sau ít phút nhé.");
  }
}

export async function readJson(req: Request): Promise<unknown> {
  return req.json().catch(() => null);
}
