import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { TutorChat } from "@/components/tutor-chat";
import { consentPending } from "@/lib/account/profile";
import { requirePageUser } from "@/lib/session";

export default function AskPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <Ask />
      </Suspense>
    </main>
  );
}

async function Ask() {
  const user = await requirePageUser();
  return (
    <>
      <AppHeader user={user} active="ask" />
      <p className="mb-4 text-sm text-muted">Hỏi bất kỳ kiến thức Toán nào bạn chưa hiểu.</p>
      <TutorChat defaultGrade={user.profile!.grade} imageAllowed={!consentPending(user.profile)} />
    </>
  );
}
