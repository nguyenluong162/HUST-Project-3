import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { DIFFICULTY_LABEL } from "@/lib/ai/prompts";
import { listQuizzes } from "@/lib/quiz/service";
import { requirePageUser } from "@/lib/session";
import { QuizCreator } from "./quiz-creator";

export default function QuizPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <Content />
      </Suspense>
    </main>
  );
}

const fmtScore = (n: number) => n.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

async function Content() {
  const user = await requirePageUser();
  const quizzes = await listQuizzes(user.id);
  return (
    <>
      <AppHeader user={user} active="quiz" />
      <h1 className="mb-1 text-xl font-semibold">Trắc nghiệm</h1>
      <p className="mb-5 text-sm text-muted">Chọn chủ đề, gia sư soạn đề và kiểm tra lại từng đáp án trước khi giao.</p>
      <QuizCreator defaultGrade={user.profile!.grade} />

      <section aria-labelledby="my-quizzes" className="mt-10">
        <h2 id="my-quizzes" className="mb-3 text-sm font-semibold">
          Đề của bạn
        </h2>
        {quizzes.length === 0 ? (
          <p className="text-sm text-muted">Chưa có đề nào.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line border-y border-line">
            {quizzes.map((q) => (
              <li key={q.id}>
                <Link href={`/trac-nghiem/${q.id}`} className="flex items-baseline gap-3 py-3 hover:bg-accent-soft/50">
                  <span className="flex-1">
                    <span className="block font-medium">{q.topic}</span>
                    <span className="text-xs text-muted">
                      Lớp {q.grade} · {DIFFICULTY_LABEL[q.difficulty]} · {q.questionCount} câu
                      {q.attempts > 0 && ` · đã làm ${q.attempts} lần`}
                    </span>
                  </span>
                  <span className="text-sm tabular-nums">
                    {q.bestScore === null ? <span className="text-muted">Chưa làm</span> : `${fmtScore(q.bestScore)} điểm`}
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
