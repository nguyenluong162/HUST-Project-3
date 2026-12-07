import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { requireAdminPage } from "@/lib/admin/guard";
import { parseUserParams, USER_FILTERS, usersHref, type UserFilter } from "@/lib/admin/user-params";
import { listUsers, ROLE_LABEL, type UserListItem } from "@/lib/admin/users";

export const metadata: Metadata = { title: "Người dùng – Quản trị", robots: { index: false } };

/** Quản lý người dùng (C2): tìm theo email/tên, lọc, 25 người/trang (?q=&loc=premium|admin|da-khoa&trang=N). */
export default function AdminUsersPage({ searchParams }: PageProps<"/quan-tri/nguoi-dung">) {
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

const dateFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });

async function Content({ searchParams }: { searchParams: PageProps<"/quan-tri/nguoi-dung">["searchParams"] }) {
  await requireAdminPage();
  const params = parseUserParams(await searchParams);
  const data = await listUsers(params);

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/quan-tri" className="link">
          ← Quản trị
        </Link>
      </p>
      <h1 className="display text-[2.25rem] sm:text-5xl">Người dùng</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">Tìm, xem, khoá tài khoản, gán gói Premium và vai trò.</p>

      <form action="/quan-tri/nguoi-dung" role="search" className="mb-4 flex border-2 border-ink">
        {data.filter && <input type="hidden" name="loc" value={data.filter} />}
        <label htmlFor="q" className="sr-only">
          Tìm theo email hoặc tên
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={data.q}
          placeholder="Tìm theo email hoặc tên (không cần dấu)"
          className="h-12 min-w-0 flex-1 bg-paper px-3 text-[0.9375rem] outline-none focus-visible:bg-wash"
        />
        <button type="submit" className="h-12 border-l-2 border-ink bg-ink px-5 text-sm font-semibold text-paper">
          Tìm
        </button>
      </form>

      {/* Khe 2px trên nền mực làm đường kẻ giữa các ô, đúng cả khi xuống 2 hàng trên điện thoại */}
      <nav aria-label="Lọc người dùng" className="mb-4 grid grid-cols-2 gap-[2px] border-2 border-ink bg-ink sm:grid-cols-4">
        {(Object.keys(USER_FILTERS) as UserFilter[]).map((f) => {
          const active = f === data.filter;
          return (
            <Link
              key={f}
              href={usersHref(f, data.q)}
              aria-current={active ? "page" : undefined}
              className={`flex h-12 items-center justify-center gap-2 px-2 text-sm font-semibold ${
                active ? "bg-ink text-paper" : "bg-paper hover:bg-wash"
              }`}
            >
              {USER_FILTERS[f].label}
              <span className={`text-xs ${active ? "" : "text-ink-soft"}`}>{data.counts[f]}</span>
            </Link>
          );
        })}
      </nav>

      {data.items.length === 0 ? (
        <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">
          {data.q ? `Không có người dùng nào khớp “${data.q}”.` : "Không có người dùng nào."}
        </p>
      ) : (
        <ul className="panel">
          {data.items.map((u) => (
            <UserRow key={u.id} u={u} />
          ))}
        </ul>
      )}

      {data.pages > 1 && <Pager filter={data.filter} q={data.q} page={data.page} pages={data.pages} />}
    </>
  );
}

function UserRow({ u }: { u: UserListItem }) {
  return (
    <li className="[&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
      <Link
        href={`/quan-tri/nguoi-dung/${u.id}`}
        className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 hover:bg-wash"
      >
        <span className="min-w-0 flex-1 basis-56">
          <span className="block truncate font-semibold">{u.name || "(chưa đặt tên)"}</span>
          <span className="block truncate text-sm text-ink-soft">{u.email}</span>
        </span>
        <span className="flex flex-wrap items-center gap-2">
          {u.lockedAt && <span className="tag border-bad text-bad">Đã khoá</span>}
          {u.role !== "student" && <span className="tag">{ROLE_LABEL[u.role]}</span>}
          {u.premium && <span className="tag border-signal">Premium</span>}
        </span>
        <span className="w-full text-xs text-ink-soft sm:w-40 sm:text-right">
          Tạo {dateFmt.format(u.createdAt)}
          <br className="hidden sm:block" />
          <span className="sm:hidden"> · </span>
          {u.lastSeen ? `Hoạt động ${dateFmt.format(u.lastSeen)}` : "Chưa có phiên"}
        </span>
      </Link>
    </li>
  );
}

function Pager({ filter, q, page, pages }: { filter: UserFilter; q: string; page: number; pages: number }) {
  const cell = "flex h-12 items-center justify-center px-4 text-sm font-semibold";
  return (
    <nav aria-label="Phân trang" className="mt-4 flex justify-center">
      <div className="flex border-2 border-ink">
        {page > 1 ? (
          <Link href={usersHref(filter, q, page - 1)} rel="prev" className={`${cell} hover:bg-wash`}>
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
          <Link href={usersHref(filter, q, page + 1)} rel="next" className={`${cell} hover:bg-wash`}>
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
