import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { TutorChat } from "@/components/tutor-chat";
import { consentPending } from "@/lib/account/profile";
import { requirePageUser } from "@/lib/session";

export default function AskPage() {
  return (
    <AppShell active="ask">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Ask />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function Ask() {
  const user = await requirePageUser();
  return (
    <>
      <h1 className="display text-[2.25rem] sm:text-5xl">Hỏi đáp</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">Hỏi bất kỳ kiến thức Toán nào bạn chưa hiểu.</p>
      <TutorChat defaultGrade={user.profile!.grade} imageAllowed={!consentPending(user.profile)} />
    </>
  );
}
