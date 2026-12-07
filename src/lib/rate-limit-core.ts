import type Redis from "ioredis";

/**
 * Cửa sổ trượt bằng sorted set, chạy nguyên tử trong Redis (nhiều request song song cũng không vượt).
 * Lời gọi bị từ chối không được ghi lại, để bấm liên tục khi đã bị chặn không kéo dài thời gian chờ.
 * Trả về { allowed, count, retryAfterMs }.
 */
const SLIDING_WINDOW = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', key, '-inf', now - window)
local count = redis.call('ZCARD', key)
if count < limit then
  redis.call('ZADD', key, now, ARGV[4])
  redis.call('PEXPIRE', key, window)
  return {1, count + 1, 0}
end
local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
return {0, count, tonumber(oldest[2]) + window - now}
`;

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  retryAfterMs: number;
}

export async function slidingWindow(
  client: Redis,
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): Promise<RateLimitResult> {
  const member = `${now}-${Math.random().toString(36).slice(2)}`;
  const [allowed, count, retryAfterMs] = (await client.eval(
    SLIDING_WINDOW,
    1,
    key,
    now,
    windowMs,
    limit,
    member,
  )) as [number, number, number];
  return { allowed: allowed === 1, count, retryAfterMs: Math.max(0, retryAfterMs) };
}
