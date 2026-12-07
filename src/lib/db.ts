import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient; prismaClass?: typeof PrismaClient };

function createClient() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: env().DATABASE_URL }),
  });
}

/**
 * Một PrismaClient dùng chung; giữ qua hot reload ở môi trường dev.
 * Chạy `prisma generate` (sau migration) thì lớp PrismaClient đổi: tạo client mới, để dev server
 * đang chạy không dùng client cũ không biết cột mới.
 */
export function db() {
  if (!globalForPrisma.prisma || globalForPrisma.prismaClass !== PrismaClient) {
    void globalForPrisma.prisma?.$disconnect().catch(() => {});
    globalForPrisma.prisma = createClient();
    globalForPrisma.prismaClass = PrismaClient;
  }
  return globalForPrisma.prisma;
}
