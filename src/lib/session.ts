import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasAcceptedTerms } from "@/lib/account/terms";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";

export class AuthError extends AppError {}

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: "student" | "parent" | "admin";
  /** Đã đồng ý bản điều khoản hiện hành (A3) */
  termsAccepted: boolean;
  profile: {
    grade: number;
    birthYear: number | null;
    addressForm: "minh-ban" | "thay-em";
    goal: string | null;
    parentEmail: string | null;
    parentConsentAt: Date | null;
  } | null;
}

/** Người dùng đang đăng nhập (đọc phiên từ cookie), hoặc null. Trang và thanh bên gọi chung, chỉ truy vấn một lần mỗi request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const user = await db().user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, role: true, profile: true, lockedAt: true, termsVersion: true },
  });
  // Bị khoá: coi như chưa đăng nhập (phiên đã bị xoá khi khoá; đây là lớp chặn thứ hai)
  if (!user || user.lockedAt) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    termsAccepted: hasAcceptedTerms(user.termsVersion),
    profile: user.profile && {
      grade: user.profile.grade,
      birthYear: user.profile.birthYear,
      addressForm: user.profile.addressForm === "thay-em" ? "thay-em" : "minh-ban",
      goal: user.profile.goal,
      parentEmail: user.profile.parentEmail,
      parentConsentAt: user.profile.parentConsentAt,
    },
  };
});

/** Dùng trong trang: chưa đăng nhập → /dang-nhap; chưa có hồ sơ hoặc chưa đồng ý điều khoản → /bat-dau. */
export async function requirePageUser(opts: { allowNoProfile?: boolean } = {}) {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  if ((!user.profile || !user.termsAccepted) && !opts.allowNoProfile) redirect("/bat-dau");
  return user;
}

/** Dùng trong API: ném AuthError để route trả 401/403. */
export async function requireApiUser(): Promise<CurrentUser & { profile: NonNullable<CurrentUser["profile"]> }> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("unauthenticated", 401, "Bạn cần đăng nhập.");
  if (!user.profile) throw new AuthError("onboarding_required", 403, "Bạn cần hoàn thành hồ sơ học tập trước.");
  if (!user.termsAccepted) throw new AuthError("terms_required", 403, "Bạn cần đồng ý điều khoản sử dụng trước.");
  return user as CurrentUser & { profile: NonNullable<CurrentUser["profile"]> };
}
