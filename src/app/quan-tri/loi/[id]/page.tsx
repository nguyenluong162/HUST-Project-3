import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { serverError } from "@/lib/admin/errors";
import { requireAdminPage } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Chi tiết lỗi – Quản trị", robots: { index: false } };

export default function AdminErrorPage({ params }: PageProps<"/quan-tri/loi/[id]">) {
  return (
    <AppShell active="admin">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content params={params} />
        </Suspense>
      </main>
    </AppShell>
  );
}

const timeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "medium" });

async function Content({ params }: { params: PageProps<"/quan-tri/loi/[id]">["params"] }) {
  await requireAdminPage();
  const e = await serverError((await params).id);
  if (!e) notFound();
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/quan-tri/loi" className="link">
          ← Lỗi máy chủ
        </Link>
      </p>
      <h1 className="display break-words text-[1.75rem] sm:text-[2.25rem]">{e.name}</h1>
      <p className="mb-6 mt-2 break-words text-[0.9375rem]">{e.message}</p>
      <dl className="panel mb-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-3 text-sm">
        <dt className="text-ink-soft">Lúc</dt>
        <dd>{timeFmt.format(e.createdAt)}</dd>
        <dt className="text-ink-soft">Yêu cầu</dt>
        <dd className="break-all font-mono text-xs">
          {e.method} {e.path}
        </dd>
        <dt className="text-ink-soft">Route</dt>
        <dd className="break-all font-mono text-xs">
          {e.routeType} · {e.routePath}
        </dd>
        {e.digest && (
          <>
            <dt className="text-ink-soft">Digest</dt>
            <dd className="font-mono text-xs">{e.digest}</dd>
          </>
        )}
      </dl>
      {e.stack && (
        <pre tabIndex={0} aria-label="Stack trace" className="panel overflow-x-auto p-3 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-signal">{e.stack}</pre>
      )}
    </>
  );
}
