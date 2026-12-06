import "server-only";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { PLAN_LIMITS, PLAN_NAME, QUOTA_LABEL, UNLIMITED, vnDate, type PlanId, type QuotaKind } from "./plans";

// Tên cột cố định (không nhận từ người dùng) nên ghép vào SQL an toàn.
const COLUMN: Record<QuotaKind, string> = {
  solves: '"solves"',
  solutions: '"solutions"',
  messages: '"messages"',
  quizzes: '"quizzes"',
  grades: '"grades"',
};

export class QuotaError extends AppError {
  constructor(kind: QuotaKind, plan: PlanId, limit: number) {
    super(
      "quota_exceeded",
      429,
      `Bạn đã dùng hết ${limit} ${QUOTA_LABEL[kind]} hôm nay của gói ${PLAN_NAME[plan]}. ` +
        (plan === "free" ? "Nâng cấp Premium hoặc quay lại vào ngày mai nhé." : "Hãy quay lại vào ngày mai nhé."),
    );
  }
}

/** Gói đang hiệu lực: có Subscription premium chưa hết hạn thì là premium. */
export async function currentPlan(userId: string, now = new Date()): Promise<PlanId> {
  const sub = await db().subscription.findFirst({
    where: {
      userId,
      plan: "premium",
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    },
    select: { id: true },
  });
  return sub ? "premium" : "free";
}

/**
 * Trừ 1 lượt. Nguyên tử: tăng bộ đếm chỉ khi còn dưới hạn mức, nên bấm liên tục cũng không vượt.
 * Ném QuotaError (429) khi hết lượt.
 */
export async function consumeQuota(userId: string, kind: QuotaKind): Promise<void> {
  const plan = await currentPlan(userId);
  const limit = PLAN_LIMITS[plan][kind];
  const col = COLUMN[kind];
  const rows = await db().$queryRawUnsafe<{ n: number }[]>(
    `INSERT INTO "DailyQuota" ("userId", "date", ${col}) VALUES ($1, $2::date, 1)
     ON CONFLICT ("userId", "date") DO UPDATE SET ${col} = "DailyQuota".${col} + 1
     WHERE "DailyQuota".${col} < $3
     RETURNING ${col} AS n`,
    userId,
    vnDate(),
    limit,
  );
  if (rows.length === 0) throw new QuotaError(kind, plan, limit);
}

/** Hoàn lại 1 lượt khi thao tác thất bại sau khi đã trừ (ví dụ model lỗi). */
export async function refundQuota(userId: string, kind: QuotaKind): Promise<void> {
  const col = COLUMN[kind];
  await db()
    .$executeRawUnsafe(
      `UPDATE "DailyQuota" SET ${col} = GREATEST(${col} - 1, 0) WHERE "userId" = $1 AND "date" = $2::date`,
      userId,
      vnDate(),
    )
    .catch((e) => console.error("[quota] refund failed", e));
}

/** Trừ lượt rồi chạy `fn`; `fn` lỗi thì hoàn lượt. */
export async function withQuota<T>(userId: string, kind: QuotaKind, fn: () => Promise<T>): Promise<T> {
  await consumeQuota(userId, kind);
  try {
    return await fn();
  } catch (e) {
    await refundQuota(userId, kind);
    throw e;
  }
}

export interface QuotaSummary {
  plan: PlanId;
  date: string;
  items: { kind: QuotaKind; label: string; used: number; limit: number | null }[];
}

export async function quotaSummary(userId: string): Promise<QuotaSummary> {
  const [plan, row] = await Promise.all([
    currentPlan(userId),
    db().dailyQuota.findUnique({
      where: { userId_date: { userId, date: new Date(`${vnDate()}T00:00:00Z`) } },
    }),
  ]);
  const limits = PLAN_LIMITS[plan];
  return {
    plan,
    date: vnDate(),
    items: (Object.keys(limits) as QuotaKind[]).map((kind) => ({
      kind,
      label: QUOTA_LABEL[kind],
      used: row?.[kind] ?? 0,
      limit: limits[kind] >= UNLIMITED ? null : limits[kind],
    })),
  };
}
