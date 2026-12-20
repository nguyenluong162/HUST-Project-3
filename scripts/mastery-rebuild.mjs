#!/usr/bin/env node
/**
 * Tính lại mức thành thạo theo bài (FR-PROG-02) từ toàn bộ lịch sử: các lần làm trắc nghiệm và các bài giải
 * đã kết thúc, theo thứ tự thời gian, bằng đúng công thức của app (src/lib/mastery/core.ts).
 * Chạy một lần sau khi migrate, hoặc khi đổi công thức. Ghi đè bảng TopicMastery của người dùng được chọn.
 *
 *   npm run mastery:rebuild                     Tất cả người dùng
 *   npm run mastery:rebuild -- <email>          Một người dùng
 *   npm run mastery:rebuild -- --dry-run [email] Chỉ in kết quả, không ghi
 */
import pg from "pg";
import { progressPercent, quizEvidence, replay, solveEvidence } from "../src/lib/mastery/core.ts";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const email = args.find((a) => !a.startsWith("--"));

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const { rows: users } = email
    ? await client.query('SELECT id, email FROM "User" WHERE lower(email) = lower($1)', [email])
    : await client.query('SELECT id, email FROM "User" ORDER BY "createdAt"');
  if (email && !users.length) throw new Error(`Không có người dùng ${email}`);

  let totalRows = 0;
  for (const user of users) {
    const { rows: attempts } = await client.query(
      `SELECT a.answers, a."createdAt" AS at, q."topicId" AS "quizTopicId", q.difficulty,
              (SELECT json_agg(json_build_object('topicId', x."topicId", 'answerIndex', x."answerIndex", 'removed', x."hiddenAt" IS NOT NULL)
                        ORDER BY x.position)
                 FROM "Question" x WHERE x."quizId" = q.id) AS questions
         FROM "QuizAttempt" a JOIN "Quiz" q ON q.id = a."quizId"
        WHERE a."userId" = $1`,
      [user.id],
    );
    const { rows: sessions } = await client.query(
      `SELECT "topicId", status, "hintsUsed", "updatedAt" AS at
         FROM "SolveSession"
        WHERE "userId" = $1 AND "topicId" IS NOT NULL AND status IN ('solved', 'revealed')`,
      [user.id],
    );

    const events = [
      ...attempts.map((a) => ({
        at: a.at,
        evidence: quizEvidence({ topicId: a.quizTopicId, difficulty: a.difficulty }, a.questions ?? [], a.answers),
      })),
      ...sessions.map((s) => ({ at: s.at, evidence: [solveEvidence(s)].filter(Boolean) })),
    ].sort((x, y) => x.at - y.at);
    const state = replay(events);
    totalRows += state.size;

    if (dryRun) {
      if (state.size) {
        console.log(`${user.email}:`);
        for (const [topicId, m] of state) console.log(
            `  ${topicId}  tiến độ ${progressPercent(m.progress)}% (${m.sessions} lần)  chính xác ${m.score.toFixed(2)} (${m.evidence} câu)`,
          );
      }
      continue;
    }
    await client.query("BEGIN");
    try {
      await client.query('DELETE FROM "TopicMastery" WHERE "userId" = $1', [user.id]);
      for (const [topicId, m] of state) {
        await client.query(
          `INSERT INTO "TopicMastery" ("userId", "topicId", score, evidence, progress, sessions, "daySessions", "lastAt", last, "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now())`,
          [user.id, topicId, m.score, m.evidence, m.progress, m.sessions, m.daySessions, m.lastAt, JSON.stringify(m.last)],
        );
      }
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    }
  }
  console.log(`${dryRun ? "[thử] " : ""}${users.length} người dùng, ${totalRows} dòng mức thành thạo.`);
} finally {
  await client.end();
}
