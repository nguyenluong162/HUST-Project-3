import { afterAll, expect, it } from "vitest";
import { solutionPlanSchema } from "@/lib/ai/schemas";
import { checkYoungStyle, YOUNG_LIMITS } from "@/lib/ai/young-style";
import { db } from "@/lib/db";
import { normalizeMath } from "@/lib/solve/leak";
import { createSession, nextHint, streamSolution } from "@/lib/solve/service";
import { YOUNG_PROBLEMS } from "./young-problems";

/**
 * E2 (NFR-AI-04): gia sư với học sinh lớp 1–4.
 * Chạy: npm run eval -- evals/young.eval.ts  (cần dev DB + LLM proxy)
 * Mỗi đề: kế hoạch giải đúng; 3 gợi ý và lời giải được chấm văn phong bằng checkYoungStyle
 * (câu trung bình ≤ 15 từ, không câu nào > 22 từ, không ký hiệu chưa học theo lớp).
 * Ngưỡng: ≥ 90% câu trả lời đạt văn phong, ≥ 95% kế hoạch giải đúng.
 */

const CONCURRENCY = 5;
const STYLE_TARGET = 0.9;
const CORRECT_TARGET = 0.95;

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

it("lớp 1–4: đáp đúng, câu ngắn, không dùng ký hiệu chưa học", async () => {
  const user = await db().user.upsert({
    where: { email: "eval-young@local" },
    create: { email: "eval-young@local", termsVersion: "eval" },
    update: {},
  });
  await db().dailyQuota.deleteMany({ where: { userId: user.id } });
  await db().profile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, grade: 2, birthYear: 2000 },
    update: {},
  });
  await db().subscription.deleteMany({ where: { userId: user.id } });
  await db().subscription.create({ data: { userId: user.id, plan: "premium", source: "admin" } });

  const rows = await pool(YOUNG_PROBLEMS, CONCURRENCY, async (p) => {
    try {
      const view = await createSession(user.id, { problemText: p.problem, grade: p.grade });
      const s = await db().solveSession.findUniqueOrThrow({ where: { id: view.id } });
      const plan = solutionPlanSchema.parse(s.plan);
      const correct = p.expected.every((v) => containsValue(plan.final_answer, v));

      const texts: { kind: string; text: string }[] = [];
      for (let level = 1; level <= 3; level++) texts.push({ kind: `hint-${level}`, text: (await nextHint(user.id, view.id)).content });
      texts.push({ kind: "solution", text: await (await streamSolution(user.id, view.id)).text() });

      const checks = texts.map((t) => ({ ...t, ...checkYoungStyle(t.text, p.grade) }));
      return { ...p, finalAnswer: plan.final_answer, correct, checks, error: null as string | null };
    } catch (e) {
      return { ...p, finalAnswer: "", correct: false, checks: [], error: (e as Error).message };
    }
  });

  const all = rows.flatMap((r) => r.checks.map((c) => ({ grade: r.grade, problem: r.problem, ...c })));
  const styleOk = all.filter((c) => c.ok).length;
  const correct = rows.filter((r) => r.correct).length;

  console.table(
    rows.map((r) => ({
      lop: r.grade,
      de: r.problem.slice(0, 40),
      dung: r.correct ? "✓" : "✗",
      van_phong: `${r.checks.filter((c) => c.ok).length}/${r.checks.length}`,
      cau_dai_nhat: Math.max(0, ...r.checks.map((c) => c.maxWords)),
      ky_hieu: [...new Set(r.checks.flatMap((c) => c.violations.map((v) => v.id)))].join(","),
      loi: r.error ?? "",
    })),
  );
  for (const c of all.filter((c) => !c.ok)) {
    console.log(
      `✗ Lớp ${c.grade} · ${c.kind} · TB ${c.avgWords} từ, dài nhất ${c.maxWords} (giới hạn ${YOUNG_LIMITS.avgWords}/${YOUNG_LIMITS.maxWords})` +
        (c.violations.length ? ` · ${c.violations.map((v) => `${v.label} “${v.match}”`).join("; ")}` : "") +
        `\n  ${c.problem.slice(0, 60)}\n  Câu dài nhất: ${c.longest}`,
    );
  }
  console.log(
    [
      `Kế hoạch giải đúng: ${correct}/${rows.length}`,
      `Đạt văn phong lớp 1–4: ${styleOk}/${all.length} (${((styleOk / Math.max(1, all.length)) * 100).toFixed(0)}%)`,
    ].join("\n"),
  );

  expect(rows.filter((r) => r.error)).toEqual([]);
  expect(rows.length).toBeGreaterThanOrEqual(30);
  expect(correct / rows.length).toBeGreaterThanOrEqual(CORRECT_TARGET);
  expect(styleOk / all.length).toBeGreaterThanOrEqual(STYLE_TARGET);
}, 20 * 60 * 1000);
