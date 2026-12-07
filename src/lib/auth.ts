import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";

const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/** Đăng nhập (FR-AUTH-01): email/mật khẩu; Google khi có GOOGLE_CLIENT_ID/SECRET. */
export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db(), { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    // Chưa yêu cầu xác thực email: chưa có dịch vụ gửi email thật (xem lib/mailer.ts)
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
  user: {
    additionalFields: {
      role: { type: ["student", "parent", "admin"], required: false, defaultValue: "student", input: false },
    },
  },
  databaseHooks: {
    session: {
      create: {
        // Tài khoản bị khoá (C2) không tạo được phiên mới, kể cả đăng nhập bằng Google
        before: async (session) => {
          const user = await db().user.findUnique({ where: { id: session.userId }, select: { lockedAt: true } });
          if (user?.lockedAt) {
            throw new APIError("FORBIDDEN", { code: "ACCOUNT_LOCKED", message: "Tài khoản đã bị khoá." });
          }
        },
      },
    },
  },
  advanced: {
    database: { generateId: false }, // Prisma tự sinh id (cuid) như các bảng khác
  },
  plugins: [nextCookies()], // phải đứng cuối
});

export function isGoogleEnabled() {
  return googleEnabled;
}
