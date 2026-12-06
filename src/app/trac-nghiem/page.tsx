import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { DIFFICULTY_LABEL } from "@/lib/ai/prompts";
import { listQuizzes } from "@/lib/quiz/service";
import { requirePageUser } from "@/lib/session";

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
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="display text-[2.25rem] sm:text-5xl">Trắc nghiệm</h1>
          <p className="mt-2 text-[0.9375rem] text-ink-soft">Các đề bạn đã tạo và điểm cao nhất.</p>
        </div>
        <Link href="/trac-nghiem/tao" className="btn btn-primary">
          Tạo đề
        </Link>
      </div>

      <section aria-labelledby="my-quizzes">
        <h2 id="my-quizzes" className="sr-only">
          Đề của bạn
        </h2>
        {quizzes.length === 0 ? (
          <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">Chưa có đề nào. <Link href="/trac-nghiem/tao" className="link">Tạo đề đầu tiên</Link>.</p>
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
