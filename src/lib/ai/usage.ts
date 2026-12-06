import "server-only";
import { db } from "@/lib/db";

export interface UsageEntry {
  userId?: string | null;
  model: string;
  purpose: string;
  usage?: { inputTokens?: number; outputTokens?: number } | null;
  latencyMs: number;
  status: "ok" | "error";
}

/** Ghi log sử dụng AI (FR-ADMIN-03). Không chặn luồng chính nếu ghi lỗi. */
export function logUsage(e: UsageEntry) {
  db()
    .usageLog.create({
      data: {
        userId: e.userId ?? null,
        model: e.model,
        purpose: e.purpose,
        tokensIn: e.usage?.inputTokens ?? null,
        tokensOut: e.usage?.outputTokens ?? null,
        latencyMs: e.latencyMs,
        status: e.status,
      },
    })
    .catch((err) => console.error("[usage-log]", err));
}

/** Bọc một lời gọi AI để tự đo thời gian và ghi log. */
export async function tracked<T extends { usage?: UsageEntry["usage"] }>(
  meta: Omit<UsageEntry, "latencyMs" | "status" | "usage">,
  fn: () => Promise<T>,
): Promise<T> {
  const started = Date.now();
  try {
    const result = await fn();
    logUsage({ ...meta, usage: result.usage, latencyMs: Date.now() - started, status: "ok" });
    return result;
  } catch (err) {
    logUsage({ ...meta, latencyMs: Date.now() - started, status: "error" });
    throw err;
  }
}
