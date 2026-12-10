import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { requestParentConsent } from "./consent";
import { isValidBirthYear, needsParentConsent } from "./consent-rules";
import { TERMS_VERSION } from "./terms";

export const GOALS = {
  "theo-kip-lop": "Theo kịp bài trên lớp",
  "on-kiem-tra": "Ôn kiểm tra",
  "thi-vao-6": "Thi vào lớp 6",
  "thi-vao-10": "Thi vào lớp 10",
  "thi-tot-nghiep": "Thi tốt nghiệp THPT",
} as const;

export const profileInput = z.object({
  name: z.string().trim().min(1, "Hãy nhập tên của bạn.").max(60),
  grade: z.coerce.number().int().min(1).max(12),
  birthYear: z.coerce.number().int(),
  goal: z.enum(Object.keys(GOALS) as [keyof typeof GOALS, ...(keyof typeof GOALS)[]]),
  addressForm: z.enum(["minh-ban", "thay-em"]),
  parentEmail: z.union([z.literal(""), z.email("Email phụ huynh không hợp lệ.")]).optional(),
  /** Ô "Tôi đồng ý điều khoản" (A3); chỉ có trên form khi người dùng chưa đồng ý bản hiện hành */
  acceptTerms: z.literal("on").optional(),
});
export type ProfileInput = z.infer<typeof profileInput>;

export function currentVnYear(now = new Date()) {
  return Number(new Intl.DateTimeFormat("en", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric" }).format(now));
}

/** Lưu hồ sơ học tập (FR-AUTH-02). Học sinh dưới 16 tuổi: bắt buộc email phụ huynh, gửi email xin đồng ý. */
export async function saveProfile(userId: string, userEmail: string, input: ProfileInput, termsAccepted: boolean) {
  if (!termsAccepted && input.acceptTerms !== "on") {
    throw new AppError("terms_required", 400, "Bạn cần đồng ý điều khoản sử dụng và chính sách quyền riêng tư.");
  }
  const year = currentVnYear();
  if (!isValidBirthYear(input.birthYear, year)) {
    throw new AppError("bad_birth_year", 400, "Năm sinh không hợp lệ.");
  }
  const minor = needsParentConsent(input.birthYear, year);
  const parentEmail = input.parentEmail?.trim().toLowerCase() || null;
  if (minor && !parentEmail) {
    throw new AppError("parent_email_required", 400, "Bạn dưới 16 tuổi nên cần email của bố mẹ để xin phép.");
  }
  if (parentEmail && parentEmail === userEmail.toLowerCase()) {
    throw new AppError("parent_email_same", 400, "Email phụ huynh phải khác email của bạn.");
  }

  const before = await db().profile.findUnique({ where: { userId }, select: { parentEmail: true, parentConsentAt: true } });
  const parentChanged = before?.parentEmail !== parentEmail;

  await db().$transaction([
    db().user.update({
      where: { id: userId },
      data: { name: input.name, ...(termsAccepted ? {} : { termsAcceptedAt: new Date(), termsVersion: TERMS_VERSION }) },
    }),
    db().profile.upsert({
      where: { userId },
      create: {
        userId,
        grade: input.grade,
        birthYear: input.birthYear,
        goal: input.goal,
        addressForm: input.addressForm,
        parentEmail,
      },
      update: {
        grade: input.grade,
        birthYear: input.birthYear,
        goal: input.goal,
        addressForm: input.addressForm,
        parentEmail,
        // Đổi email phụ huynh thì phải xin đồng ý lại
        ...(parentChanged ? { parentConsentAt: null } : {}),
      },
    }),
  ]);

  // Hồ sơ đã lưu; gửi email lỗi hoặc bị giới hạn thì không làm hỏng việc lưu: trang chủ báo
  // "chưa gửi được email" (không có link còn hạn) và học sinh gửi lại ở trang Tài khoản.
  let consentEmail: "sent" | "skipped" | "failed" = "skipped";
  if (minor && (parentChanged || !before?.parentConsentAt)) {
    try {
      await requestParentConsent(userId);
      consentEmail = "sent";
    } catch (e) {
      if (!(e instanceof AppError)) throw e;
      if (e.code !== "too_soon") consentEmail = "failed";
    }
  }
  return { minor, consentEmail };
}

/** Học sinh dưới 16 tuổi chưa có phụ huynh đồng ý (chế độ hạn chế). */
export function consentPending(profile: { birthYear: number | null; parentConsentAt: Date | null } | null) {
  if (!profile?.birthYear) return false;
  return needsParentConsent(profile.birthYear, currentVnYear()) && !profile.parentConsentAt;
}
