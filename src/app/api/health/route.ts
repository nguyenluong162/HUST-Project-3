import { connection } from "next/server";
import { env } from "@/lib/env";
import { db } from "@/lib/db";

async function check(fn: () => Promise<unknown>) {
  const started = Date.now();
  try {
    await fn();
    return { ok: true, latencyMs: Date.now() - started };
  } catch (e) {
    return { ok: false, latencyMs: Date.now() - started, error: (e as Error).message };
  }
}

/** Kiểm tra kết nối LLM proxy và CSDL. Không trả về bí mật. */
export async function GET() {
  await connection(); // luôn chạy lúc request, không prerender

  const [llm, database] = await Promise.all([
    check(async () => {
      const e = env();
      const res = await fetch(`${e.OPENAI_BASE_URL.replace(/\/$/, "")}/models`, {
        headers: { Authorization: `Bearer ${e.OPENAI_API_KEY}` },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    }),
    check(() => db().$queryRaw`SELECT 1`),
  ]);

  const ok = llm.ok && database.ok;
  return Response.json({ ok, llm, database }, { status: ok ? 200 : 503 });
}
