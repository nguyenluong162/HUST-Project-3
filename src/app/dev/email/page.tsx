import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";

/** Chỉ môi trường dev: xem email hệ thống "đã gửi" (chưa có dịch vụ email thật). */
export default function DevEmailPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">Email đã gửi (dev)</h1>
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <Emails />
      </Suspense>
    </main>
  );
}

async function Emails() {
  if (process.env.NODE_ENV === "production") notFound();
  const emails = await db().outboundEmail.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
  if (emails.length === 0) return <p className="text-sm text-muted">Chưa có email nào.</p>;
  const linkify = (text: string) =>
    text.split(/(https?:\/\/\S+)/g).map((part, i) =>
      /^https?:\/\//.test(part) ? (
        <a key={i} href={part} className="text-accent underline">
          {part}
        </a>
      ) : (
        part
      ),
    );
  return (
    <ol className="flex flex-col gap-4">
      {emails.map((e) => (
        <li key={e.id} className="rounded-xl border border-line p-4 text-sm">
          <p className="font-semibold">{e.subject}</p>
          <p className="mb-2 text-xs text-muted">
            Tới {e.to} · {e.createdAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
          </p>
          <pre className="whitespace-pre-wrap font-sans">{linkify(e.text)}</pre>
        </li>
      ))}
    </ol>
  );
}
