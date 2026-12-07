import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { hasLiveConsentRequest } from "@/lib/account/consent";
import { consentPending } from "@/lib/account/profile";
import { PLAN_NAME } from "@/lib/billing/plans";
import { quotaSummary } from "@/lib/billing/quota";
import { requirePageUser } from "@/lib/session";
import { SignOutButton } from "@/components/sign-out-button";
import { ResendConsent } from "./resend-consent";

export default function AccountPage() {
  return (
    <AppShell active="account">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Account />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function Account() {
  const user = await requirePageUser();
  const quota = await quotaSummary(user.id);
  const p = user.profile!;
  const pending = consentPending(p);
  const sent = pending && (await hasLiveConsentRequest(user.id, p.parentEmail));

  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <h1 className="display text-[2.25rem] sm:text-5xl">Tài khoản</h1>
        <SignOutButton />
      </div>

      <section aria-labelledby="plan" className="panel mb-6">
        <h2 id="plan" className="display flex h-12 items-center border-b-2 border-ink px-3 text-lg">
          Gói {PLAN_NAME[quota.plan]} · hôm nay
        </h2>
        <table className="w-full text-sm">
          <tbody>
            {quota.items.map((i) => {
              const full = i.limit !== null && i.used >= i.limit;
              return (
                <tr key={i.kind} className="border-b-2 border-rule last:border-b-0">
                  <th scope="row" className="px-3 py-3 text-left font-normal">
                    {i.label[0].toUpperCase() + i.label.slice(1)}
                  </th>
                  <td className={`px-3 py-3 text-right font-semibold ${full ? "text-bad" : ""}`}>
                    {i.limit === null ? `${i.used} · không giới hạn` : `${i.used}/${i.limit}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t-2 border-ink bg-wash px-3 py-2 text-xs text-ink-soft">
          Lượt dùng đặt lại lúc 0 giờ (giờ Việt Nam).
          {quota.plan === "free" && " Gói Premium chưa mở bán trực tuyến; liên hệ quản trị viên để nâng cấp."}
        </p>
      </section>

      <section aria-labelledby="profile" className="panel mb-6">
        <div className="flex h-12 items-center justify-between border-b-2 border-ink px-3">
          <h2 id="profile" className="display text-lg">
            Hồ sơ học tập
          </h2>
          <Link href="/bat-dau" className="link text-sm">
            Sửa
          </Link>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 px-3 py-3 text-sm">
          <dt className="text-ink-soft">Email</dt>
          <dd className="min-w-0 break-all">{user.email}</dd>
          <dt className="text-ink-soft">Lớp</dt>
          <dd>{p.grade}</dd>
          <dt className="text-ink-soft">Năm sinh</dt>
          <dd>{p.birthYear ?? "—"}</dd>
          <dt className="text-ink-soft">Xưng hô</dt>
          <dd>{p.addressForm === "thay-em" ? "thầy/cô – em" : "mình – bạn"}</dd>
        </dl>
      </section>

      {p.parentEmail && (
        <section aria-labelledby="parent" className="panel mb-6">
          <h2 id="parent" className="display flex h-12 items-center border-b-2 border-ink px-3 text-lg">
            Phụ huynh
          </h2>
          <div className="flex flex-col gap-3 px-3 py-3">
            <p className="text-sm">
              <span className="break-all">{p.parentEmail}</span> ·{" "}
              {p.parentConsentAt ? (
                <span className="font-semibold text-ok">
                  đã đồng ý ngày {p.parentConsentAt.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
                </span>
              ) : (
                <span className="font-semibold text-warn">{sent ? "chưa xác nhận" : "chưa gửi được email"}</span>
              )}
            </p>
            {pending && <ResendConsent />}
          </div>
        </section>
      )}
    </>
  );
}
