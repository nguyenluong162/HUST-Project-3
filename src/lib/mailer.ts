import "server-only";
import nodemailer from "nodemailer";
import { db } from "@/lib/db";
import { deliver, redact, type Mail, type Transport } from "@/lib/email/deliver";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";

export class EmailSendError extends AppError {
  constructor() {
    super("email_failed", 502, "Chưa gửi được email. Bạn thử lại sau ít phút nhé.");
  }
}

let smtp: Transport | undefined;

/** Bộ gửi SMTP (nodemailer) dùng chung; timeout của từng bước kết nối ngắn hơn timeout tổng 8 giây. */
function smtpTransport(): Transport {
  if (smtp) return smtp;
  const { SMTP_URL, EMAIL_FROM } = env();
  const t = nodemailer.createTransport(
    { url: SMTP_URL, connectionTimeout: 5_000, greetingTimeout: 5_000, socketTimeout: 8_000 },
    { from: EMAIL_FROM },
  );
  smtp = { send: async (mail) => ({ messageId: (await t.sendMail(mail)).messageId }) };
  return smtp;
}

/**
 * Gửi email hệ thống. Ghi nhật ký vào OutboundEmail trước rồi mới gửi, cập nhật trạng thái sau khi gửi.
 * - EMAIL_TRANSPORT=log: chỉ ghi nhật ký (dev, CI); xem ở /dev/email. Ở production coi là gửi thất bại,
 *   vì không có email nào thực sự đi.
 * - EMAIL_TRANSPORT=smtp: gửi thật; chuỗi trong `secrets` (link có token) không được lưu vào nhật ký.
 * Gửi thất bại thì ném EmailSendError (502).
 */
export async function sendEmail(mail: Mail & { kind?: string; secrets?: string[] }): Promise<void> {
  const { kind = "other", secrets = [], ...msg } = mail;
  const transport = env().EMAIL_TRANSPORT;

  if (transport === "log") {
    const production = process.env.NODE_ENV === "production";
    await db().outboundEmail.create({
      data: {
        kind,
        to: msg.to,
        subject: msg.subject,
        // Ở dev giữ nguyên link để bấm được trong /dev/email
        text: production ? redact(msg.text, secrets) : msg.text,
        status: production ? "failed" : "logged",
        error: production ? "Chưa cấu hình dịch vụ email (EMAIL_TRANSPORT=log)" : null,
      },
    });
    console.info(`[mailer] (log) → ${msg.to}: ${msg.subject}`);
    if (production) {
      console.error("[mailer] EMAIL_TRANSPORT=log ở production: email không được gửi.");
      throw new EmailSendError();
    }
    return;
  }

  const row = await db().outboundEmail.create({
    data: { kind, to: msg.to, subject: msg.subject, text: redact(msg.text, secrets) },
    select: { id: true },
  });
  const result = await deliver(smtpTransport(), msg);
  await db().outboundEmail.update({
    where: { id: row.id },
    data: result.ok
      ? { status: "sent", attempts: result.attempts, providerMessageId: result.messageId ?? null, sentAt: new Date() }
      : { status: "failed", attempts: result.attempts, error: result.error.slice(0, 500) },
  });
  if (!result.ok) {
    console.error(`[mailer] Gửi tới ${msg.to} thất bại sau ${result.attempts} lần: ${result.error}`);
    throw new EmailSendError();
  }
  console.info(`[mailer] → ${msg.to}: ${msg.subject} (${result.messageId ?? "không có Message-ID"})`);
}
