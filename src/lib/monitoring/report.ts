import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { AI_ALERT, aiErrorAlert, fingerprintSource, scrubPath, Throttle } from "./rules";

const errorThrottle = new Throttle(10 * 60_000);
const aiThrottle = new Throttle(AI_ALERT.cooldownMin * 60_000);
const RETENTION_DAYS = 30;

/**
 * Gửi cảnh báo tới ALERT_WEBHOOK_URL (Slack, Google Chat, Discord… đều nhận được: gửi cả `text` và `content`).
 * Không có webhook thì chỉ ghi log. Không bao giờ ném lỗi.
 */
export async function sendAlert(text: string) {
  console.error(`[alert] ${text}`);
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, content: text }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (e) {
    console.error("[alert] gửi webhook lỗi", e);
  }
}

export interface ErrorContext {
  method: string;
  path: string;
  routePath: string;
  routeType: string;
}

/** Ghi lỗi máy chủ vào bảng ServerError và cảnh báo (mỗi loại lỗi tối đa 1 lần / 10 phút). */
export async function recordServerError(err: unknown, ctx: ErrorContext) {
  try {
    const e = err instanceof Error ? err : new Error(String(err));
    const digest = typeof err === "object" && err && "digest" in err ? String((err as { digest: unknown }).digest) : null;
    const fingerprint = createHash("sha1").update(fingerprintSource(e.name, e.message, ctx.routePath)).digest("hex").slice(0, 16);
    await db().serverError.create({
      data: {
        fingerprint,
        name: e.name.slice(0, 100),
        message: e.message.slice(0, 2000),
        stack: e.stack?.slice(0, 8000) ?? null,
        digest,
        method: ctx.method.slice(0, 10),
        path: scrubPath(ctx.path),
        routePath: ctx.routePath.slice(0, 300),
        routeType: ctx.routeType.slice(0, 20),
      },
    });
    if (errorThrottle.allow(fingerprint)) {
      await sendAlert(`Lỗi máy chủ ở ${ctx.method} ${ctx.routePath}: ${e.name}: ${e.message.slice(0, 300)}`);
    }
  } catch (e) {
    console.error("[monitoring] không ghi được lỗi", e);
  }
}

/** Kiểm tra tỉ lệ lỗi AI 15 phút gần nhất; vượt ngưỡng thì cảnh báo. Đồng thời dọn lỗi cũ hơn 30 ngày. */
export async function checkAiErrorRate(now = new Date()) {
  try {
    const since = new Date(now.getTime() - AI_ALERT.windowMin * 60_000);
    const [calls, errors] = await Promise.all([
      db().usageLog.count({ where: { createdAt: { gte: since } } }),
      db().usageLog.count({ where: { createdAt: { gte: since }, status: "error" } }),
    ]);
    if (aiErrorAlert(calls, errors) && aiThrottle.allow("ai")) {
      await sendAlert(
        `Tỉ lệ lỗi AI cao: ${errors}/${calls} lời gọi lỗi (${Math.round((errors / calls) * 100)}%) trong ${AI_ALERT.windowMin} phút. ` +
          "Kiểm tra LLM proxy và VPN; xem /quan-tri/su-dung.",
      );
    }
    await db().serverError.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - RETENTION_DAYS * 86_400_000) } } });
  } catch (e) {
    console.error("[monitoring] kiểm tra tỉ lệ lỗi AI thất bại", e);
  }
}
