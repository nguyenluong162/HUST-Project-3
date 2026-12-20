import Link from "next/link";
import { DIFFICULTY_LABEL } from "@/lib/ai/prompts";
import { LEVEL_LABEL, practiceHref, progressPercent } from "@/lib/mastery/core";
import { practiceSuggestion } from "@/lib/mastery/service";

/**
 * "Hôm nay nên luyện" ở trang chủ (FR-PROG-03): một hàng gọn, không dùng cam (nút cam của trang là Gửi đề).
 * Chưa luyện bài nào, hoặc mọi bài đã luyện đều Vững, thì không hiện gì.
 */
export async function PracticeSuggestion({ userId, grade }: { userId: string; grade: number }) {
  const s = await practiceSuggestion(userId, grade).catch((e) => {
    console.error("[home] practiceSuggestion", e);
    return null;
  });
  if (!s) return null;
  return (
    <section aria-labelledby="nen-luyen" className="panel flex items-stretch">
      <span aria-hidden className="display grid w-12 flex-none place-items-center border-r-2 border-ink text-lg">
        {s.lessonNo}
      </span>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3 py-2">
        <h2 id="nen-luyen" className="text-xs font-bold">
          Hôm nay nên luyện
        </h2>
        <p className="truncate text-sm font-semibold">
          <span className="sr-only">Bài {s.lessonNo}. </span>
          {s.title}
        </p>
        <p className="text-xs text-ink-soft">
          {LEVEL_LABEL[s.level]} · {progressPercent(s.progress)}% · gợi ý đề {DIFFICULTY_LABEL[s.difficulty].toLowerCase()}
        </p>
      </div>
      <div className="flex flex-none flex-col items-end justify-center gap-1 pr-3">
        <Link href={practiceHref(s.topicId, s)} className="btn btn-sm">
          Luyện<span className="sr-only"> bài {s.title}</span>
        </Link>
        <Link href="/tien-do" className="link text-xs">
          Tiến độ
        </Link>
      </div>
    </section>
  );
}
