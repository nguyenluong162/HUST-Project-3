import "server-only";
import Redis from "ioredis";
import { env } from "@/lib/env";

const globalForRedis = globalThis as unknown as { redis?: Redis };

let lastErrorLog = 0;

function createClient() {
  const client = new Redis(env().REDIS_URL, {
    // Redis chỉ phục vụ giới hạn tần suất: lỗi thì trả lỗi nhanh để không làm chậm lời gọi AI.
    commandTimeout: 300,
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => Math.min(times * 200, 5000),
  });
  // Khi Redis tắt, ioredis báo lỗi mỗi lần thử kết nối lại: chỉ ghi log tối đa 1 lần/phút.
  client.on("error", (e) => {
    if (Date.now() - lastErrorLog < 60_000) return;
    lastErrorLog = Date.now();
    console.error("[redis]", e.message);
  });
  return client;
}

/** Một Redis client dùng chung; giữ qua hot reload ở môi trường dev. */
export function redis() {
  globalForRedis.redis ??= createClient();
  return globalForRedis.redis;
}
