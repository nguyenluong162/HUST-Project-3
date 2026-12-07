import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";

/**
 * Chỉ môi trường dev: nhật ký email hệ thống (bảng OutboundEmail).
 * Với EMAIL_TRANSPORT=smtp, link có token đã bị ẩn; xem email thật trong Mailpit (http://localhost:8025).
 */
export default function DevEmailPage() {
  return (
    <main className="page py-6">
      <h1 className="display mb-6 text-[2.25rem]">Nhật ký email (dev)</h1>
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <Emails />
      </Suspense>
    </main>
  );
}

const STATUS: Record<string, string> = {
  logged: "chỉ ghi log",
  queued: "đang gửi",
  sent: "đã gửi",
  failed: "gửi thất bại",
};

async function Emails() {
  if (process.env.NODE_ENV === "production") notFound();
  const emails = await db().outboundEmail.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
  if (emails.length === 0) return <p className="text-sm text-muted">Chưa có email nào.</p>;
  const linkify = (text: string) =>
    text.split(/(https?:\/\/\S+)/g).map((part, i) =>
      /^https?:\/\//.test(part) ? (
        <a key={i} href={part} className="link break-all">
          {part}
        </a>
      ) : (
        part
      ),
    );
  return (
    <ol className="flex flex-col gap-4">
      {emails.map((e) => (
        <li key={e.id} className="panel p-4 text-sm">
          <p className="font-semibold">{e.subject}</p>
          <p className="mb-2 text-xs text-muted">
            Tới {e.to} · {e.createdAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} ·{" "}
            <span className={e.status === "failed" ? "font-semibold text-bad" : undefined}>{STATUS[e.status] ?? e.status}</span>
            {e.error && <> · {e.error}</>}
          </p>
          <pre className="whitespace-pre-wrap font-sans">{linkify(e.text)}</pre>
        </li>
      ))}
    </ol>
  );
}
