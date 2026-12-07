import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { ConsentBanner } from "@/components/consent-banner";
import { hasLiveConsentRequest } from "@/lib/account/consent";
import { consentPending } from "@/lib/account/profile";
import { requirePageUser } from "@/lib/session";
import { SolveStart } from "./solve-start";

export default function Home() {
  return (
    <AppShell active="solve">
      <main className="page flex flex-1 flex-col pt-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <HomeContent />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function HomeContent() {
  const user = await requirePageUser();
  const pending = consentPending(user.profile);
  const parentEmail = user.profile!.parentEmail;
  const sent = pending && (await hasLiveConsentRequest(user.id, parentEmail));
  return (
    <>
      {pending && <ConsentBanner parentEmail={parentEmail} sent={sent} />}
      {/* Lời chào và khung đề dồn xuống đáy, trong tầm ngón cái */}
      <span className="flex-1" />
      <h1 className="display text-[3rem] sm:text-[4.5rem]">
        Xin chào <span className="text-signal">{givenName(user.name)}</span>!
      </h1>
      <p className="mb-6 mt-3 max-w-md text-[0.9375rem] text-ink-soft">
        Chụp hoặc gõ đề. Mình gợi ý từng bước để bạn tự giải, bí quá mới xem lời giải.
      </p>
      <div className="sticky bottom-[var(--dock,0px)] pb-4 sm:pb-6">
        <SolveStart defaultGrade={user.profile!.grade} imageAllowed={!pending} />
      </div>
    </>
  );
}

/** Tên gọi: chữ cuối của họ tên ("Nguyễn Văn Lương" → "Lương"); chưa có tên thì "bạn". */
function givenName(full: string) {
  return full.trim().split(/\s+/).pop() || "bạn";
}
