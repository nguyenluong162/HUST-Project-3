import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { listConversations } from "@/lib/chat/service";
import { normalizeQuery } from "@/lib/chat/search";
import { requirePageUser } from "@/lib/session";

const fmt = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
});

/** Lịch sử hỏi đáp, tìm theo từ khoá trong tiêu đề và nội dung (FR-CHAT-03). */
export default function ChatHistoryPage({ searchParams }: PageProps<"/hoi-dap/lich-su">) {
  return (
    <AppShell active="ask">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/hoi-dap/lich-su">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = normalizeQuery(Array.isArray(raw) ? raw[0] : raw);
  const user = await requirePageUser();
  const items = await listConversations(user.id, { q });

  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="display text-[2.25rem] sm:text-5xl">Lịch sử hỏi đáp</h1>
          <p className="mt-2 text-[0.9375rem] text-ink-soft">Các cuộc hỏi đáp của bạn, mới nhất ở trên.</p>
        </div>
        <Link href="/hoi-dap" className="btn btn-ink">
          Hỏi mới
        </Link>
      </div>

      <form role="search" action="/hoi-dap/lich-su" className="panel mb-6 flex items-stretch">
        <label htmlFor="q" className="sr-only">
          Tìm trong lịch sử hỏi đáp
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q ?? ""}
          maxLength={100}
          placeholder="Tìm theo từ khoá, ví dụ: phân số"
          className="min-w-0 flex-1 bg-paper px-3 py-3 outline-none placeholder:text-ink-soft focus:bg-signal-wash/40"
        />
        <button type="submit" className="btn btn-primary border-0 border-l-2 border-ink px-6">
          Tìm
        </button>
      </form>

      {q && (
        <p className="mb-3 text-sm text-ink-soft" role="status">
          {items.length === 0 ? "Không tìm thấy" : `${items.length}${items.length >= 50 ? "+" : ""} kết quả`} cho “{q}”.{" "}
          <Link href="/hoi-dap/lich-su" className="link">
            Xem tất cả
          </Link>
        </p>
      )}

      {items.length === 0 ? (
        !q && (
          <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">
            Chưa có cuộc hỏi đáp nào. <Link href="/hoi-dap" className="link">Hỏi câu đầu tiên</Link>.
          </p>
        )
      ) : (
        <ul className="panel">
          {items.map((c) => (
            <li key={c.id} className="[&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
              <Link href={`/hoi-dap/${c.id}`} className="block px-3 py-3 hover:bg-wash">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate font-semibold">{c.title}</span>
                  <span className="shrink-0 text-xs text-ink-soft">{fmt.format(c.updatedAt)}</span>
                </span>
                {c.snippet && (
                  <span className="mt-1 block text-sm text-ink-soft">
                    {c.snippet.before}
                    <mark className="bg-signal-wash px-0.5 text-ink">{c.snippet.match}</mark>
                    {c.snippet.after}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
