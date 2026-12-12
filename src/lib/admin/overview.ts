import "server-only";
import { db } from "@/lib/db";

export interface AdminOverview {
  users: { total: number; new7d: number; premium: number; admins: number; locked: number };
  ai: { calls24h: number; errors24h: number; p50LatencyMs: number | null };
  feedback: { negativePending: number; positive7d: number };
  reportedQuestions: number;
  moderation7d: number;
  serverErrors24h: number;
  curriculum: { active: number; hidden: number };
}

const DAY = 24 * 3600 * 1000;

/** Số liệu nhanh cho trang /quan-tri: mỗi ô dẫn tới mục quản trị chi tiết (C2–C4). */
export async function adminOverview(now = new Date()): Promise<AdminOverview> {
  const d1 = new Date(now.getTime() - DAY);
  const d7 = new Date(now.getTime() - 7 * DAY);
  const [total, new7d, premium, admins, locked, calls24h, errors24h, latency, negativePending, positive7d, reported, moderated, serverErrors24h, topicsActive, topicsHidden] =
    await Promise.all([
      db().user.count(),
      db().user.count({ where: { createdAt: { gte: d7 } } }),
      // Đếm người, không đếm gói: một người có thể có nhiều gói Premium chồng nhau
      db().user.count({
        where: {
          subscriptions: {
            some: { plan: "premium", startsAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
          },
        },
      }),
      db().user.count({ where: { role: "admin" } }),
      db().user.count({ where: { lockedAt: { not: null } } }),
      db().usageLog.count({ where: { createdAt: { gte: d1 } } }),
      db().usageLog.count({ where: { createdAt: { gte: d1 }, status: "error" } }),
      db().$queryRaw<{ p50: number | null }[]>`
        SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY "latencyMs") AS p50
        FROM "UsageLog" WHERE "createdAt" >= ${d1} AND "status" = 'ok'`,
      db().feedback.count({ where: { rating: -1, reviewedAt: null } }), // chờ admin xem (C3)
      db().feedback.count({ where: { rating: 1, updatedAt: { gte: d7 } } }),
      db().question.count({ where: { reported: true, reviewStatus: null } }), // chờ admin xem (C3)
      // Câu hỏi bị kiểm duyệt chặn (A2) được lưu với meta.moderation = nhóm
      db().$queryRaw<{ n: bigint }[]>`
        SELECT count(*) AS n FROM "Message"
        WHERE "role" = 'user' AND "createdAt" >= ${d7} AND "meta" ? 'moderation'`,
      db().serverError.count({ where: { createdAt: { gte: d1 } } }), // F4
      db().curriculumTopic.count({ where: { hiddenAt: null } }), // C5
      db().curriculumTopic.count({ where: { hiddenAt: { not: null } } }),
    ]);
  const p50 = latency[0]?.p50;
  return {
    users: { total, new7d, premium, admins, locked },
    ai: { calls24h, errors24h, p50LatencyMs: p50 == null ? null : Math.round(Number(p50)) },
    feedback: { negativePending, positive7d },
    reportedQuestions: reported,
    moderation7d: Number(moderated[0]?.n ?? 0),
    serverErrors24h,
    curriculum: { active: topicsActive, hidden: topicsHidden },
  };
}
