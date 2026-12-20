import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { DIFFICULTY_LABEL } from "@/lib/ai/prompts";
import { CEILING, describeLast, progressPercent, LEVEL_LABEL, practiceHref, progressHint, suggestedDifficulty } from "@/lib/mastery/core";
import { gradeProgress, type LessonProgress } from "@/lib/mastery/service";
import { requirePageUser } from "@/lib/session";
import { LessonButton, MasteryMeter, type LessonDetail } from "./lesson-dialog";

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
  const canPractice = grade === profileGrade;
  const grades = data.grades.includes(grade) ? data.grades : [...data.grades, grade].sort((a, b) => a - b);

  return (
    <>
      <h1 className="display text-[2.25rem] sm:text-5xl">Tiến độ</h1>
      <p className="mt-2 text-[0.9375rem] text-ink-soft">
        Mức thành thạo từng bài của Toán {grade}, tăng dần qua mỗi lần bạn làm trắc nghiệm hoặc giải bài. Bấm vào một bài để xem chi tiết.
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
        {data.toPractice.length > 0 ? (
          <ul className="panel">
            {data.toPractice.map((l) => {
              const d = detailOf(l, canPractice);
              return (
                <li key={l.id} className="flex items-stretch [&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
                  <LessonButton detail={d} className="flex min-w-0 flex-1 items-stretch hover:bg-wash">
                    <span className="display grid w-12 flex-none place-items-center border-r-2 border-ink text-lg" aria-hidden>
                      {l.lessonNo}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1 px-3 py-2.5">
                      <span className="text-sm font-semibold">
                        <span className="sr-only">Bài {l.lessonNo}. </span>
                        {l.title}
                      </span>
                      <span className="truncate text-xs text-ink-soft">{l.chapter}</span>
                      <MasteryMeter detail={d} />
                    </span>
                  </LessonButton>
                  {d.href && (
                    <span className="flex flex-none items-center px-3">
                      <Link href={d.href} className="btn btn-sm">
                        Luyện<span className="sr-only"> bài {l.title}</span>
                      </Link>
                    </span>
                  )}
                </li>
              );
            })}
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
              "Mọi bài bạn đã luyện đều Vững. Hãy chọn một bài mới trong danh sách dưới đây."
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
            Đã luyện {data.practiced}/{data.total} bài · Vững {data.mastered}
          </span>
        </div>
        {data.chapters.length === 0 ? (
          <p className="border-2 border-dashed border-rule bg-paper px-4 py-3 text-sm">Chưa có danh mục bài cho Toán {grade}.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {data.chapters.map((c) => {
              const practiced = c.lessons.filter((l) => l.sessions > 0).length;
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
                      <li key={l.id} className="[&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
                        <LessonButton
                          detail={detailOf(l, canPractice)}
                          className="flex min-h-12 w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 hover:bg-wash"
                        >
                          <span className={`min-w-0 flex-1 basis-48 text-sm ${l.sessions > 0 ? "" : "text-ink-soft"}`}>
                            Bài {l.lessonNo}. {l.title}
                          </span>
                          <MasteryMeter detail={detailOf(l, canPractice)} />
                        </LessonButton>
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
        )}
      </section>

      <div className="mt-10 border-2 border-dashed border-rule bg-paper px-4 py-3 text-xs text-ink-soft">
        <p className="font-semibold text-ink">Cách tính</p>
        <ul className="mt-1 list-disc space-y-1 pl-4">
          <li>
            Mỗi đề trắc nghiệm hay mỗi bài giải là một lần luyện. Làm đúng thì tiến thêm một phần quãng đường còn lại,
            làm sai thì lùi lại một ít. Lần đầu dù đúng hết cũng chỉ được khoảng 30%; cần khoảng 7 lần làm tốt đề Khó mới lên Vững.
          </li>
          <li>
            Mỗi độ khó có mốc trần: chỉ làm đề Dễ thì dừng dưới {pct(CEILING.de)}%, đề Trung bình hay bài giải dừng dưới{" "}
            {pct(CEILING["trung-binh"])}% ({LEVEL_LABEL.kha}). Muốn {LEVEL_LABEL.vung} phải làm tốt đề Khó.
          </li>
          <li>
            Bài giải: tự giải xong không cần gợi ý được tính như làm đúng hết, mỗi gợi ý trừ một ít; xem lời giải tính như
            làm sai. Từ lần thứ ba trong ngày ở cùng một bài, mỗi lần chỉ được tính một nửa, nên luyện rải ra nhiều ngày.
          </li>
          <li>
            Mức: dưới 40% là {LEVEL_LABEL["moi-bat-dau"]}, từ 40% là {LEVEL_LABEL["tien-bo"]}, từ 70% là {LEVEL_LABEL.kha}, từ 90% là{" "}
            {LEVEL_LABEL.vung}.
          </li>
        </ul>
      </div>
    </>
  );
}

const pct = (x: number) => Math.round(x * 100);

const DATE = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });

const CEILINGS = [
  { label: DIFFICULTY_LABEL.de, percent: pct(CEILING.de) },
  { label: DIFFICULTY_LABEL["trung-binh"], percent: pct(CEILING["trung-binh"]) },
];

/** Dữ liệu thuần cho hàng và modal của một bài. */
function detailOf(l: LessonProgress, canPractice: boolean): LessonDetail {
  const practiced = l.sessions > 0;
  return {
    id: l.id,
    lessonNo: l.lessonNo,
    title: l.title,
    chapter: l.chapter,
    levelLabel: LEVEL_LABEL[l.level],
    practiced,
    percent: progressPercent(l.progress),
    sessions: l.sessions,
    lastText: l.last ? describeLast(l.last) : null,
    lastDate: l.lastAt ? DATE.format(l.lastAt) : null,
    accuracy: l.evidence > 0 ? pct(l.score) : null,
    evidence: l.evidence,
    hint: progressHint(l),
    // Đề chỉ tạo theo lớp trong hồ sơ: bài của lớp khác thì chỉ xem lại, không có nút luyện
    href: canPractice ? practiceHref(l.id, practiced ? l : null) : null,
    difficultyLabel: practiced ? DIFFICULTY_LABEL[suggestedDifficulty(l)] : null,
    ceilings: CEILINGS,
  };
}
