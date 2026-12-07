import Redis from "ioredis";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { slidingWindow } from "./rate-limit-core";

// Cần Redis thật (docker compose up -d redis). Không có Redis thì bỏ qua thay vì báo đỏ.
const url = process.env.REDIS_URL ?? "redis://localhost:6379";
const client = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 0, retryStrategy: () => null });
const available = await client
  .connect()
  .then(() => true)
  .catch(() => false);

describe.skipIf(!available)("slidingWindow (Redis)", () => {
  const key = `rl:test:${process.pid}:${Date.now()}`;
  let n = 0;
  const k = () => `${key}:${n++}`;

  beforeAll(async () => {
    await client.ping();
  });
  afterAll(async () => {
    const keys = await client.keys(`${key}:*`);
    if (keys.length) await client.del(...keys);
    client.disconnect();
  });

  it("cho 30 lời gọi trong 1 phút, chặn lời gọi thứ 31", async () => {
    const key = k();
    const t0 = 1_000_000;
    for (let i = 0; i < 30; i++) {
      const r = await slidingWindow(client, key, 30, 60_000, t0 + i * 100);
      expect(r.allowed).toBe(true);
      expect(r.count).toBe(i + 1);
    }
    const r = await slidingWindow(client, key, 30, 60_000, t0 + 3_000);
    expect(r.allowed).toBe(false);
    // Lời gọi cũ nhất (t0) hết hạn lúc t0 + 60s: còn 57s
    expect(r.retryAfterMs).toBe(57_000);
  });

  it("cửa sổ trượt: lời gọi cũ hết hạn thì gọi tiếp được, không reset cả loạt", async () => {
    const key = k();
    const t0 = 2_000_000;
    for (let i = 0; i < 3; i++) await slidingWindow(client, key, 3, 60_000, t0 + i * 10_000);
    expect((await slidingWindow(client, key, 3, 60_000, t0 + 59_999)).allowed).toBe(false);
    // t0 hết hạn → còn 2 lời gọi trong cửa sổ, thêm được đúng 1
    expect((await slidingWindow(client, key, 3, 60_000, t0 + 60_000)).allowed).toBe(true);
    expect((await slidingWindow(client, key, 3, 60_000, t0 + 60_001)).allowed).toBe(false);
  });

  it("lời gọi bị chặn không được tính, không kéo dài thời gian chờ", async () => {
    const key = k();
    const t0 = 3_000_000;
    await slidingWindow(client, key, 1, 60_000, t0);
    for (let i = 1; i <= 5; i++) expect((await slidingWindow(client, key, 1, 60_000, t0 + i * 1000)).allowed).toBe(false);
    expect((await slidingWindow(client, key, 1, 60_000, t0 + 60_000)).allowed).toBe(true);
  });

  it("nhiều request song song cùng lúc không vượt hạn mức", async () => {
    const key = k();
    const results = await Promise.all(
      Array.from({ length: 50 }, () => slidingWindow(client, key, 30, 60_000, 4_000_000)),
    );
    expect(results.filter((r) => r.allowed)).toHaveLength(30);
  });

  it("tách riêng theo người dùng", async () => {
    const a = k();
    const b = k();
    await slidingWindow(client, a, 1, 60_000, 5_000_000);
    expect((await slidingWindow(client, a, 1, 60_000, 5_000_001)).allowed).toBe(false);
    expect((await slidingWindow(client, b, 1, 60_000, 5_000_001)).allowed).toBe(true);
  });

  it("đặt hạn cho key để Redis tự dọn", async () => {
    const key = k();
    await slidingWindow(client, key, 30, 60_000);
    const ttl = await client.pttl(key);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60_000);
  });
});
