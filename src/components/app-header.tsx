import Link from "next/link";
import { quotaSummary } from "@/lib/billing/quota";
import { PLAN_NAME } from "@/lib/billing/plans";
import type { CurrentUser } from "@/lib/session";
import { SignOutButton } from "./sign-out-button";

/** Đầu trang cho người đã đăng nhập: điều hướng, số lượt giải còn lại, tài khoản. */
export async function AppHeader({ user, active }: { user: CurrentUser; active: "solve" | "quiz" | "ask" | "account" }) {
  const quota = await quotaSummary(user.id);
  const solves = quota.items.find((i) => i.kind === "solves")!;
  const left = solves.limit === null ? null : Math.max(solves.limit - solves.used, 0);

  const link = (href: string, label: string, key: typeof active) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={active === key ? "font-semibold text-foreground" : "text-muted hover:text-foreground"}
    >
      {label}
    </Link>
  );

  return (
    <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line pb-3 text-sm">
      <Link href="/" className="text-base font-semibold">
        Gia sư Toán
      </Link>
      <nav aria-label="Chính" className="flex gap-4">
        {link("/", "Giải bài", "solve")}
        {link("/trac-nghiem", "Trắc nghiệm", "quiz")}
        {link("/hoi-dap", "Hỏi đáp", "ask")}
      </nav>
      <span className="flex-1" />
      <Link
        href="/tai-khoan"
        className="rounded-full bg-accent-soft px-3 py-1 text-xs"
        title={`Gói ${PLAN_NAME[quota.plan]}`}
      >
        {left === null ? `Gói ${PLAN_NAME[quota.plan]}` : `Còn ${left}/${solves.limit} lượt giải hôm nay`}
      </Link>
      {link("/tai-khoan", user.name || "Tài khoản", "account")}
      <SignOutButton />
    </header>
  );
}
