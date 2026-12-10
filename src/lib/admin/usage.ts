import "server-only";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { daysInRange, rangeBounds, type UsageParams } from "./usage-params";

/** Số liệu của một nhóm (một ngày, một model, một mục đích, một người dùng). */
export interface UsageStats {
  calls: number;
  errors: number;
  tokensIn: number;
  tokensOut: number;
  /** Độ trễ trung vị và p95 của lời gọi thành công, ms */
  p50: number | null;
  p95: number | null;
}

export interface UsageReport {
  total: UsageStats;
  byDay: (UsageStats & { key: string })[];
  byModel: (UsageStats & { key: string })[];
  byPurpose: (UsageStats & { key: string })[];
  topUsers: (UsageStats & { key: string; email: string | null; name: string | null })[];
  /** Giá trị có trong khoảng ngày đã chọn, để làm ô chọn bộ lọc */
  models: string[];
  purposes: string[];
  /** Đã lọc theo email nhưng không có người dùng đó */
  userNotFound: boolean;
}

interface Row {
  key: string | null;
  calls: bigint;
  errors: bigint;
  tokens_in: bigint | null;
  tokens_out: bigint | null;
  p50: number | null;
  p95: number | null;
}

const METRICS = Prisma.sql`
  count(*) AS calls,
  count(*) FILTER (WHERE "status" = 'error') AS errors,
  sum("tokensIn") AS tokens_in,
  sum("tokensOut") AS tokens_out,
  percentile_cont(0.5) WITHIN GROUP (ORDER BY "latencyMs") FILTER (WHERE "status" = 'ok') AS p50,
  percentile_cont(0.95) WITHIN GROUP (ORDER BY "latencyMs") FILTER (WHERE "status" = 'ok') AS p95`;

function stats(r: Row | undefined): UsageStats {
  return {
    calls: Number(r?.calls ?? 0),
    errors: Number(r?.errors ?? 0),
    tokensIn: Number(r?.tokens_in ?? 0),
    tokensOut: Number(r?.tokens_out ?? 0),
    p50: r?.p50 == null ? null : Math.round(Number(r.p50)),
    p95: r?.p95 == null ? null : Math.round(Number(r.p95)),
  };
}

/** Log sử dụng AI (C4, FR-ADMIN-03): theo ngày, model, mục đích và người dùng nhiều nhất. */
export async function usageReport(p: UsageParams): Promise<UsageReport> {
  const { start, end } = rangeBounds(p);
  const range = Prisma.sql`"createdAt" >= ${start} AND "createdAt" < ${end}`;

  let userId: string | null = null;
  if (p.user) {
    const u = await db().user.findFirst({ where: { email: { equals: p.user, mode: "insensitive" } }, select: { id: true } });
    if (!u) {
      const empty = emptyReport(p);
      const [models, purposes] = await options(range);
      return { ...empty, models, purposes, userNotFound: true };
    }
    userId = u.id;
  }

  const conds = [range];
  if (p.model) conds.push(Prisma.sql`"model" = ${p.model}`);
  if (p.purpose) conds.push(Prisma.sql`"purpose" = ${p.purpose}`);
  if (userId) conds.push(Prisma.sql`"userId" = ${userId}`);
  const where = Prisma.join(conds, " AND ");

  const group = (key: Prisma.Sql, order = Prisma.sql`calls DESC`, limit = 100) =>
    db().$queryRaw<Row[]>`SELECT ${key} AS key, ${METRICS} FROM "UsageLog" WHERE ${where} GROUP BY 1 ORDER BY ${order} LIMIT ${limit}`;

  const [total, byDay, byModel, byPurpose, byUser, [models, purposes]] = await Promise.all([
    db().$queryRaw<Row[]>`SELECT NULL AS key, ${METRICS} FROM "UsageLog" WHERE ${where}`,
    group(Prisma.sql`to_char("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD')`, Prisma.sql`1`, 200),
    group(Prisma.sql`"model"`),
    group(Prisma.sql`"purpose"`),
    group(Prisma.sql`"userId"`, Prisma.sql`calls DESC`, 20),
    options(range),
  ]);

  const dayMap = new Map(byDay.map((r) => [r.key, r]));
  const ids = byUser.map((r) => r.key).filter((k): k is string => !!k);
  const users = ids.length
    ? await db().user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true, name: true } })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  return {
    total: stats(total[0]),
    byDay: daysInRange(p).map((d) => ({ key: d, ...stats(dayMap.get(d)) })),
    byModel: byModel.map((r) => ({ key: r.key ?? "", ...stats(r) })),
    byPurpose: byPurpose.map((r) => ({ key: r.key ?? "", ...stats(r) })),
    topUsers: byUser.map((r) => ({
      key: r.key ?? "",
      email: r.key ? (userMap.get(r.key)?.email ?? null) : null,
      name: r.key ? (userMap.get(r.key)?.name ?? null) : null,
      ...stats(r),
    })),
    models,
    purposes,
    userNotFound: false,
  };
}

async function options(range: Prisma.Sql): Promise<[string[], string[]]> {
  const [m, pu] = await Promise.all([
    db().$queryRaw<{ v: string }[]>`SELECT DISTINCT "model" AS v FROM "UsageLog" WHERE ${range} ORDER BY 1`,
    db().$queryRaw<{ v: string }[]>`SELECT DISTINCT "purpose" AS v FROM "UsageLog" WHERE ${range} ORDER BY 1`,
  ]);
  return [m.map((r) => r.v), pu.map((r) => r.v)];
}

function emptyReport(p: UsageParams): UsageReport {
  return {
    total: stats(undefined),
    byDay: daysInRange(p).map((d) => ({ key: d, ...stats(undefined) })),
    byModel: [],
    byPurpose: [],
    topUsers: [],
    models: [],
    purposes: [],
    userNotFound: false,
  };
}
