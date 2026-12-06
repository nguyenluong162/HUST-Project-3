import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { DIFFICULTY_LABEL } from "@/lib/ai/prompts";
import { listQuizzes } from "@/lib/quiz/service";
import { requirePageUser } from "@/lib/session";
import { QuizCreator } from "./quiz-creator";

export default function QuizPage() {
  return (
    <AppShell active="quiz">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content />
        </Suspense>
      </main>
    </AppShell>
  );
}

const fmtScore = (n: number) => n.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

async function Content() {
  const user = await requirePageUser();
  const quizzes = await listQuizzes(user.id);
  return (
    <>
      <h1 className="display text-[2.25rem] sm:text-5xl">Trắc nghiệm</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">Chọn chủ đề, gia sư soạn đề và kiểm tra lại từng đáp án trước khi giao.</p>
      <QuizCreator defaultGrade={user.profile!.grade} />

      <section aria-labelledby="my-quizzes" className="mt-10">
        <h2 id="my-quizzes" className="display mb-3 text-2xl">
          Đề của bạn
        </h2>
        {quizzes.length === 0 ? (
          <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">Chưa có đề nào. Chọn chủ đề ở trên để tạo đề đầu tiên.</p>
        ) : (
          <ul className="panel flex flex-col">
            {quizzes.map((q) => (
              <li key={q.id} className="[&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
                <Link href={`/trac-nghiem/${q.id}`} className="flex min-h-14 items-center gap-3 px-3 py-3 hover:bg-wash">
                  <span className="flex-1">
                    <span className="block font-semibold">{q.topic}</span>
                    <span className="text-xs text-ink-soft">
                      Lớp {q.grade} · {DIFFICULTY_LABEL[q.difficulty]} · {q.questionCount} câu
                      {q.attempts > 0 && ` · đã làm ${q.attempts} lần`}
                    </span>
                  </span>
                  <span className="text-sm font-bold">
                    {q.bestScore === null ? <span className="tag border-rule font-semibold text-ink-soft">Chưa làm</span> : `${fmtScore(q.bestScore)} điểm`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
