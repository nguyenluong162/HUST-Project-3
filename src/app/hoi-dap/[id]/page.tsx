import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { TutorChat } from "@/components/tutor-chat";
import { consentPending } from "@/lib/account/profile";
import { getConversation } from "@/lib/chat/service";
import { requirePageUser } from "@/lib/session";

/** Mở lại một cuộc hỏi đáp đã lưu và hỏi tiếp (FR-CHAT-03). */
export default function ConversationPage({ params }: PageProps<"/hoi-dap/[id]">) {
  return (
    <AppShell active="ask">
      <main className="page flex flex-1 flex-col pt-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang mở…</p>}>
          <Conversation params={params} />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function Conversation({ params }: { params: PageProps<"/hoi-dap/[id]">["params"] }) {
  const { id } = await params;
  const user = await requirePageUser();
  const c = await getConversation(user.id, id);
  if (!c) notFound();
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <h1 className="display min-w-0 text-2xl sm:text-4xl">{c.title}</h1>
        <div className="flex flex-none">
          <Link href="/hoi-dap/lich-su" className="btn btn-sm">
            Lịch sử
          </Link>
          <Link href="/hoi-dap" className="btn btn-sm btn-ink -ml-0.5">
            Hỏi mới
          </Link>
        </div>
      </div>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">Hỏi tiếp, gia sư nhớ các câu trước trong cuộc này.</p>
      <TutorChat
        key={c.id}
        conversationId={c.id}
        initialMessages={c.messages}
        defaultGrade={c.grade ?? user.profile!.grade}
        imageAllowed={!consentPending(user.profile)}
      />
    </>
  );
}
