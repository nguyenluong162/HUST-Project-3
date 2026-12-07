import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { quotaSummary } from "@/lib/billing/quota";
import { listConversations } from "@/lib/chat/service";
import { listRecentSessions } from "@/lib/solve/service";

/** Dữ liệu thanh bên: lượt giải hôm nay, bài giải, đề trắc nghiệm và hỏi đáp gần đây. Gọi nhiều lần trong một request chỉ truy vấn một lần. */
export const sidebarData = cache(async (userId: string) => {
  const [quota, solves, quizzes, chats] = await Promise.all([
    quotaSummary(userId),
    listRecentSessions(userId, 5),
    db().quiz.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { id: true, topicLabel: true, grade: true, _count: { select: { attempts: true } } },
    }),
    listConversations(userId, { take: 4 }),
  ]);
  const s = quota.items.find((i) => i.kind === "solves")!;
  return {
    plan: quota.plan,
    solves: { used: s.used, limit: s.limit, left: s.limit === null ? null : Math.max(s.limit - s.used, 0) },
    recentSolves: solves,
    recentChats: chats.map((c) => ({ id: c.id, title: c.title })),
    recentQuizzes: quizzes.map((q) => ({ id: q.id, topic: q.topicLabel, grade: q.grade, done: q._count.attempts > 0 })),
  };
});
