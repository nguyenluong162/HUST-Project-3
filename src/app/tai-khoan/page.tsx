import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { consentPending } from "@/lib/account/profile";
import { PLAN_NAME } from "@/lib/billing/plans";
import { quotaSummary } from "@/lib/billing/quota";
import { requirePageUser } from "@/lib/session";
import { ResendConsent } from "./resend-consent";

export default function AccountPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const user = await requirePageUser();
  const quota = await quotaSummary(user.id);
  const p = user.profile!;
  const pending = consentPending(p);

  return (
    <>
      <AppHeader user={user} active="account" />
      <h1 className="mb-4 text-xl font-semibold">Tài khoản</h1>

      <section aria-labelledby="plan" className="mb-6">
        <h2 id="plan" className="mb-2 text-sm font-semibold">
          Gói {PLAN_NAME[quota.plan]} · hôm nay
        </h2>
        <table className="w-full text-sm">
          <tbody>
            {quota.items.map((i) => (
              <tr key={i.kind} className="border-b border-line">
                <th scope="row" className="py-2 text-left font-normal text-muted">
                  {i.label[0].toUpperCase() + i.label.slice(1)}
                </th>
                <td className="py-2 text-right tabular-nums">
                  {i.limit === null ? `${i.used} · không giới hạn` : `${i.used}/${i.limit}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">
          Lượt dùng đặt lại lúc 0 giờ (giờ Việt Nam).
          {quota.plan === "free" && " Gói Premium chưa mở bán trực tuyến; liên hệ quản trị viên để nâng cấp."}
        </p>
      </section>

      <section aria-labelledby="profile" className="mb-6">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 id="profile" className="text-sm font-semibold">
            Hồ sơ học tập
          </h2>
          <Link href="/bat-dau" className="text-sm text-accent underline-offset-4 hover:underline">
            Sửa
          </Link>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
          <dt className="text-muted">Email</dt>
          <dd>{user.email}</dd>
          <dt className="text-muted">Lớp</dt>
          <dd>{p.grade}</dd>
          <dt className="text-muted">Năm sinh</dt>
          <dd>{p.birthYear ?? "—"}</dd>
          <dt className="text-muted">Xưng hô</dt>
          <dd>{p.addressForm === "thay-em" ? "thầy/cô – em" : "mình – bạn"}</dd>
        </dl>
      </section>

      {p.parentEmail && (
        <section aria-labelledby="parent" className="mb-6">
          <h2 id="parent" className="mb-2 text-sm font-semibold">
            Phụ huynh
          </h2>
          <p className="mb-3 text-sm">
            {p.parentEmail} ·{" "}
            {p.parentConsentAt
              ? `đã đồng ý ngày ${p.parentConsentAt.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`
              : "chưa xác nhận"}
          </p>
          {pending && <ResendConsent />}
        </section>
      )}
    </>
  );
}

