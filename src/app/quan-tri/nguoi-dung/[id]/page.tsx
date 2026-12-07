import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireAdminPage } from "@/lib/admin/guard";
import { getUserDetail, ROLE_LABEL, type UserDetail } from "@/lib/admin/users";
import { PLAN_NAME } from "@/lib/billing/plans";
import { lockAction, planAction, roleAction } from "../actions";
import { LockForm, PlanForm, RoleForm } from "./user-actions";

export const metadata: Metadata = { title: "Người dùng – Quản trị", robots: { index: false } };

/** Chi tiết một người dùng (C2): thông tin, gói, hoạt động, thao tác quản trị và nhật ký. */
export default function AdminUserPage({ params }: PageProps<"/quan-tri/nguoi-dung/[id]">) {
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

const vn = { timeZone: "Asia/Ho_Chi_Minh" } as const;
const day = (d: Date) => d.toLocaleDateString("vi-VN", vn);
const time = (d: Date) => d.toLocaleString("vi-VN", { ...vn, dateStyle: "short", timeStyle: "short" });

async function Content({ params }: { params: PageProps<"/quan-tri/nguoi-dung/[id]">["params"] }) {
  const admin = await requireAdminPage();
  const { id } = await params;
  const u = await getUserDetail(id);
  if (!u) notFound();
  const self = admin.id === u.id;
  const activeSub = u.subscriptions.find((s) => s.plan === "premium" && s.startsAt <= new Date() && (!s.endsAt || s.endsAt > new Date()));

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/quan-tri/nguoi-dung" className="link">
          ← Người dùng
        </Link>
      </p>
      <div className="mb-6 flex flex-wrap items-end gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h1 className="display break-words text-[2rem] sm:text-[2.75rem]">{u.name || "(chưa đặt tên)"}</h1>
          <p className="mt-1 break-all text-[0.9375rem] text-ink-soft">{u.email}</p>
        </div>
        <div className="flex flex-wrap gap-2 pb-1">
          {u.lockedAt && <span className="tag border-bad text-bad">Đã khoá</span>}
          <span className="tag">{ROLE_LABEL[u.role]}</span>
          <span className={`tag ${u.plan === "premium" ? "border-signal" : ""}`}>{PLAN_NAME[u.plan]}</span>
        </div>
      </div>

      {u.lockedAt && (
        <div role="status" className="mb-6 border-2 border-bad bg-bad-wash px-4 py-3 text-sm">
          <p className="font-bold">Tài khoản bị khoá từ {time(u.lockedAt)}</p>
          {u.lockReason && <p className="mt-1">Lý do: {u.lockReason}</p>}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Thông tin">
          <Row label="Tạo tài khoản" value={day(u.createdAt)} />
          <Row label="Hoạt động gần nhất" value={u.sessions[0] ? time(u.sessions[0].updatedAt) : "Chưa có phiên"} />
          <Row label="Đăng nhập bằng" value={u.accounts.map((a) => (a.providerId === "credential" ? "Email" : a.providerId)).join(", ") || "–"} />
          <Row label="Lớp" value={u.profile ? String(u.profile.grade) : "Chưa khai hồ sơ"} />
          <Row label="Năm sinh" value={u.profile?.birthYear ? String(u.profile.birthYear) : "–"} />
          {u.profile?.parentEmail && (
            <Row
              label="Phụ huynh"
              value={
                <span className="break-all">
                  {u.profile.parentEmail} ·{" "}
                  {u.profile.parentConsentAt ? (
                    <span className="text-ok">đồng ý {day(u.profile.parentConsentAt)}</span>
                  ) : (
                    <span className="text-warn">chưa đồng ý</span>
                  )}
                </span>
              }
            />
          )}
        </Panel>

        <Panel title="Hoạt động">
          <Row label="Bài đã giải" value={u._count.solveSessions} />
          <Row label="Cuộc hỏi đáp" value={u._count.conversations} />
          <Row label="Đề trắc nghiệm" value={u._count.quizzes} />
          <Row label="Lời gọi AI (7 ngày)" value={u.ai7d.errors ? `${u.ai7d.calls} · ${u.ai7d.errors} lỗi` : u.ai7d.calls} />
          {u.quota.items
            .filter((q) => q.used > 0)
            .map((q) => (
              <Row key={q.kind} label={`Hôm nay: ${q.label}`} value={`${q.used}/${q.limit ?? "∞"}`} />
            ))}
        </Panel>

        <Panel title="Gói dịch vụ">
          <div className="px-3 py-3">
            <p className="mb-3 text-sm">
              {activeSub ? (
                <>
                  Premium {activeSub.endsAt ? `đến ${time(activeSub.endsAt)}` : "không hết hạn"}
                  {activeSub.source === "payment" ? " (thanh toán)" : ""}
                </>
              ) : (
                "Đang dùng gói Free."
              )}
            </p>
            <PlanForm premium={Boolean(activeSub)} action={planAction.bind(null, u.id)} />
          </div>
          {u.subscriptions.length > 0 && (
            <details className="border-t-2 border-rule px-3 py-2 text-sm">
              <summary className="cursor-pointer font-semibold">Lịch sử gói ({u.subscriptions.length})</summary>
              <ul className="mt-2 flex flex-col gap-1 text-ink-soft">
                {u.subscriptions.map((s) => (
                  <li key={s.id}>
                    {PLAN_NAME[s.plan]} · {day(s.startsAt)} → {s.endsAt ? day(s.endsAt) : "không hết hạn"} · {s.source}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Panel>

        <Panel title="Quyền và khoá">
          <div className="flex flex-col gap-5 px-3 py-3">
            {self ? (
              <p className="text-sm text-ink-soft">Đây là tài khoản của bạn: không tự khoá hay đổi vai trò được.</p>
            ) : (
              <>
                <RoleForm
                  role={u.role}
                  roles={Object.entries(ROLE_LABEL) as [string, string][]}
                  action={roleAction.bind(null, u.id)}
                />
                <div className="border-t-2 border-rule pt-4">
                  <LockForm locked={Boolean(u.lockedAt)} action={lockAction.bind(null, u.id)} />
                </div>
              </>
            )}
          </div>
        </Panel>
      </div>

      <History actions={u.adminTargeted} />
    </>
  );
}

const ACTION_TEXT: Record<string, (d: Record<string, unknown>) => string> = {
  lock: (d) => `Khoá tài khoản${d.reason ? `: ${d.reason}` : ""}`,
  unlock: () => "Mở khoá tài khoản",
  plan: (d) =>
    d.plan === "free" ? "Kết thúc Premium" : `Gán Premium ${typeof d.days === "number" ? `${d.days} ngày` : "không hết hạn"}`,
  role: (d) =>
    `Đổi vai trò: ${ROLE_LABEL[d.from as keyof typeof ROLE_LABEL] ?? d.from} → ${ROLE_LABEL[d.to as keyof typeof ROLE_LABEL] ?? d.to}`,
};

function History({ actions }: { actions: UserDetail["adminTargeted"] }) {
  return (
    <section aria-labelledby="history" className="panel mt-4">
      <h2 id="history" className="display flex h-12 items-center border-b-2 border-ink px-3 text-lg">
        Nhật ký quản trị
      </h2>
      {actions.length === 0 ? (
        <p className="px-3 py-3 text-sm text-ink-soft">Chưa có thao tác nào.</p>
      ) : (
        <ol>
          {actions.map((a) => {
            const detail = (a.detail ?? {}) as Record<string, unknown>;
            return (
              <li key={a.id} className="flex flex-wrap gap-x-3 px-3 py-2 text-sm [&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
                <span className="w-32 shrink-0 text-ink-soft">{time(a.createdAt)}</span>
                <span className="min-w-0 flex-1 break-words">{ACTION_TEXT[a.action]?.(detail) ?? a.action}</span>
                <span className="text-ink-soft">{a.admin?.email ?? "(admin đã xoá)"}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel flex flex-col">
      <h2 className="display flex h-12 items-center border-b-2 border-ink px-3 text-lg">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 px-3 py-1.5 [&:not(:first-of-type)]:border-t-2 [&:not(:first-of-type)]:border-rule">
      <span className="text-sm text-ink-soft">{label}</span>
      <span className="text-right text-sm font-semibold">{value}</span>
    </div>
  );
}
