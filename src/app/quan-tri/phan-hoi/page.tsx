import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { Markdown } from "@/components/markdown";
import { requireAdminPage } from "@/lib/admin/guard";
import { listNegativeFeedback, type FeedbackItem } from "@/lib/admin/review";
import { MESSAGE_KIND_LABEL, parseReviewParams } from "@/lib/admin/review-params";
import { FEEDBACK_REASONS, type FeedbackReason } from "@/lib/feedback/reasons";
import { feedbackReviewedAction } from "./actions";
import { FeedbackReviewButton } from "./controls";
import { Empty, FEEDBACK_BASE, Item, Pager, ReviewHeader, StateTabs, time, UserLink } from "./ui";

export const metadata: Metadata = { title: "Phản hồi – Quản trị", robots: { index: false } };

/** Đánh giá không hữu ích (C3, FR-ADMIN-04): xem nội dung bị đánh giá kèm ngữ cảnh, đánh dấu đã xem. */
export default function FeedbackPage({ searchParams }: PageProps<"/quan-tri/phan-hoi">) {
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

async function Content({ searchParams }: { searchParams: PageProps<"/quan-tri/phan-hoi">["searchParams"] }) {
  await requireAdminPage();
  const { state, page } = parseReviewParams(await searchParams);
  const data = await listNegativeFeedback(state, page);

  return (
    <>
      <ReviewHeader active="feedback" />
      <StateTabs base={FEEDBACK_BASE} state={state} />
      {data.items.length === 0 ? (
        <Empty>{state === "" ? "Không có đánh giá nào đang chờ xem." : "Chưa xử lý đánh giá nào."}</Empty>
      ) : (
        <ol className="flex flex-col gap-4">
          {data.items.map((f) => (
            <FeedbackRow key={f.id} f={f} />
          ))}
        </ol>
      )}
      <Pager base={FEEDBACK_BASE} state={state} page={data.page} pages={data.pages} />
    </>
  );
}

function FeedbackRow({ f }: { f: FeedbackItem }) {
  const reason = f.reason && Object.hasOwn(FEEDBACK_REASONS, f.reason) ? FEEDBACK_REASONS[f.reason as FeedbackReason] : null;
  return (
    <Item
      head={
        <>
          {reason && <span className={`tag ${f.reason === "wrong" || f.reason === "leak" ? "border-bad text-bad" : ""}`}>{reason}</span>}
          {f.message && <span className="tag">{MESSAGE_KIND_LABEL[f.message.kind] ?? f.message.kind}</span>}
          {f.message?.grade && <span className="text-ink-soft">Lớp {f.message.grade}</span>}
          <span className="ml-auto flex flex-wrap gap-x-2 text-ink-soft">
            <UserLink id={f.user.id} email={f.user.email} />
            <span>· {time(f.updatedAt)}</span>
          </span>
        </>
      }
      foot={
        <div className="flex flex-wrap items-center justify-between gap-2">
          {f.reviewedAt && (
            <span className="text-xs text-ink-soft">
              Đã xem {time(f.reviewedAt)}
              {f.reviewer && ` · ${f.reviewer}`}
            </span>
          )}
          <FeedbackReviewButton reviewed={Boolean(f.reviewedAt)} action={feedbackReviewedAction.bind(null, f.id, !f.reviewedAt)} />
        </div>
      }
    >
      {f.comment && (
        <p className="border-l-4 border-signal bg-signal-wash px-3 py-2 text-sm">
          <span className="font-semibold">Học sinh ghi: </span>
          {f.comment}
        </p>
      )}
      {f.message ? (
        <>
          {f.message.context && (
            <div className="text-sm">
              <p className="mb-1 text-xs font-bold text-ink-soft">{f.message.kind === "chat" ? "Học sinh hỏi" : "Đề bài"}</p>
              <div className="max-h-40 overflow-y-auto">
                <Markdown>{f.message.context}</Markdown>
              </div>
            </div>
          )}
          <details className="text-sm" open={f.message.content.length < 600}>
            <summary className="cursor-pointer text-xs font-bold text-ink-soft">Câu trả lời bị đánh giá</summary>
            <div className="mt-1 border-l-4 border-rule pl-3">
              <Markdown>{f.message.content}</Markdown>
            </div>
          </details>
        </>
      ) : (
        <p className="text-sm text-ink-soft">Nội dung đã bị xoá.</p>
      )}
    </Item>
  );
}
