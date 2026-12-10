import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { requireAdminPage } from "@/lib/admin/guard";
import { getQuestionForReview } from "@/lib/admin/review";
import { questionReviewAction } from "../../actions";
import { QuestionActions, QuestionEditForm } from "../../controls";
import { REVIEW_STATUS } from "../../question-view";
import { QUESTIONS_BASE, time, UserLink } from "../../ui";

export const metadata: Metadata = { title: "Sửa câu hỏi – Quản trị", robots: { index: false } };

/** Sửa một câu trắc nghiệm bị báo sai (C3). */
export default function EditQuestionPage({ params }: PageProps<"/quan-tri/phan-hoi/cau-hoi/[id]">) {
  return (
    <AppShell active="admin">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content params={params} />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function Content({ params }: { params: PageProps<"/quan-tri/phan-hoi/cau-hoi/[id]">["params"] }) {
  await requireAdminPage();
  const { id } = await params;
  const q = await getQuestionForReview(id);
  if (!q) notFound();
  const action = questionReviewAction.bind(null, q.id);

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href={QUESTIONS_BASE} className="link">
          ← Câu bị báo sai
        </Link>
      </p>
      <h1 className="display text-[2rem] sm:text-[2.75rem]">Sửa câu hỏi</h1>
      <p className="mb-6 mt-2 flex flex-wrap gap-x-2 text-sm text-ink-soft">
        <span>
          Lớp {q.quiz.grade} · {q.quiz.topicLabel}
        </span>
        <span>· Đề của</span>
        <UserLink id={q.quiz.user.id} email={q.quiz.user.email} />
        <span>· {q.quiz._count.attempts} lần nộp</span>
        {q.reviewStatus && (
          <span>
            · {REVIEW_STATUS[q.reviewStatus] ?? q.reviewStatus}
            {q.reviewedAt && ` ${time(q.reviewedAt)}`}
          </span>
        )}
      </p>

      {q.reported && (
        <p className="mb-6 border-l-4 border-signal bg-signal-wash px-3 py-2 text-sm">
          <span className="font-semibold">Lý do báo: </span>
          {q.reportReason || <span className="text-ink-soft">(không ghi)</span>}
        </p>
      )}

      <section className="panel mb-4 px-3 py-4 sm:px-5">
        <QuestionEditForm
          initial={{ stem: q.stem, options: q.options, answerIndex: q.answerIndex, explanation: q.explanation }}
          action={action}
        />
      </section>

      <section className="panel flex flex-col gap-2 px-3 py-3 sm:px-5">
        <h2 className="text-sm font-semibold">{q.hiddenAt ? "Câu đang bị gỡ khỏi đề" : "Không sửa được?"}</h2>
        <QuestionActions hidden={Boolean(q.hiddenAt)} pending={q.reported && !q.reviewStatus} action={action} />
      </section>
    </>
  );
}
