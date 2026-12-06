import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: env().DATABASE_URL }),
  });
}

/** Một PrismaClient dùng chung; giữ qua hot reload ở môi trường dev. */
export function db() {
  globalForPrisma.prisma ??= createClient();
  return globalForPrisma.prisma;
}
