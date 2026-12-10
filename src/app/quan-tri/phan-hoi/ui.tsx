import Link from "next/link";
import type { ReactNode } from "react";
import { reviewCounts } from "@/lib/admin/review";
import { REVIEW_STATES, reviewHref, type ReviewState } from "@/lib/admin/review-params";

export const FEEDBACK_BASE = "/quan-tri/phan-hoi";
export const QUESTIONS_BASE = "/quan-tri/phan-hoi/cau-hoi";
export const MODERATION_BASE = "/quan-tri/phan-hoi/kiem-duyet";

type Section = "feedback" | "questions" | "moderation";

/** Tiêu đề chung và 3 tab của mục Phản hồi, kèm số mục chờ xem. */
export async function ReviewHeader({ active }: { active: Section }) {
  const c = await reviewCounts();
  const tabs: { key: Section; href: string; label: string; count: number; hint: string }[] = [
    { key: "feedback", href: FEEDBACK_BASE, label: "Đánh giá không hữu ích", count: c.feedback, hint: "chờ xem" },
    { key: "questions", href: QUESTIONS_BASE, label: "Câu bị báo sai", count: c.questions, hint: "chờ xem" },
    { key: "moderation", href: MODERATION_BASE, label: "Bị kiểm duyệt chặn", count: c.moderated7d, hint: "7 ngày" },
  ];
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/quan-tri" className="link">
          ← Quản trị
        </Link>
      </p>
      <h1 className="display text-[2.25rem] sm:text-5xl">Phản hồi</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">
        Đánh giá không hữu ích, câu trắc nghiệm bị báo sai và câu hỏi bị kiểm duyệt chặn.
      </p>
      {/* Khe 2px trên nền mực làm đường kẻ giữa các ô */}
      <nav aria-label="Loại phản hồi" className="mb-4 grid gap-[2px] border-2 border-ink bg-ink sm:grid-cols-3">
        {tabs.map((t) => {
          const on = t.key === active;
          return (
            <Link
              key={t.key}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-12 items-center justify-between gap-2 px-3 py-2 text-sm font-semibold ${
                on ? "bg-ink text-paper" : "bg-paper hover:bg-wash"
              }`}
            >
              {t.label}
              <span className={`shrink-0 text-xs ${on ? "" : t.count > 0 && t.key !== "moderation" ? "text-bad" : "text-ink-soft"}`}>
                {t.count} {t.hint}
              </span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

/** Chờ xem / Đã xử lý. */
export function StateTabs({ base, state, counts }: { base: string; state: ReviewState; counts?: Partial<Record<ReviewState, number>> }) {
  return (
    <div role="group" aria-label="Trạng thái" className="mb-4 inline-flex self-start border-2 border-ink">
      {(Object.keys(REVIEW_STATES) as ReviewState[]).map((s, i) => {
        const on = s === state;
        return (
          <Link
            key={s}
            href={reviewHref(base, s)}
            aria-current={on ? "page" : undefined}
            className={`flex h-10 items-center gap-2 px-4 text-sm font-semibold ${i ? "border-l-2 border-ink" : ""} ${
              on ? "bg-ink text-paper" : "hover:bg-wash"
            }`}
          >
            {REVIEW_STATES[s].label}
            {counts?.[s] !== undefined && <span className="text-xs">{counts[s]}</span>}
          </Link>
        );
      })}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">{children}</p>;
}

export function Pager({ base, state, page, pages }: { base: string; state: ReviewState; page: number; pages: number }) {
  if (pages <= 1) return null;
  const cell = "flex h-12 items-center justify-center px-4 text-sm font-semibold";
  return (
    <nav aria-label="Phân trang" className="mt-4 flex justify-center">
      <div className="flex border-2 border-ink">
        {page > 1 ? (
          <Link href={reviewHref(base, state, page - 1)} rel="prev" className={`${cell} hover:bg-wash`}>
            ← Trước
          </Link>
        ) : (
          <span aria-hidden className={`${cell} text-ink-soft`}>
            ← Trước
          </span>
        )}
        <span className={`${cell} border-x-2 border-ink`} aria-current="page">
          Trang {page}/{pages}
        </span>
        {page < pages ? (
          <Link href={reviewHref(base, state, page + 1)} rel="next" className={`${cell} hover:bg-wash`}>
            Sau →
          </Link>
        ) : (
          <span aria-hidden className={`${cell} text-ink-soft`}>
            Sau →
          </span>
        )}
      </div>
    </nav>
  );
}

const vn = { timeZone: "Asia/Ho_Chi_Minh" } as const;
export const time = (d: Date) => d.toLocaleString("vi-VN", { ...vn, dateStyle: "short", timeStyle: "short" });

/** Khung một mục: đầu mục (ai, lúc nào, nhãn) + thân + chân (thao tác). */
export function Item({ head, children, foot }: { head: ReactNode; children: ReactNode; foot?: ReactNode }) {
  return (
    <li className="panel">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b-2 border-ink px-3 py-2 text-sm">{head}</div>
      <div className="flex flex-col gap-3 px-3 py-3">{children}</div>
      {foot && <div className="border-t-2 border-rule bg-wash px-3 py-2">{foot}</div>}
    </li>
  );
}

export function UserLink({ id, email }: { id: string | null; email: string | null }) {
  if (!id || !email) return <span className="text-ink-soft">(tài khoản đã xoá)</span>;
  return (
    <Link href={`/quan-tri/nguoi-dung/${id}`} className="link break-all">
      {email}
    </Link>
  );
}
