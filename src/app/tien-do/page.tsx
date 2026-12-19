import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { LEVEL_LABEL, MIN_EVIDENCE, practiceHref } from "@/lib/mastery/core";
import { gradeProgress, type LessonProgress } from "@/lib/mastery/service";
import { requirePageUser } from "@/lib/session";

/** Tiến độ học: mức thành thạo theo chương/bài của một lớp và 3 bài yếu nhất (FR-PROG-02). ?lop=N để xem lớp khác. */
export default function ProgressPage({ searchParams }: PageProps<"/tien-do">) {
  return (
    <AppShell active="progress">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </AppShell>
  );
}

function parseGrade(v: string | string[] | undefined): number | null {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

async function Content({ searchParams }: { searchParams: PageProps<"/tien-do">["searchParams"] }) {
  const user = await requirePageUser();
  const profileGrade = user.profile!.grade;
  const grade = parseGrade((await searchParams).lop) ?? profileGrade;
  const data = await gradeProgress(user.id, grade, profileGrade);
  const grades = data.grades.includes(grade) ? data.grades : [...data.grades, grade].sort((a, b) => a - b);

  return (
    <>
      <h1 className="display text-[2.25rem] sm:text-5xl">Tiến độ</h1>
      <p className="mt-2 text-[0.9375rem] text-ink-soft">
        Mức thành thạo từng bài của Toán {grade}, tính từ bài trắc nghiệm và bài giải của bạn.
      </p>

      {grades.length > 1 && (
        <nav aria-label="Chọn lớp" className="mt-6 flex flex-wrap border-2 border-ink bg-paper">
          {grades.map((g) => {
            const on = g === grade;
            return (
              <Link
                key={g}
                href={g === profileGrade ? "/tien-do" : `/tien-do?lop=${g}`}
                aria-current={on ? "page" : undefined}
                className={`flex h-12 min-w-24 flex-1 items-center justify-center px-3 text-sm font-semibold [&:not(:first-child)]:border-l-2 [&:not(:first-child)]:border-ink ${
                  on ? "bg-ink text-paper" : "hover:bg-wash"
                }`}
              >
                Toán {g}
              </Link>
            );
          })}
        </nav>
      )}

      <section aria-labelledby="can-luyen" className="mt-10">
        <h2 id="can-luyen" className="display mb-4 text-2xl">
          Nên luyện thêm
        </h2>
        {data.weakest.length > 0 ? (
          <ul className="panel">
            {data.weakest.map((l) => (
              <li key={l.id} className="flex items-stretch [&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
                <span className="display grid w-12 flex-none place-items-center border-r-2 border-ink text-lg" aria-hidden>
                  {l.lessonNo}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1 px-3 py-2.5">
                  <span className="text-sm font-semibold">
                    <span className="sr-only">Bài {l.lessonNo}. </span>
                    {l.title}
                  </span>
                  <span className="truncate text-xs text-ink-soft">{l.chapter}</span>
                  <Level lesson={l} />
                </div>
                <div className="flex flex-none items-center pr-3">
                  <Link href={practiceHref(l.id, l.score)} className="btn btn-sm">
                    Luyện<span className="sr-only"> bài {l.title}</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">
            {data.practiced === 0 ? (
              <>
                Chưa có dữ liệu của Toán {grade}. Hãy{" "}
                <Link href="/trac-nghiem/tao" className="link">
                  làm một đề trắc nghiệm
                </Link>{" "}
                chọn theo bài trong SGK, hoặc giải bài tập, để gia sư biết bạn cần luyện gì.
              </>
            ) : (
              "Chưa có bài nào cần luyện thêm. Bài nào mới luyện ít, bạn làm thêm vài câu để gia sư đánh giá chính xác hơn."
            )}
          </p>
        )}
      </section>

      <section aria-labelledby="theo-chuong" className="mt-10">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 id="theo-chuong" className="display text-2xl">
            Theo chương
          </h2>
          <span className="text-sm text-ink-soft">
            Đã luyện {data.practiced}/{data.total} bài
          </span>
        </div>
        {data.chapters.length === 0 ? (
          <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">Chưa có danh mục bài cho Toán {grade}.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {data.chapters.map((c) => {
              const practiced = c.lessons.filter((l) => l.evidence > 0).length;
              return (
                <details key={c.chapter} open={practiced > 0} className="panel group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-3 py-2 hover:bg-wash [&::-webkit-details-marker]:hidden">
                    <svg aria-hidden viewBox="0 0 12 12" className="size-3 flex-none transition-transform duration-120 group-open:rotate-90 motion-reduce:transition-none">
                      <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" />
                    </svg>
                    <span className="flex-1 text-sm font-semibold">{c.chapter}</span>
                    <span className="flex-none text-xs text-ink-soft">
                      <span className="sr-only">Đã luyện </span>
                      {practiced}/{c.lessons.length}
                      <span className="sr-only"> bài</span>
                    </span>
                  </summary>
                  <ul className="border-t-2 border-ink">
                    {c.lessons.map((l) => (
                      <li
                        key={l.id}
                        className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 [&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule"
                      >
                        <span className={`min-w-0 flex-1 basis-48 text-sm ${l.evidence > 0 ? "" : "text-ink-soft"}`}>
                          Bài {l.lessonNo}. {l.title}
                        </span>
                        <Level lesson={l} />
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
        )}
      </section>

      <p className="mt-10 border-2 border-dashed border-rule bg-paper px-4 py-3 text-xs text-ink-soft">
        Cách tính: mỗi câu trắc nghiệm theo bài là một lần luyện; mỗi bài giải tính như hai câu, tự giải không cần gợi ý được
        tính cao nhất, xem lời giải được tính thấp nhất. Lần luyện gần đây được tính nặng hơn, nên bạn tiến bộ thì mức sẽ lên.
        Bài cần ít nhất {MIN_EVIDENCE} lần luyện mới được đánh giá.
      </p>
    </>
  );
}

const CELLS = 5;

/** Thang 5 ô (như ô đánh dấu gợi ý) và chữ mức; chữ mang nghĩa, thang chỉ để nhìn nhanh. */
function Level({ lesson }: { lesson: LessonProgress }) {
  if (lesson.level === "chua-luyen") return <span className="flex-none text-xs text-ink-soft">{LEVEL_LABEL["chua-luyen"]}</span>;
  const rated = lesson.level !== "it-du-lieu";
  const filled = rated ? Math.round((lesson.score ?? 0) * CELLS) : 0;
  return (
    <span className="flex flex-none items-center gap-2">
      <span aria-hidden className="flex gap-0.5">
        {Array.from({ length: CELLS }, (_, i) => (
          <span key={i} className={`size-2.5 border-[1.5px] ${rated ? "border-ink" : "border-rule"} ${i < filled ? "bg-ink" : ""}`} />
        ))}
      </span>
      <span className={`w-24 text-xs font-semibold ${rated ? "" : "text-ink-soft"}`}>{LEVEL_LABEL[lesson.level]}</span>
    </span>
  );
}
