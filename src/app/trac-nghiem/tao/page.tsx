import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { listTopics } from "@/lib/curriculum/service";
import { requirePageUser } from "@/lib/session";
import { QuizCreator } from "../quiz-creator";

/** ?bai=<mã bài> (từ trang Tiến độ): chọn sẵn bài đó. */
export default function CreateQuizPage({ searchParams }: PageProps<"/trac-nghiem/tao">) {
  return (
    <AppShell active="quiz">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/trac-nghiem/tao">["searchParams"] }) {
  const user = await requirePageUser();
  const topics = await listTopics();
  const bai = (await searchParams).bai;
  const initial = topics.find((t) => t.id === (Array.isArray(bai) ? bai[0] : bai));
  return (
    <>
      <Link href="/trac-nghiem" className="link mb-4 self-start text-sm">
        ← Đề của bạn
      </Link>
      <h1 className="display text-[2.25rem] sm:text-5xl">Tạo đề</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">Chọn chủ đề, gia sư soạn đề và kiểm tra lại từng đáp án trước khi giao.</p>
      <QuizCreator key={initial?.id} defaultGrade={initial?.grade ?? user.profile!.grade} initialTopic={initial} topics={topics} />
    </>
  );
}
