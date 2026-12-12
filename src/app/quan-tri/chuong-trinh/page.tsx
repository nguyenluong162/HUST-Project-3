import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { requireAdminPage } from "@/lib/admin/guard";
import { groupByChapter } from "@/lib/curriculum/parse";
import { adminGradeCounts, adminListTopics, type AdminTopic } from "@/lib/curriculum/service";
import { createTopicAction, hideTopicAction, updateTopicAction } from "./actions";
import { TopicCreateForm, TopicEditForm, TopicHideButton } from "./controls";

export const metadata: Metadata = { title: "Danh mục SGK – Quản trị", robots: { index: false } };

const BASE = "/quan-tri/chuong-trinh";
const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

/** "?lop=7" → 7; thiếu hoặc sai → lớp 6 (giữa trọng tâm lớp 5–8). */
function parseGrade(v: string | string[] | undefined) {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : 6;
}

/** Danh mục chương/bài Toán 1–12 SGK Kết nối tri thức (C5, FR-ADMIN-05): xem theo lớp, sửa, ẩn, thêm bài. */
export default function AdminCurriculumPage({ searchParams }: PageProps<"/quan-tri/chuong-trinh">) {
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

async function Content({ searchParams }: { searchParams: PageProps<"/quan-tri/chuong-trinh">["searchParams"] }) {
  await requireAdminPage();
  const grade = parseGrade((await searchParams).lop);
  const [topics, counts] = await Promise.all([adminListTopics(grade), adminGradeCounts()]);
  const chapters = groupByChapter(topics);
  const chapterListId = `chuong-lop-${grade}`;
  const nextLessonNo = (topics.at(-1)?.lessonNo ?? 0) + 1;

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/quan-tri" className="link">
          ← Quản trị
        </Link>
      </p>
      <h1 className="display text-[2.25rem] sm:text-5xl">Danh mục SGK</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">
        Chương và bài Toán 1–12 bộ Kết nối tri thức. Dùng để gắn đề vào bài khi phân loại và khi tạo đề trắc nghiệm. Bài bị ẩn
        không được chọn nữa, đề cũ vẫn giữ liên kết.
      </p>

      {/* Khe 2px trên nền mực làm đường kẻ giữa các ô */}
      <nav aria-label="Chọn lớp" className="mb-6 grid grid-cols-4 gap-[2px] border-2 border-ink bg-ink sm:grid-cols-6 lg:grid-cols-12">
        {GRADES.map((g) => {
          const on = g === grade;
          const c = counts.get(g);
          return (
            <Link
              key={g}
              href={`${BASE}?lop=${g}`}
              aria-current={on ? "page" : undefined}
              className={`flex h-14 flex-col items-center justify-center text-sm font-semibold ${on ? "bg-ink text-paper" : "bg-paper hover:bg-wash"}`}
            >
              Lớp {g}
              <span className={`text-xs font-normal ${on ? "" : "text-ink-soft"}`}>{c?.active ?? 0} bài</span>
            </Link>
          );
        })}
      </nav>

      <datalist id={chapterListId}>
        {chapters.map((c) => (
          <option key={c.chapter} value={c.chapter} />
        ))}
      </datalist>

      {chapters.length === 0 ? (
        <p className="mb-6 border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">
          Lớp {grade} chưa có bài nào. Chạy migration để nạp dữ liệu gốc, hoặc thêm bài ở dưới.
        </p>
      ) : (
        <div className="mb-8 flex flex-col gap-4">
          {chapters.map((c) => (
            <section key={c.chapter} className="panel">
              <h2 className="display border-b-2 border-ink px-3 py-2 text-lg">{c.chapter}</h2>
              <ul>
                {c.topics.map((t) => (
                  <TopicRow key={t.id} t={t} chapterListId={chapterListId} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <section className="panel p-3">
        <h2 className="display mb-3 text-lg">Thêm bài vào lớp {grade}</h2>
        <TopicCreateForm grade={grade} nextLessonNo={nextLessonNo} chapterListId={chapterListId} action={createTopicAction} />
      </section>
    </>
  );
}

function TopicRow({ t, chapterListId }: { t: AdminTopic; chapterListId: string }) {
  const hidden = t.hiddenAt !== null;
  return (
    <li className="[&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 hover:bg-wash [&::-webkit-details-marker]:hidden">
          <span className={`min-w-0 flex-1 basis-56 ${hidden ? "text-ink-soft line-through" : ""}`}>
            <span className="font-semibold">Bài {t.lessonNo}.</span> {t.title}
          </span>
          <span className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
            {hidden && <span className="tag border-bad text-bad">Đã ẩn</span>}
            <span>{t.solves} bài giải</span>
            <span aria-hidden>·</span>
            <span>{t.quizzes} đề</span>
          </span>
          <span aria-hidden className="text-sm text-ink-soft group-open:rotate-90">
            ›
          </span>
        </summary>
        <div className="flex flex-col gap-4 border-t-2 border-dashed border-rule bg-wash/40 px-3 py-3">
          <TopicEditForm
            initial={{ chapter: t.chapter, lessonNo: t.lessonNo, title: t.title }}
            chapterListId={chapterListId}
            action={updateTopicAction.bind(null, t.id)}
          />
          <TopicHideButton hidden={hidden} action={hideTopicAction.bind(null, t.id)} />
        </div>
      </details>
    </li>
  );
}
