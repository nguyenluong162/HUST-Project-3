/** Mẫu email hệ thống: hàm thuần, trả cả bản chữ thường và bản HTML (style inline cho ứng dụng email). */

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * Chuỗi do người dùng nhập (tên) đưa vào email: gộp khoảng trắng, bỏ xuống dòng (chống chèn header
 * qua tiêu đề), bỏ "://" để ứng dụng email không biến tên thành link bấm được, cắt độ dài.
 */
export function userText(s: string | null | undefined, max = 60): string {
  return (s ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/:\/\//g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

const C = { ink: "#0b1f3a", soft: "#3d4f6b", signal: "#ff5a1f", line: "#d5dce8", wash: "#f5f7fb" };

function layout(title: string, body: string): string {
  return `<!doctype html>
<html lang="vi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:${C.wash};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.wash};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:2px solid ${C.ink};">
<tr><td style="padding:16px 24px;border-bottom:2px solid ${C.ink};font:700 18px/1.3 Arial,Helvetica,sans-serif;color:${C.ink};">Gia sư Toán AI</td></tr>
<tr><td style="padding:24px;font:16px/1.6 Arial,Helvetica,sans-serif;color:${C.ink};">
${body}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

/** Email xin phụ huynh đồng ý cho học sinh dưới 16 tuổi (NFR-SEC-07). */
export function parentConsentEmail(p: {
  childName: string | null;
  childEmail: string;
  grade: number | null;
  link: string;
  validDays: number;
}): RenderedEmail {
  const name = userText(p.childName) || "Học sinh";
  const subject = `${userText(p.childName) || "Con bạn"} xin phép dùng Gia sư Toán AI`;
  const who = `${name} (${p.childEmail}, lớp ${p.grade ?? "?"})`;
  const intro = `${who} vừa đăng ký Gia sư Toán AI và cần sự đồng ý của phụ huynh.`;
  const about =
    "Gia sư AI hướng dẫn giải bài Toán từng bước theo SGK Kết nối tri thức. Chúng tôi lưu đề bài, bài làm và tin nhắn của học sinh để hỗ trợ việc học.";
  const expiry = `Link có hiệu lực trong ${p.validDays} ngày. Nếu bạn không biết về việc đăng ký này, hãy bỏ qua email.`;

  const text = ["Kính gửi phụ huynh,", "", intro, about, "", `Xem chi tiết và đồng ý tại: ${p.link}`, expiry].join("\n");

  const link = escapeHtml(p.link);
  const html = layout(
    subject,
    `<p style="margin:0 0 12px;">Kính gửi phụ huynh,</p>
<p style="margin:0 0 12px;"><strong>${escapeHtml(name)}</strong> (${escapeHtml(p.childEmail)}, lớp ${escapeHtml(String(p.grade ?? "?"))}) vừa đăng ký Gia sư Toán AI và cần sự đồng ý của phụ huynh.</p>
<p style="margin:0 0 20px;color:${C.soft};">${escapeHtml(about)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;"><tr>
<td style="background:${C.signal};border:2px solid ${C.ink};"><a href="${link}" style="display:inline-block;padding:12px 20px;font:700 16px Arial,Helvetica,sans-serif;color:${C.ink};text-decoration:none;">Xem và đồng ý</a></td>
</tr></table>
<p style="margin:0 0 12px;font-size:14px;color:${C.soft};">Nút không bấm được? Mở link này trong trình duyệt:<br><a href="${link}" style="color:${C.ink};word-break:break-all;">${link}</a></p>
<p style="margin:0;font-size:14px;color:${C.soft};border-top:1px solid ${C.line};padding-top:12px;">${escapeHtml(expiry)}</p>`,
  );

  return { subject, text, html };
}
