"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";

/** Mọi thứ modal cần về một bài, đã tính sẵn ở server (chỉ dữ liệu thuần để truyền xuống client). */
export interface LessonDetail {
  id: string;
  lessonNo: number;
  title: string;
  chapter: string;
  levelLabel: string;
  practiced: boolean;
  /** Tiến độ 0–100, làm tròn */
  percent: number;
  sessions: number;
  /** "đúng 5/5 câu, đề Trung bình" */
  lastText: string | null;
  /** "10/12" */
  lastDate: string | null;
  /** Độ chính xác gần đây 0–100, null khi chưa có */
  accuracy: number | null;
  /** Số câu (bài giải tính 2) đã dùng để tính độ chính xác */
  evidence: number;
  hint: string | null;
  /** Link tạo đề luyện; null khi bài thuộc lớp khác lớp trong hồ sơ (chỉ xem lại) */
  href: string | null;
  difficultyLabel: string | null;
  /** Mốc trần theo độ khó, 0–100, để vẽ vạch mốc trên thanh lớn */
  ceilings: { label: string; percent: number }[];
}

/** Thanh tiến độ liền: khung mực, phần đã đạt tô mực, chiều rộng đúng theo %. */
export function MasteryBar({ percent, className = "h-2.5 w-24" }: { percent: number; className?: string }) {
  return (
    <span aria-hidden className={`relative block flex-none border-[1.5px] border-ink bg-paper ${className}`}>
      <span className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${percent}%` }} />
    </span>
  );
}

/** Thanh + số %, dùng trong danh sách. Chữ mức chỉ hiện trong modal. */
export function MasteryMeter({ detail }: { detail: LessonDetail }) {
  if (!detail.practiced) return <span className="flex-none text-xs text-ink-soft">{detail.levelLabel}</span>;
  return (
    <span className="flex flex-none items-center gap-2">
      <MasteryBar percent={detail.percent} />
      <span className="w-9 text-right text-xs font-semibold tabular-nums">{detail.percent}%</span>
    </span>
  );
}

/**
 * Một bài bấm được: `children` là nội dung hàng (nằm trong nút), bấm vào mở modal chi tiết.
 * Dùng <dialog> gốc: tự giữ focus trong modal, Esc để đóng, focus quay lại nút khi đóng.
 */
export function LessonButton({ detail, className, children }: { detail: LessonDetail; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = `bai-${detail.id}-tieu-de`;
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => ref.current?.showModal()} className={`text-left ${className ?? ""}`}>
        {children}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] border-2 border-ink bg-paper p-0 text-ink backdrop:bg-[#0b1f3a]/45"
      >
        <LessonDetailView detail={detail} titleId={titleId} onClose={() => ref.current?.close()} />
      </dialog>
    </>
  );
}

function LessonDetailView({ detail: d, titleId, onClose }: { detail: LessonDetail; titleId: string; onClose: () => void }) {
  return (
    <div className="flex flex-col">
      <header className="flex items-start gap-3 border-b-2 border-ink px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-ink-soft">
            Bài {d.lessonNo} · {d.chapter}
          </p>
          <h2 id={titleId} className="display mt-1 text-xl">
            {d.title}
          </h2>
        </div>
        <button type="button" onClick={onClose} className="btn btn-sm -mr-1 flex-none px-0 size-9" aria-label="Đóng">
          <svg aria-hidden viewBox="0 0 12 12" className="size-3">
            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
          </svg>
        </button>
      </header>

      <section aria-label="Tiến độ" className="px-4 py-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="display text-4xl tabular-nums">{d.practiced ? `${d.percent}%` : "0%"}</span>
          <span className="text-sm font-semibold">{d.levelLabel}</span>
        </div>
        <div className="relative mt-3">
          <MasteryBar percent={d.practiced ? d.percent : 0} className="h-4 w-full" />
          {d.ceilings.map((c) => (
            <span key={c.label} aria-hidden className="absolute -top-1 -bottom-1 w-0.5 bg-signal" style={{ left: `calc(${c.percent}% - 1px)` }} />
          ))}
        </div>
        <div aria-hidden className="relative mt-1 h-4 text-[0.6875rem] text-ink-soft">
          {d.ceilings.map((c) => (
            <span key={c.label} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${c.percent}%` }}>
              {c.label}
            </span>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-soft">
          Vạch cam là mức cao nhất đạt được nếu chỉ làm đề {d.ceilings.map((c) => `${c.label} (${c.percent}%)`).join(", ")}.
          Muốn tới 100% phải làm tốt đề Khó.
        </p>
      </section>

      {d.practiced ? (
        <dl className="grid grid-cols-[auto_1fr] border-t-2 border-rule text-sm [&>dd]:border-b-2 [&>dd]:border-rule [&>dd]:px-4 [&>dd]:py-2.5 [&>dt]:border-b-2 [&>dt]:border-rule [&>dt]:py-2.5 [&>dt]:pl-4 [&>dt]:text-ink-soft">
          <dt>Đã luyện</dt>
          <dd className="font-semibold">{d.sessions} lần</dd>
          {d.lastText && (
            <>
              <dt>Lần gần nhất</dt>
              <dd>
                <span className="font-semibold">{d.lastText}</span>
                {d.lastDate && <span className="text-ink-soft"> · ngày {d.lastDate}</span>}
              </dd>
            </>
          )}
          {d.accuracy !== null && (
            <>
              <dt>Độ chính xác gần đây</dt>
              <dd>
                <span className="font-semibold">{d.accuracy}%</span>
                <span className="text-ink-soft"> · tính trên {Math.round(d.evidence)} câu</span>
              </dd>
            </>
          )}
        </dl>
      ) : (
        <p className="border-t-2 border-rule px-4 py-3 text-sm">Bạn chưa luyện bài này. Làm một đề trắc nghiệm theo bài để bắt đầu.</p>
      )}

      {d.hint && (
        <p className="mx-4 mt-4 border-2 border-dashed border-rule bg-wash px-3 py-2 text-sm">
          <span className="font-semibold">Để lên mức tiếp theo: </span>
          {d.hint}
        </p>
      )}

      {!d.href && (
        <p className="mx-4 mt-4 text-xs text-ink-soft">
          Bài này thuộc lớp khác lớp trong hồ sơ của bạn nên chỉ xem lại được. Đề luyện tạo theo lớp đang học; đổi lớp ở trang{" "}
          <Link href="/tai-khoan" className="link">
            Tài khoản
          </Link>
          .
        </p>
      )}

      <footer className="flex items-center justify-end gap-2 px-4 py-4">
        <button type="button" onClick={onClose} className="btn">
          Đóng
        </button>
        {d.href && (
          <Link href={d.href} className="btn btn-primary flex-1 sm:flex-none">
            Luyện{d.difficultyLabel ? ` đề ${d.difficultyLabel.toLowerCase()}` : ""}
          </Link>
        )}
      </footer>
    </div>
  );
}
