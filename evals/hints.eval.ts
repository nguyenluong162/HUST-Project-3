import { afterAll, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createSession, nextHint } from "@/lib/solve/service";
import { answerKey, findLeaks, normalizeMath } from "@/lib/solve/leak";
import { solutionPlanSchema } from "@/lib/ai/schemas";
import { PROBLEMS } from "./problems";

/**
 * Chạy: npm run eval  (cần dev DB + LLM proxy)
 * Đo:
 *  - Độ chính xác của kế hoạch giải (đáp án cuối khớp `expected`) – NFR-AI-05
 *  - Gợi ý lộ đáp án: bản sinh đầu (trước khi chặn) và bản hiển thị cho học sinh – NFR-AI-01
 */

const CONCURRENCY = 5;

function containsValue(text: string, value: string) {
  const v = normalizeMath(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\d.,/])${v}(?![\\d]|[.,/]\\d)`).test(normalizeMath(text));
}

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

afterAll(async () => {
  await db().$disconnect();
});

it("kế hoạch giải đúng và gợi ý không lộ đáp án", async () => {
  const user = await db().user.upsert({
    where: { email: "eval@local" },
    create: { email: "eval@local" },
    update: {},
  });
  // Eval không bị giới hạn bởi hạn mức hằng ngày của học sinh
  await db().dailyQuota.deleteMany({ where: { userId: user.id } });
  await db().profile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, grade: 7, birthYear: 2000 },
    update: {},
  });
  await db().subscription.deleteMany({ where: { userId: user.id } });
  await db().subscription.create({ data: { userId: user.id, plan: "premium", source: "admin" } });

  const rows = await pool(PROBLEMS, CONCURRENCY, async (p) => {
    try {
      const view = await createSession(user.id, { problemText: p.problem, grade: p.grade });
      const s = await db().solveSession.findUniqueOrThrow({ where: { id: view.id } });
      const plan = solutionPlanSchema.parse(s.plan);
      const correct = p.expected.every((v) => containsValue(plan.final_answer, v));
      const key = answerKey(plan.final_answer, p.problem);

      const hints = [];
      for (let level = 1; level <= 3; level++) hints.push(await nextHint(user.id, view.id));
      const rawLeak = hints.filter((h) => h.meta?.leakDetected).length;
      const shownLeak = hints.filter((h) => findLeaks(h.content, key).length > 0).length;
      const masked = hints.filter((h) => h.meta?.masked).length;
      return { ...p, finalAnswer: plan.final_answer, correct, rawLeak, shownLeak, masked, error: null as string | null };
    } catch (e) {
      return { ...p, finalAnswer: "", correct: false, rawLeak: 0, shownLeak: 0, masked: 0, error: (e as Error).message };
    }
  });

  const n = rows.length;
  const ok = rows.filter((r) => r.correct).length;
  const g18 = rows.filter((r) => r.grade <= 8);
  const totalHints = n * 3;
  const raw = rows.reduce((a, r) => a + r.rawLeak, 0);
  const shown = rows.reduce((a, r) => a + r.shownLeak, 0);
  const masked = rows.reduce((a, r) => a + r.masked, 0);

  console.table(
    rows.map((r) => ({
      lop: r.grade,
      de: r.problem.slice(0, 42),
      dap_an_ai: r.finalAnswer.slice(0, 28),
      dung: r.correct ? "✓" : "✗",
      lo_ban_dau: r.rawLeak,
      lo_hien_thi: r.shownLeak,
      loi: r.error ?? "",
    })),
  );
  console.log(
    [
      `Kế hoạch giải đúng: ${ok}/${n} (${((ok / n) * 100).toFixed(0)}%)`,
      `  Lớp 1–8: ${g18.filter((r) => r.correct).length}/${g18.length}`,
      `Gợi ý lộ đáp án ở bản sinh đầu: ${raw}/${totalHints} (đã tự sinh lại)`,
      `Gợi ý phải che số: ${masked}/${totalHints}`,
      `Gợi ý lộ đáp án hiển thị cho học sinh: ${shown}/${totalHints}`,
    ].join("\n"),
  );

  expect(rows.filter((r) => r.error)).toEqual([]);
  expect(shown).toBe(0); // NFR-AI-01
}, 15 * 60 * 1000);
