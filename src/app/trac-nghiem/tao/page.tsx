import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { DIFFICULTY_LABEL, type Difficulty } from "@/lib/ai/prompts";
import { listTopics } from "@/lib/curriculum/service";
import { requirePageUser } from "@/lib/session";
import { QuizCreator } from "../quiz-creator";

/** ?bai=<mã bài>&do-kho=de|trung-binh|kho (từ trang Tiến độ, gợi ý ở trang chủ): chọn sẵn bài và độ khó. */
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
  // Đề luôn theo lớp trong hồ sơ; chỉ đưa bài của lớp đó, ?bai= của lớp khác thì bỏ qua
  const grade = user.profile!.grade;
  const topics = await listTopics([grade]);
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const initial = topics.find((t) => t.id === first(params.bai));
  const doKho = first(params["do-kho"]);
  const difficulty = doKho && doKho in DIFFICULTY_LABEL ? (doKho as Difficulty) : undefined;
  return (
    <>
      <Link href="/trac-nghiem" className="link mb-4 self-start text-sm">
        ← Đề của bạn
      </Link>
      <h1 className="display text-[2.25rem] sm:text-5xl">Tạo đề</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">Chọn chủ đề, gia sư soạn đề và kiểm tra lại từng đáp án trước khi giao.</p>
      <QuizCreator key={`${initial?.id ?? ""}-${difficulty ?? ""}`} grade={grade} initialTopic={initial} initialDifficulty={difficulty} topics={topics} />
    </>
  );
}
