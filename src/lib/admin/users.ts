import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { quotaSummary } from "@/lib/billing/quota";
import type { PlanId } from "@/lib/billing/plans";
import { likePattern } from "@/lib/chat/search";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { pageInfo } from "@/lib/solve/list-params";
import { USER_FILTERS, USER_PAGE_SIZE, type UserFilter } from "./user-params";

/** Quản lý người dùng (C2, FR-ADMIN-01): tìm, xem, khoá, gán gói, đổi vai trò. Mọi thao tác ghi AdminAction. */

export type Role = "student" | "parent" | "admin";
export const ROLE_LABEL: Record<Role, string> = { student: "Học sinh", parent: "Phụ huynh", admin: "Quản trị" };

export interface UserListItem {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  lockedAt: Date | null;
  premium: boolean;
  lastSeen: Date | null;
}

const ACTIVE_PREMIUM = Prisma.sql`EXISTS (
  SELECT 1 FROM "Subscription" s
  WHERE s."userId" = u."id" AND s."plan" = 'premium' AND s."startsAt" <= now()
    AND (s."endsAt" IS NULL OR s."endsAt" > now())
)`;

const FILTER_SQL: Record<UserFilter, Prisma.Sql> = {
  "": Prisma.sql`TRUE`,
  premium: ACTIVE_PREMIUM,
  admin: Prisma.sql`u."role" = 'admin'`,
  "da-khoa": Prisma.sql`u."lockedAt" IS NOT NULL`,
};

/** Danh sách người dùng: tìm theo email hoặc tên (không phân biệt dấu, hoa thường), lọc, 25 người/trang. */
export async function listUsers(opts: { q: string; filter: UserFilter; page: number }) {
  const match = opts.q
    ? Prisma.sql`unaccent(lower(u."email" || ' ' || u."name")) LIKE unaccent(lower(${likePattern(opts.q)}))`
    : Prisma.sql`TRUE`;

  const [c] = await db().$queryRaw<{ all: bigint; premium: bigint; admin: bigint; locked: bigint }[]>`
    SELECT count(*) AS "all",
      count(*) FILTER (WHERE ${ACTIVE_PREMIUM}) AS "premium",
      count(*) FILTER (WHERE u."role" = 'admin') AS "admin",
      count(*) FILTER (WHERE u."lockedAt" IS NOT NULL) AS "locked"
    FROM "User" u WHERE ${match}
  `;
  const counts: Record<UserFilter, number> = {
    "": Number(c.all),
    premium: Number(c.premium),
    admin: Number(c.admin),
    "da-khoa": Number(c.locked),
  };
  const { pages, current, skip, take } = pageInfo(counts[opts.filter], opts.page, USER_PAGE_SIZE);

  const items = await db().$queryRaw<UserListItem[]>`
    SELECT u."id", u."name", u."email", u."role"::text AS "role", u."createdAt", u."lockedAt",
      ${ACTIVE_PREMIUM} AS "premium",
      (SELECT max(se."updatedAt") FROM "Session" se WHERE se."userId" = u."id") AS "lastSeen"
    FROM "User" u
    WHERE ${match} AND ${FILTER_SQL[opts.filter]}
    ORDER BY u."createdAt" DESC, u."id"
    LIMIT ${take} OFFSET ${skip}
  `;
  return { items, counts, page: current, pages, filter: opts.filter, q: opts.q, filters: USER_FILTERS };
}

/** Chi tiết một người dùng cho trang quản trị; null nếu không có. */
export async function getUserDetail(id: string) {
  const user = await db().user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      lockedAt: true,
      lockReason: true,
      profile: { select: { grade: true, birthYear: true, parentEmail: true, parentConsentAt: true } },
      accounts: { select: { providerId: true } },
      subscriptions: { orderBy: { startsAt: "desc" }, take: 10 },
      sessions: { orderBy: { updatedAt: "desc" }, take: 1, select: { updatedAt: true } },
      _count: { select: { solveSessions: true, conversations: true, quizzes: true } },
      adminTargeted: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, action: true, detail: true, createdAt: true, admin: { select: { email: true } } },
      },
    },
  });
  if (!user) return null;
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [quota, ai7d] = await Promise.all([
    quotaSummary(id),
    db().usageLog.groupBy({ by: ["status"], where: { userId: id, createdAt: { gte: since } }, _count: true }),
  ]);
  const aiCalls = ai7d.reduce((n, g) => n + g._count, 0);
  const aiErrors = ai7d.find((g) => g.status === "error")?._count ?? 0;
  return { ...user, plan: quota.plan, quota, ai7d: { calls: aiCalls, errors: aiErrors } };
}

export type UserDetail = NonNullable<Awaited<ReturnType<typeof getUserDetail>>>;

async function target(adminId: string, id: string) {
  if (adminId === id) throw new AppError("self_action", 400, "Không thể tự khoá hay đổi vai trò của chính mình.");
  const user = await db().user.findUnique({ where: { id }, select: { id: true, role: true, lockedAt: true } });
  if (!user) throw new AppError("not_found", 404, "Không tìm thấy người dùng.");
  return user;
}

/** Khoá tài khoản: đăng xuất khỏi mọi thiết bị ngay, không đăng nhập lại được (auth.ts chặn tạo phiên). */
export async function lockUser(adminId: string, id: string, reason: string) {
  const r = reason.replace(/\s+/g, " ").trim().slice(0, 200);
  if (!r) throw new AppError("reason_required", 400, "Hãy ghi lý do khoá.");
  const user = await target(adminId, id);
  if (user.lockedAt) return;
  await db().$transaction([
    db().user.update({ where: { id }, data: { lockedAt: new Date(), lockReason: r } }),
    db().session.deleteMany({ where: { userId: id } }),
    db().adminAction.create({ data: { adminId, targetId: id, action: "lock", detail: { reason: r } } }),
  ]);
}

export async function unlockUser(adminId: string, id: string) {
  const user = await target(adminId, id);
  if (!user.lockedAt) return;
  await db().$transaction([
    db().user.update({ where: { id }, data: { lockedAt: null, lockReason: null } }),
    db().adminAction.create({ data: { adminId, targetId: id, action: "unlock" } }),
  ]);
}

/**
 * Gán gói. premium: kết thúc các gói Premium đang chạy rồi tạo gói mới (days = null: không hết hạn).
 * free: kết thúc ngay các gói Premium đang chạy. Admin được tự gán gói cho mình.
 */
export async function setPlan(adminId: string, id: string, plan: PlanId, days: number | null = null) {
  const exists = await db().user.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw new AppError("not_found", 404, "Không tìm thấy người dùng.");
  const now = new Date();
  const endActive = db().subscription.updateMany({
    where: { userId: id, plan: "premium", OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
    data: { endsAt: now },
  });
  const endsAt = plan === "premium" && days ? new Date(now.getTime() + days * 24 * 60 * 60 * 1000) : null;
  await db().$transaction([
    endActive,
    ...(plan === "premium"
      ? [db().subscription.create({ data: { userId: id, plan: "premium", startsAt: now, endsAt, source: "admin" } })]
      : []),
    db().adminAction.create({
      data: { adminId, targetId: id, action: "plan", detail: { plan, days, endsAt: endsAt?.toISOString() ?? null } },
    }),
  ]);
}

export async function setRole(adminId: string, id: string, role: Role) {
  if (!Object.hasOwn(ROLE_LABEL, role)) throw new AppError("bad_role", 400, "Vai trò không hợp lệ.");
  const user = await target(adminId, id);
  if (user.role === role) return;
  await db().$transaction([
    db().user.update({ where: { id }, data: { role } }),
    db().adminAction.create({ data: { adminId, targetId: id, action: "role", detail: { from: user.role, to: role } } }),
  ]);
}
