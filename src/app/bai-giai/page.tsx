import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { SessionList } from "@/components/session-list";
import { requirePageUser } from "@/lib/session";
import { listHref, parseListParams, SOLVE_FILTERS, type SolveFilter } from "@/lib/solve/list-params";
import { listSessionsPage } from "@/lib/solve/service";

/** Tất cả bài đã giải, lọc theo trạng thái và phân trang 20 bài (?loc=dang-lam|da-xong&trang=N). */
export default function AllSolvesPage({ searchParams }: PageProps<"/bai-giai">) {
  return (
    <AppShell active="solve">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </AppShell>
  );
}

const EMPTY: Record<SolveFilter, string> = {
  "": "Chưa có bài nào.",
  "dang-lam": "Không có bài nào đang làm dở.",
  "da-xong": "Chưa có bài nào làm xong.",
};

async function Content({ searchParams }: { searchParams: PageProps<"/bai-giai">["searchParams"] }) {
  const { filter, page } = parseListParams(await searchParams);
  const user = await requirePageUser();
  const data = await listSessionsPage(user.id, filter, page);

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

      <nav aria-label="Lọc theo trạng thái" className="mb-4 grid grid-cols-3 border-2 border-ink">
        {(Object.keys(SOLVE_FILTERS) as SolveFilter[]).map((f) => {
          const active = f === data.filter;
          return (
            <Link
              key={f}
              href={listHref(f)}
              aria-current={active ? "page" : undefined}
              className={`flex h-12 items-center justify-center gap-2 px-2 text-sm font-semibold [&:not(:first-child)]:border-l-2 [&:not(:first-child)]:border-ink ${
                active ? "bg-ink text-paper" : "hover:bg-wash"
              }`}
            >
              {SOLVE_FILTERS[f].label}
              <span className={`text-xs ${active ? "" : "text-ink-soft"}`}>{data.counts[f]}</span>
            </Link>
          );
        })}
      </nav>

      {data.items.length === 0 ? (
        <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">
          {EMPTY[data.filter]}{" "}
          {data.counts[""] === 0 && (
            <>
              <Link href="/" className="link">
                Gửi đề đầu tiên
              </Link>
              .
            </>
          )}
        </p>
      ) : (
        <SessionList sessions={data.items} />
      )}

      {data.pages > 1 && <Pager filter={data.filter} page={data.page} pages={data.pages} />}
    </>
  );
}

function Pager({ filter, page, pages }: { filter: SolveFilter; page: number; pages: number }) {
  const cell = "flex h-12 items-center justify-center px-4 text-sm font-semibold";
  return (
    <nav aria-label="Phân trang" className="mt-4 flex justify-center">
      <div className="flex border-2 border-ink">
        {page > 1 ? (
          <Link href={listHref(filter, page - 1)} rel="prev" className={`${cell} hover:bg-wash`}>
            ← Trước
          </Link>
        ) : (
          <span aria-hidden className={`${cell} text-ink-soft`}>
            ← Trước
          </span>
        )}
        <span className={`${cell} border-x-2 border-ink`} aria-current="page">
          Trang {page}/{pages}
        </span>
        {page < pages ? (
          <Link href={listHref(filter, page + 1)} rel="next" className={`${cell} hover:bg-wash`}>
            Sau →
          </Link>
        ) : (
          <span aria-hidden className={`${cell} text-ink-soft`}>
            Sau →
          </span>
        )}
      </div>
    </nav>
  );
}
