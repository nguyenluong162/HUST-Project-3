import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { sendEmail } from "@/lib/mailer";

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // link có hiệu lực 7 ngày
const RESEND_COOLDOWN_MS = 2 * 60 * 1000;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

function appUrl() {
  return (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** Gửi email xin phụ huynh đồng ý. Token chỉ nằm trong link, CSDL lưu SHA-256. */
export async function requestParentConsent(userId: string) {
  const user = await db().user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true, email: true, profile: { select: { parentEmail: true, grade: true, parentConsentAt: true } } },
  });
  const parentEmail = user.profile?.parentEmail;
  if (!parentEmail) throw new AppError("no_parent_email", 400, "Chưa có email phụ huynh.");
  if (user.profile?.parentConsentAt) return;

  const recent = await db().parentConsent.findFirst({
    where: { userId, createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) } },
  });
  if (recent) throw new AppError("too_soon", 429, "Vừa gửi email xong, bạn đợi 2 phút rồi gửi lại nhé.");

  const token = randomBytes(32).toString("base64url");
  await db().parentConsent.create({
    data: { userId, parentEmail, tokenHash: hash(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
  });

  const link = `${appUrl()}/phu-huynh/dong-y?token=${token}`;
  await sendEmail({
    to: parentEmail,
    subject: `${user.name || "Con bạn"} xin phép dùng Gia sư Toán AI`,
    text: [
      "Kính gửi phụ huynh,",
      "",
      `${user.name || "Học sinh"} (${user.email}, lớp ${user.profile?.grade ?? "?"}) vừa đăng ký Gia sư Toán AI và cần sự đồng ý của phụ huynh.`,
      "Gia sư AI hướng dẫn giải bài Toán từng bước theo SGK Kết nối tri thức. Chúng tôi lưu đề bài, bài làm và tin nhắn của học sinh để hỗ trợ việc học.",
      "",
      `Xem chi tiết và đồng ý tại: ${link}`,
      "Link có hiệu lực trong 7 ngày. Nếu bạn không biết về việc đăng ký này, hãy bỏ qua email.",
    ].join("\n"),
  });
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
    include: { user: { select: { name: true, email: true, profile: { select: { grade: true, parentConsentAt: true } } } } },
  });
  if (!c) return null;
  const status = c.confirmedAt || c.user.profile?.parentConsentAt ? "confirmed" : c.expiresAt < new Date() ? "expired" : "pending";
  return { childName: c.user.name, childEmail: c.user.email, grade: c.user.profile?.grade ?? null, status };
}

export async function confirmParentConsent(token: string): Promise<ConsentRequestView["status"]> {
  const c = await db().parentConsent.findUnique({ where: { tokenHash: hash(token) } });
  if (!c) throw new AppError("not_found", 404, "Link không hợp lệ.");
  if (c.confirmedAt) return "confirmed";
  if (c.expiresAt < new Date()) return "expired";
  const now = new Date();
  await db().$transaction([
    db().parentConsent.update({ where: { id: c.id }, data: { confirmedAt: now } }),
    db().profile.update({ where: { userId: c.userId }, data: { parentConsentAt: now } }),
  ]);
  return "confirmed";
}
