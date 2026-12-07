import { generateId } from "ai";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { TutorChat } from "@/components/tutor-chat";
import { consentPending } from "@/lib/account/profile";
import { requirePageUser } from "@/lib/session";

/** Hỏi đáp mới. Mã hội thoại sinh sẵn ở đây; hội thoại chỉ được lưu khi gửi câu hỏi đầu tiên. */
export default function AskPage() {
  return (
    <AppShell active="ask">
      <main className="page flex flex-1 flex-col pt-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Ask />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function Ask() {
  const user = await requirePageUser();
  await connection(); // mã mới cho mỗi lần mở trang, không prefetch
  const id = generateId();
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <h1 className="display text-[2.25rem] sm:text-5xl">Hỏi đáp</h1>
        <Link href="/hoi-dap/lich-su" className="btn btn-sm">
          Lịch sử
        </Link>
      </div>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">Hỏi bất kỳ kiến thức Toán nào bạn chưa hiểu.</p>
      <TutorChat key={id} conversationId={id} defaultGrade={user.profile!.grade} imageAllowed={!consentPending(user.profile)} />
    </>
  );
}
