import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { ConsentBanner } from "@/components/consent-banner";
import { consentPending } from "@/lib/account/profile";
import { requirePageUser } from "@/lib/session";
import { SolveStart } from "./solve-start";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <HomeContent />
      </Suspense>
    </main>
  );
}

async function HomeContent() {
  const user = await requirePageUser();
  const pending = consentPending(user.profile);
  return (
    <>
      <AppHeader user={user} active="solve" />
      {pending && <ConsentBanner parentEmail={user.profile!.parentEmail} />}
      <p className="mb-5 text-sm text-muted">Chụp hoặc nhập đề, mình sẽ gợi ý từng bước để bạn tự giải.</p>
      <SolveStart defaultGrade={user.profile!.grade} imageAllowed={!pending} />
    </>
  );
}
