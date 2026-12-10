import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { requireAdminPage } from "@/lib/admin/guard";
import { listReportedQuestions } from "@/lib/admin/review";
import { parseReviewParams } from "@/lib/admin/review-params";
import { questionReviewAction } from "../actions";
import { QuestionActions } from "../controls";
import { QuestionView, REVIEW_STATUS } from "../question-view";
import { Empty, Item, Pager, QUESTIONS_BASE, ReviewHeader, StateTabs, time, UserLink } from "../ui";

export const metadata: Metadata = { title: "Câu bị báo sai – Quản trị", robots: { index: false } };

/** Câu trắc nghiệm bị báo sai (C3, FR-ADMIN-04): gỡ, sửa hoặc bỏ qua. */
export default function ReportedQuestionsPage({ searchParams }: PageProps<"/quan-tri/phan-hoi/cau-hoi">) {
  return (
    <AppShell active="admin">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/quan-tri/phan-hoi/cau-hoi">["searchParams"] }) {
  await requireAdminPage();
  const { state, page } = parseReviewParams(await searchParams);
  const data = await listReportedQuestions(state, page);

  return (
    <>
      <ReviewHeader active="questions" />
      <StateTabs base={QUESTIONS_BASE} state={state} />
      <p className="mb-4 text-xs text-ink-soft">
        Câu bị gỡ không còn trong lần làm bài mới, không tính điểm, và không được ra lại trong đề mới cùng lớp. Gỡ hay sửa
        câu đều chấm lại các bài đã nộp.
      </p>
      {data.items.length === 0 ? (
        <Empty>{state === "" ? "Không có câu nào đang chờ xem." : "Chưa xử lý câu nào."}</Empty>
      ) : (
        <ol className="flex flex-col gap-4">
          {data.items.map((q) => (
            <Item
              key={q.id}
              head={
                <>
                  {q.reviewStatus && (
                    <span className={`tag ${q.reviewStatus === "hidden" ? "border-bad text-bad" : ""}`}>
                      {REVIEW_STATUS[q.reviewStatus] ?? q.reviewStatus}
                    </span>
                  )}
                  <span className="font-semibold">Lớp {q.quiz.grade}</span>
                  <span className="min-w-0 truncate text-ink-soft">· {q.quiz.topicLabel}</span>
                  <span className="ml-auto flex flex-wrap gap-x-2 text-ink-soft">
                    <UserLink id={q.quiz.user.id} email={q.quiz.user.email} />
                    <span>· {q.quiz._count.attempts} lần nộp</span>
                  </span>
                </>
              }
              foot={
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`${QUESTIONS_BASE}/${q.id}`} className="btn btn-sm btn-ink">
                    Sửa câu
                  </Link>
                  <QuestionActions
                    hidden={Boolean(q.hiddenAt)}
                    pending={!q.reviewStatus}
                    action={questionReviewAction.bind(null, q.id)}
                  />
                  {q.reviewedAt && (
                    <span className="ml-auto text-xs text-ink-soft">
                      {time(q.reviewedAt)}
                      {q.reviewedBy && ` · ${q.reviewedBy.email}`}
                    </span>
                  )}
                </div>
              }
            >
              <QuestionView q={q} />
            </Item>
          ))}
        </ol>
      )}
      <Pager base={QUESTIONS_BASE} state={state} page={data.page} pages={data.pages} />
    </>
  );
}
