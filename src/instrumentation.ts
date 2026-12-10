import type { Instrumentation } from "next";

/**
 * Giám sát (F4). Chỉ chạy trên Node.js runtime (CSDL dùng driver pg).
 * - register: mỗi 5 phút kiểm tra tỉ lệ lỗi AI và cảnh báo qua ALERT_WEBHOOK_URL.
 * - onRequestError: ghi mọi lỗi máy chủ vào bảng ServerError (xem ở /quan-tri/loi) và cảnh báo.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const { checkAiErrorRate } = await import("./lib/monitoring/report");
  setInterval(() => void checkAiErrorRate(), 5 * 60_000).unref();
}

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { recordServerError } = await import("./lib/monitoring/report");
  await recordServerError(err, {
    method: request.method,
    path: request.path,
    routePath: context.routePath,
    routeType: context.routeType,
  });
};
