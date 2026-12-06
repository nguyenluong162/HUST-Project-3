import "server-only";
import { db } from "@/lib/db";

/**
 * Gửi email. Chưa tích hợp dịch vụ email thật (SMTP/SES…):
 * mọi email được lưu vào bảng OutboundEmail và in ra log; ở môi trường dev xem tại /dev/email.
 */
export async function sendEmail(msg: { to: string; subject: string; text: string }) {
  await db().outboundEmail.create({ data: msg });
  console.info(`[mailer] → ${msg.to}: ${msg.subject}`);
  if (process.env.NODE_ENV === "production") {
    console.warn("[mailer] Chưa cấu hình dịch vụ email: email chưa thực sự được gửi.");
  }
}
