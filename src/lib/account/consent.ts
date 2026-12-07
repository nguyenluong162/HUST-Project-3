import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { parentConsentEmail } from "@/lib/email/templates";
import { sendEmail } from "@/lib/mailer";
import { limitEmails } from "@/lib/rate-limit";

const TOKEN_TTL_DAYS = 7; // link có hiệu lực 7 ngày
const TOKEN_TTL_MS = TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 2 * 60 * 1000;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

function appUrl() {
  return (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Gửi email xin phụ huynh đồng ý. Token chỉ nằm trong link, CSDL lưu SHA-256.
 * Gửi thất bại thì xoá yêu cầu vừa tạo (link chưa tới tay ai, và để không tính vào thời gian chờ 2 phút)
 * rồi ném EmailSendError.
 */
export async function requestParentConsent(userId: string) {
  const user = await db().user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true, email: true, profile: { select: { parentEmail: true, grade: true, parentConsentAt: true } } },
  });
  const parentEmail = user.profile?.parentEmail;
  if (!parentEmail) throw new AppError("no_parent_email", 400, "Chưa có email phụ huynh.");
  if (user.profile?.parentConsentAt) return;

  const recent = await db().parentConsent.findFirst({
    // Tính riêng từng email phụ huynh: sửa email gõ sai ngay sau khi lưu vẫn gửi được tới email mới
    where: { userId, parentEmail, createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) } },
  });
  if (recent) throw new AppError("too_soon", 429, "Vừa gửi email xong, bạn đợi 2 phút rồi gửi lại nhé.");
  await limitEmails(userId, parentEmail);

  const token = randomBytes(32).toString("base64url");
  const consent = await db().parentConsent.create({
    data: { userId, parentEmail, tokenHash: hash(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
    select: { id: true },
  });

  const link = `${appUrl()}/phu-huynh/dong-y?token=${token}`;
  const email = parentConsentEmail({
    childName: user.name,
    childEmail: user.email,
    grade: user.profile?.grade ?? null,
    link,
    validDays: TOKEN_TTL_DAYS,
  });
  try {
    await sendEmail({ to: parentEmail, ...email, kind: "parent_consent", secrets: [link, token] });
  } catch (e) {
    await db().parentConsent.delete({ where: { id: consent.id } }).catch(() => {});
    throw e;
  }
}

/** Có link xin đồng ý đã gửi đi và còn hạn hay không (để không báo "đã gửi email" khi chưa gửi được). */
export async function hasLiveConsentRequest(userId: string, parentEmail: string | null): Promise<boolean> {
  if (!parentEmail) return false;
  const live = await db().parentConsent.findFirst({
    where: { userId, parentEmail, confirmedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true },
  });
  return live !== null;
}

export interface ConsentRequestView {
  childName: string;
  childEmail: string;
  grade: number | null;
  status: "pending" | "confirmed" | "expired";
}

export async function getConsentRequest(token: string): Promise<ConsentRequestView | null> {
  const c = await db().parentConsent.findUnique({
    where: { tokenHash: hash(token) },
    include: { user: { select: { name: true, email: true, profile: { select: { grade: true, parentConsentAt: true, parentEmail: true } } } } },
  });
  if (!c) return null;
  const stale = c.expiresAt < new Date() || c.user.profile?.parentEmail !== c.parentEmail;
  const status = c.confirmedAt || c.user.profile?.parentConsentAt ? "confirmed" : stale ? "expired" : "pending";
  return { childName: c.user.name, childEmail: c.user.email, grade: c.user.profile?.grade ?? null, status };
}

export async function confirmParentConsent(token: string): Promise<ConsentRequestView["status"]> {
  const c = await db().parentConsent.findUnique({
    where: { tokenHash: hash(token) },
    include: { user: { select: { profile: { select: { parentEmail: true } } } } },
  });
  if (!c) throw new AppError("not_found", 404, "Link không hợp lệ.");
  if (c.confirmedAt) return "confirmed";
  // Học sinh đã đổi sang email phụ huynh khác: link gửi tới email cũ không còn giá trị
  if (c.expiresAt < new Date() || c.user.profile?.parentEmail !== c.parentEmail) return "expired";
  const now = new Date();
  await db().$transaction([
    db().parentConsent.update({ where: { id: c.id }, data: { confirmedAt: now } }),
    db().profile.update({ where: { userId: c.userId }, data: { parentConsentAt: now } }),
  ]);
  return "confirmed";
}
