import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { PLAN_NAME } from "@/lib/billing/plans";
import { getCurrentUser } from "@/lib/session";
import { sidebarData } from "@/lib/sidebar";
import { plainProblem } from "@/lib/solve/plain";
import type { RecentSessionView } from "@/lib/solve/service";
import { ShellFrame, type NavKey } from "./shell-frame";
import { NavIcon } from "./nav-icons";
import { SidebarGroup } from "./sidebar-group";

/** Khung cho mọi trang của người đã đăng nhập: thanh bên + nội dung trang. */
export function AppShell({ active, children }: { active: NavKey; children: ReactNode }) {
  return (
    <ShellFrame
      active={active}
      sidebar={
        <Suspense fallback={<div className="flex-1" />}>
          <SidebarBody active={active} />
        </Suspense>
      }
      quotaTag={
        <Suspense fallback={null}>
          <QuotaTag />
        </Suspense>
      }
      quotaShort={
        <Suspense fallback={null}>
          <QuotaShort />
        </Suspense>
      }
    >
      {children}
    </ShellFrame>
  );
}

async function loadData() {
  const user = await getCurrentUser();
  if (!user?.profile) return null;
  return { user, data: await sidebarData(user.id) };
}

async function QuotaTag() {
  const r = await loadData();
  if (!r) return null;
  const { plan, solves } = r.data;
  return (
    <Link href="/tai-khoan" className={`tag whitespace-nowrap bg-paper ${solves.left === 0 ? "border-bad text-bad" : ""}`}>
      {solves.left === null ? (
        `Gói ${PLAN_NAME[plan]}`
      ) : (
        <>
          <span className="sr-only">Lượt giải còn lại hôm nay: </span>
          <span aria-hidden className="hidden min-[400px]:inline">Còn </span>
          {solves.left}/{solves.limit} lượt
        </>
      )}
    </Link>
  );
}

async function QuotaShort() {
  const r = await loadData();
  if (!r) return null;
  const { plan, solves } = r.data;
  return (
    <Link href="/tai-khoan" title="Lượt giải còn lại hôm nay" className={solves.left === 0 ? "text-bad" : ""}>
      {solves.left === null ? PLAN_NAME[plan] : `${solves.left}/${solves.limit}`}
      {solves.left !== null && <span className="sr-only"> lượt giải còn lại hôm nay</span>}
    </Link>
  );
}

const SOLVE_MARK: Record<RecentSessionView["status"], { cls: string; label: string }> = {
  open: { cls: "border-ink", label: "đang giải" },
  solved: { cls: "border-signal bg-signal", label: "tự giải xong" },
  revealed: { cls: "border-ink bg-ink", label: "đã xem lời giải" },
  abandoned: { cls: "border-rule", label: "bỏ dở" },
};

async function SidebarBody({ active }: { active: NavKey }) {
  const r = await loadData();
  if (!r) return <div className="flex-1" />;
  const { user, data } = r;
  const { solves } = data;

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <SidebarGroup storeKey="solves" title="Bài giải gần đây">
          <RecentList empty="Chưa có bài nào.">
            {data.recentSolves.map((s) => {
              const m = SOLVE_MARK[s.status];
              return (
                <RecentItem key={s.id} href={`/giai/${s.id}`} markCls={m.cls} markLabel={m.label}>
                  {plainProblem(s.problemText)}
                </RecentItem>
              );
            })}
          </RecentList>
          <div className="px-3 pt-3">
            <Link href="/bai-giai" className="btn btn-sm w-full">
              Xem tất cả bài giải
            </Link>
          </div>
        </SidebarGroup>
        <SidebarGroup storeKey="quizzes" title="Trắc nghiệm gần đây">
          <RecentList empty="Chưa có đề nào.">
            {data.recentQuizzes.map((q) => (
              <RecentItem
                key={q.id}
                href={`/trac-nghiem/${q.id}`}
                markCls={q.done ? "border-ink bg-ink" : "border-ink"}
                markLabel={q.done ? "đã làm" : "chưa làm"}
              >
                {q.topic} · lớp {q.grade}
              </RecentItem>
            ))}
          </RecentList>
          <div className="grid grid-cols-2 px-3 pt-3">
            <Link href="/trac-nghiem" className="btn btn-sm">
              Xem tất cả
            </Link>
            <Link href="/trac-nghiem/tao" className="btn btn-sm btn-ink -ml-0.5">
              Tạo đề
            </Link>
          </div>
        </SidebarGroup>
        <SidebarGroup storeKey="chats" title="Hỏi đáp gần đây">
          <RecentList empty="Chưa có cuộc hỏi đáp nào.">
            {data.recentChats.map((c) => (
              <RecentItem key={c.id} href={`/hoi-dap/${c.id}`} markCls="border-ink" markLabel="hỏi đáp">
                {c.title}
              </RecentItem>
            ))}
          </RecentList>
          <div className="grid grid-cols-2 px-3 pt-3">
            <Link href="/hoi-dap/lich-su" className="btn btn-sm">
              Lịch sử
            </Link>
            <Link href="/hoi-dap" className="btn btn-sm btn-ink -ml-0.5">
              Hỏi mới
            </Link>
          </div>
        </SidebarGroup>
      </div>

      <div className="flex-none border-t-2 border-ink">
        <div className="p-3">
          <div className="mb-1.5 flex justify-between text-[0.8125rem] font-semibold">
            <span>Lượt giải hôm nay</span>
            <span className={solves.left === 0 ? "text-bad" : ""}>
              {solves.left === null ? "Không giới hạn" : `Còn ${solves.left}/${solves.limit}`}
            </span>
          </div>
          {solves.limit !== null && <QuotaMeter used={solves.used} limit={solves.limit} />}
        </div>
        {user.role === "admin" && (
          <Link
            href="/quan-tri"
            aria-current={active === "admin" ? "page" : undefined}
            className={`relative flex h-12 items-center gap-2.5 border-t-2 border-rule px-3 text-sm font-semibold ${
              active === "admin" ? "bg-ink text-paper" : "hover:bg-wash"
            }`}
          >
            {active === "admin" && <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-signal" />}
            <NavIcon name="admin" />
            Quản trị
          </Link>
        )}
        <Link
          href="/tai-khoan"
          aria-current={active === "account" ? "page" : undefined}
          className={`relative flex h-12 items-center gap-2.5 border-t-2 border-rule px-3 text-sm font-semibold ${
            active === "account" ? "bg-ink text-paper" : "hover:bg-wash"
          }`}
        >
          {active === "account" && <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-signal" />}
          <span aria-hidden className="display grid size-7 flex-none place-items-center border-2 border-current text-xs">
            {(user.name || user.email).trim()[0]?.toUpperCase()}
          </span>
          <span className="min-w-0 flex-1 truncate">{user.name || "Tài khoản"}</span>
          <span className="tag border-current px-1.5 py-0 text-[0.6875rem]">{PLAN_NAME[data.plan]}</span>
        </Link>
      </div>
    </>
  );
}

/** Thước lượt: mỗi lượt một ô khi hạn mức nhỏ, thanh liền khi lớn. */
function QuotaMeter({ used, limit }: { used: number; limit: number }) {
  const n = Math.min(used, limit);
  if (limit > 10) {
    return (
      <div aria-hidden className="h-3 border-[1.5px] border-ink">
        <div className={`h-full ${n >= limit ? "bg-bad" : "bg-ink"}`} style={{ width: `${(n / limit) * 100}%` }} />
      </div>
    );
  }
  return (
    <div aria-hidden className="grid h-3 border-[1.5px] border-ink" style={{ gridTemplateColumns: `repeat(${limit}, 1fr)` }}>
      {Array.from({ length: limit }, (_, i) => (
        <span key={i} className={`[&:not(:first-child)]:border-l-[1.5px] [&:not(:first-child)]:border-ink ${i < n ? (n >= limit ? "bg-bad" : "bg-ink") : ""}`} />
      ))}
    </div>
  );
}

function RecentList({ empty, children }: { empty: string; children: ReactNode[] }) {
  return children.length === 0 ? (
    <p className="mx-3 border-2 border-dashed border-rule px-3 py-2 text-xs text-ink-soft">{empty}</p>
  ) : (
    <ul className="border-b-2 border-rule">{children}</ul>
  );
}

function RecentItem({ href, markCls, markLabel, children }: { href: string; markCls: string; markLabel: string; children: ReactNode }) {
  return (
    <li className="border-t-2 border-rule">
      <Link href={href} className="flex h-12 items-center gap-2.5 px-3 text-sm hover:bg-wash">
        <span aria-hidden className={`size-3 flex-none border-[1.5px] ${markCls}`} />
        <span className="min-w-0 flex-1 truncate">{children}</span>
        <span className="sr-only">, {markLabel}</span>
      </Link>
    </li>
  );
}
