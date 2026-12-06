import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { SessionList } from "@/components/session-list";
import { requirePageUser } from "@/lib/session";
import { listRecentSessions } from "@/lib/solve/service";

export default function AllSolvesPage() {
  return (
    <AppShell active="solve">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function Content() {
  const user = await requirePageUser();
  const sessions = await listRecentSessions(user.id, 100);
  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="display text-[2.25rem] sm:text-5xl">Bài giải</h1>
          <p className="mt-2 text-[0.9375rem] text-ink-soft">Các bài bạn đã giải, mới nhất ở trên.</p>
        </div>
        <Link href="/" className="btn btn-ink">
          Bài mới
        </Link>
      </div>
      {sessions.length === 0 ? (
        <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">
          Chưa có bài nào. <Link href="/" className="link">Gửi đề đầu tiên</Link>.
        </p>
      ) : (
        <SessionList sessions={sessions} />
      )}
    </>
  );
}
