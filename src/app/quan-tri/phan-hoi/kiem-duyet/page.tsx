import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { requireAdminPage } from "@/lib/admin/guard";
import { listModerated } from "@/lib/admin/review";
import { parseReviewParams } from "@/lib/admin/review-params";
import { Empty, Item, MODERATION_BASE, Pager, ReviewHeader, time, UserLink } from "../ui";

export const metadata: Metadata = { title: "Bị kiểm duyệt chặn – Quản trị", robots: { index: false } };

const CATEGORY: Record<string, string> = { violence: "Bạo lực", sexual: "Tình dục", self_harm: "Tự hại" };

/** Câu hỏi bị kiểm duyệt chặn (A2): chỉ xem, để phát hiện chặn nhầm và học sinh cần được quan tâm. */
export default function ModeratedPage({ searchParams }: PageProps<"/quan-tri/phan-hoi/kiem-duyet">) {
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

async function Content({ searchParams }: { searchParams: PageProps<"/quan-tri/phan-hoi/kiem-duyet">["searchParams"] }) {
  await requireAdminPage();
  const { page } = parseReviewParams(await searchParams);
  const data = await listModerated(page);

  return (
    <>
      <ReviewHeader active="moderation" />
      <p className="mb-4 text-xs text-ink-soft">
        Câu hỏi học sinh gửi bị chặn, mới nhất ở trên. Nội dung nhạy cảm: chỉ dùng để phát hiện chặn nhầm và học sinh cần
        được quan tâm (nhóm “Tự hại”).
      </p>
      {data.items.length === 0 ? (
        <Empty>Chưa có câu hỏi nào bị chặn.</Empty>
      ) : (
        <ol className="flex flex-col gap-4">
          {data.items.map((m) => (
            <Item
              key={m.id}
              head={
                <>
                  <span className={`tag ${m.category === "self_harm" ? "border-bad text-bad" : ""}`}>
                    {CATEGORY[m.category] ?? m.category}
                  </span>
                  <span className="ml-auto flex flex-wrap gap-x-2 text-ink-soft">
                    <UserLink id={m.userId} email={m.email} />
                    <span>· {time(m.createdAt)}</span>
                  </span>
                </>
              }
            >
              <p className="whitespace-pre-wrap break-words text-sm">{m.content}</p>
            </Item>
          ))}
        </ol>
      )}
      <Pager base={MODERATION_BASE} state="" page={data.page} pages={data.pages} />
    </>
  );
}
