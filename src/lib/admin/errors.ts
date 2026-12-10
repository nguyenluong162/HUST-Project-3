import "server-only";
import { db } from "@/lib/db";

export interface ErrorGroup {
  fingerprint: string;
  name: string;
  message: string;
  routePath: string;
  routeType: string;
  count: number;
  firstSeen: Date;
  lastSeen: Date;
  /** Lần gần nhất, để xem stack */
  latestId: string;
}

/** Lỗi máy chủ trong N ngày, gom theo loại (F4). */
export async function errorGroups(days: number, now = new Date()): Promise<ErrorGroup[]> {
  const since = new Date(now.getTime() - days * 86_400_000);
  const rows = await db().$queryRaw<
    { fingerprint: string; name: string; message: string; routePath: string; routeType: string; count: bigint; firstSeen: Date; lastSeen: Date; latestId: string }[]
  >`
    SELECT DISTINCT ON (fingerprint)
      fingerprint, name, message, "routePath", "routeType", id AS "latestId",
      count(*) OVER (PARTITION BY fingerprint) AS count,
      min("createdAt") OVER (PARTITION BY fingerprint) AS "firstSeen",
      "createdAt" AS "lastSeen"
    FROM "ServerError" WHERE "createdAt" >= ${since}
    ORDER BY fingerprint, "createdAt" DESC`;
  return rows
    .map((r) => ({ ...r, count: Number(r.count) }))
    .sort((a, b) => b.lastSeen.getTime() - a.lastSeen.getTime());
}

export function serverError(id: string) {
  return db().serverError.findUnique({ where: { id } });
}
