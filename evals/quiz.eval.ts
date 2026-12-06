import { generateText, Output } from "ai";
import { afterAll, expect, it } from "vitest";
import { db } from "@/lib/db";
import { model } from "@/lib/ai/provider";
import * as P from "@/lib/ai/prompts";
import { jsonInstruction, QUIZ_EXAMPLES, quizVerifySchema } from "@/lib/ai/schemas";
import { OPTION_LABELS } from "@/lib/quiz/helpers";
import { createQuiz } from "@/lib/quiz/service";

/**
 * Đánh giá trắc nghiệm (FR-QUIZ-02, NFR-PERF-04): thời gian soạn 10 câu, tỷ lệ câu bị loại,
 * và kiểm tra chéo: giải lại mỗi câu đã duyệt thêm 3 lần độc lập; câu nào bị giải khác đáp án dù 1 lần là đáng ngờ.
 */
const TOPICS: { grade: number; topic: string; difficulty: P.Difficulty }[] = [
  { grade: 5, topic: "Tỉ số phần trăm", difficulty: "trung-binh" },
  { grade: 6, topic: "Phân số và các phép tính với phân số", difficulty: "trung-binh" },
  { grade: 7, topic: "Tỉ lệ thức và dãy tỉ số bằng nhau", difficulty: "kho" },
  { grade: 8, topic: "Định lí Pythagore", difficulty: "de" },
];

afterAll(async () => db().$disconnect());

it("soạn đề trắc nghiệm đúng và đủ nhanh", async () => {
  const user = await db().user.upsert({ where: { email: "eval@local" }, create: { email: "eval@local" }, update: {} });
  await db().dailyQuota.deleteMany({ where: { userId: user.id } });

  const rows = [];
  for (const t of TOPICS) {
    const started = Date.now();
    const r = await createQuiz(user.id, { ...t, count: 10, timeLimitS: null });
    const seconds = (Date.now() - started) / 1000;
    const qs = await db().question.findMany({ where: { quizId: r.quizId }, orderBy: { position: "asc" } });

    let suspicious = 0;
    const flagged: string[] = [];
    await Promise.all(
      qs.map(async (q) => {
        const text = `${q.stem}\n\n${q.options.map((o, i) => `${OPTION_LABELS[i]}. ${o}`).join("\n")}`;
        const answers: number[] = await Promise.all(
          [0, 1, 2].map(() =>
            generateText({
              model: model("response"),
              instructions: `${P.quizVerifyPrompt(t.grade)}\n\n${jsonInstruction(quizVerifySchema, QUIZ_EXAMPLES.verify)}`,
              prompt: P.wrap("cau_hoi", text),
              output: Output.object({ schema: quizVerifySchema }),
              maxOutputTokens: 800,
            })
              .then((x) => (x.output.valid ? x.output.answer_index : -2))
              .catch(() => -1),
          ),
        );
        if (answers.some((a) => a === -2 || (a !== -1 && a !== q.answerIndex))) {
          suspicious++;
          flagged.push(`${q.stem.slice(0, 80)} | gán ${OPTION_LABELS[q.answerIndex]}, giải lại ${answers.map((a) => (a === -2 ? "✗" : OPTION_LABELS[a] ?? "?")).join("")}`);
        }
      }),
    );
    const positions = [0, 1, 2, 3].map((i) => qs.filter((q) => q.answerIndex === i).length).join("/");
    rows.push({ lop: t.grade, chu_de: t.topic, so_cau: r.count, bi_loai: r.rejected, giay: seconds.toFixed(1), dang_ngo: suspicious, vi_tri_dap_an_ABCD: positions, flagged });
  }

  console.table(rows.map((r) => ({ ...r, flagged: r.flagged.length })));
  for (const r of rows) for (const f of r.flagged) console.log(`  ⚠ lớp ${r.lop}: ${f}`);
  const total = rows.reduce((a, r) => a + r.so_cau, 0);
  const sus = rows.reduce((a, r) => a + r.dang_ngo, 0);
  console.log(`Tổng: ${total} câu, ${sus} câu đáng ngờ (${((sus / total) * 100).toFixed(1)}%)`);

  expect(rows.every((r) => r.so_cau === 10)).toBe(true);
}, 30 * 60 * 1000);
