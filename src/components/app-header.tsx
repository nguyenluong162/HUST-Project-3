import Link from "next/link";
import { quotaSummary } from "@/lib/billing/quota";
import { PLAN_NAME } from "@/lib/billing/plans";
import type { CurrentUser } from "@/lib/session";

const TABS = [
  ["/", "Giải bài", "solve"],
  ["/trac-nghiem", "Trắc nghiệm", "quiz"],
  ["/hoi-dap", "Hỏi đáp", "ask"],
] as const;

/** Đầu trang cho người đã đăng nhập: điều hướng, số lượt giải còn lại, tài khoản. */
export async function AppHeader({ user, active }: { user: CurrentUser; active: "solve" | "quiz" | "ask" | "account" }) {
  const quota = await quotaSummary(user.id);
  const solves = quota.items.find((i) => i.kind === "solves")!;
  const left = solves.limit === null ? null : Math.max(solves.limit - solves.used, 0);

  return (
    <header className="mb-8">
      <div className="flex h-12 items-center gap-3">
        <Link href="/" className="display whitespace-nowrap text-[1.375rem]">
          Gia sư <span className="text-signal">Toán</span>
        </Link>
        <span className="flex-1" />
        <Link
          href="/tai-khoan"
          title={`Gói ${PLAN_NAME[quota.plan]}`}
          className={`tag whitespace-nowrap bg-paper ${left === 0 ? "border-bad text-bad" : ""}`}
        >
          {left === null ? (
            `Gói ${PLAN_NAME[quota.plan]}`
          ) : (
            <>
              <span className="sr-only">Lượt giải còn lại hôm nay: </span>
              <span aria-hidden className="hidden min-[400px]:inline">Còn </span>
              {left}/{solves.limit} lượt
            </>
          )}
        </Link>
        <Link
          href="/tai-khoan"
          aria-current={active === "account" ? "page" : undefined}
          className={`hidden max-w-[9rem] truncate text-sm font-semibold min-[400px]:block ${active === "account" ? "link" : "hover:underline"}`}
        >
          {user.name || "Tài khoản"}
        </Link>
      </div>
      <nav aria-label="Chính" className="grid grid-cols-3 border-2 border-ink bg-paper">
        {TABS.map(([href, label, key]) => {
          const on = active === key;
          return (
            <Link
              key={key}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`relative flex h-12 items-center justify-center text-sm font-semibold [&:not(:first-child)]:border-l-2 [&:not(:first-child)]:border-ink ${
                on ? "bg-ink text-paper" : "hover:bg-wash"
              }`}
            >
              {label}
              {on && <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-signal" />}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
