import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { TERMS_VERSION } from "@/lib/account/terms";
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
      termsAcceptedAt: { type: "date", required: false, input: false },
      termsVersion: { type: "string", required: false, input: false },
    },
  },
  hooks: {
    // Đăng ký bằng email phải tick đồng ý điều khoản (A3). Người đăng nhập Google tick ở /bat-dau.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email" && ctx.body?.acceptTerms !== true) {
        throw new APIError("BAD_REQUEST", { code: "TERMS_REQUIRED", message: "Bạn cần đồng ý điều khoản để tạo tài khoản." });
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        // Ghi nhận thời điểm đồng ý ngay khi tạo tài khoản (hook ở trên đã chặn trường hợp chưa tick)
        before: async (user, ctx) => {
          if (ctx?.path !== "/sign-up/email") return;
          return { data: { ...user, termsAcceptedAt: new Date(), termsVersion: TERMS_VERSION } };
        },
      },
    },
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
