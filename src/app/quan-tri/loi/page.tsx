import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { errorGroups } from "@/lib/admin/errors";
import { requireAdminPage } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Lỗi máy chủ – Quản trị", robots: { index: false } };

const RANGES = [1, 7, 30] as const;

/** Lỗi máy chủ (F4): ghi bởi src/instrumentation.ts, gom theo loại. ?ngay=1|7|30 */
export default function AdminErrorsPage({ searchParams }: PageProps<"/quan-tri/loi">) {
  return (
    <AppShell active="admin">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </AppShell>
  );
}

const timeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });

async function Content({ searchParams }: { searchParams: PageProps<"/quan-tri/loi">["searchParams"] }) {
  await requireAdminPage();
  const n = Number((await searchParams).ngay);
  const days = (RANGES as readonly number[]).includes(n) ? n : 7;
  const groups = await errorGroups(days);

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/quan-tri" className="link">
          ← Quản trị
        </Link>
      </p>
      <h1 className="display text-[2.25rem] sm:text-5xl">Lỗi máy chủ</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">
        Lỗi chưa được xử lý ở trang, API và server action, gom theo loại. Giữ 30 ngày.
      </p>

      <nav aria-label="Khoảng thời gian" className="mb-4 grid grid-cols-3 gap-[2px] border-2 border-ink bg-ink sm:max-w-md">
        {RANGES.map((d) => (
          <Link
            key={d}
            href={d === 7 ? "/quan-tri/loi" : `/quan-tri/loi?ngay=${d}`}
            aria-current={d === days ? "page" : undefined}
            className={`flex h-12 items-center justify-center text-sm font-semibold ${d === days ? "bg-ink text-paper" : "bg-paper hover:bg-wash"}`}
          >
            {d === 1 ? "24 giờ" : `${d} ngày`}
          </Link>
        ))}
      </nav>

      {groups.length === 0 ? (
        <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">Không có lỗi nào trong khoảng này.</p>
      ) : (
        <ul className="panel">
          {groups.map((g) => (
            <li key={g.fingerprint} className="[&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
              <Link href={`/quan-tri/loi/${g.latestId}`} className="flex flex-wrap items-start gap-x-3 gap-y-1 px-3 py-3 hover:bg-wash">
                <span className="min-w-0 flex-1 basis-72">
                  <span className="block break-words font-semibold">
                    {g.name}: {g.message.slice(0, 200)}
                  </span>
                  <span className="block font-mono text-xs text-ink-soft">
                    {g.routeType} · {g.routePath}
                  </span>
                </span>
                <span className="tag border-bad text-bad">{g.count} lần</span>
                <span className="w-full text-xs text-ink-soft sm:w-44 sm:text-right">
                  Gần nhất {timeFmt.format(g.lastSeen)}
                  <br className="hidden sm:block" />
                  <span className="sm:hidden"> · </span>
                  Đầu tiên {timeFmt.format(g.firstSeen)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
