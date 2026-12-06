import Link from "next/link";
import { plainProblem } from "@/lib/solve/plain";
import type { RecentSessionView } from "@/lib/solve/service";

const STATE: Record<RecentSessionView["status"], { label: string; cls: string }> = {
  open: { label: "Đang giải", cls: "" },
  solved: { label: "Tự giải", cls: "bg-signal text-[#0b1f3a] border-signal" },
  revealed: { label: "Lời giải", cls: "bg-ink text-paper" },
  abandoned: { label: "Bỏ dở", cls: "text-ink-soft border-rule" },
};

const fmt = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
});

/** Danh sách bài giải: đề, thời điểm, số gợi ý đã dùng, trạng thái. */
export function SessionList({ sessions }: { sessions: RecentSessionView[] }) {
  return (
    <ul className="panel">
      {sessions.map((s) => {
        const st = STATE[s.status];
        return (
          <li key={s.id} className="[&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
            <Link href={`/giai/${s.id}`} className="grid h-12 grid-cols-[1fr_auto] items-center gap-3 px-3 hover:bg-wash">
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="truncate font-semibold">{plainProblem(s.problemText)}</span>
                <span className="hidden shrink-0 text-xs text-ink-soft sm:inline">{fmt.format(s.createdAt)}</span>
              </span>
              <span className="flex items-center gap-2">
                <span aria-hidden className="flex gap-0.5">
                  {Array.from({ length: s.maxHints }, (_, i) => (
                    <span key={i} className={`size-2.5 border-[1.5px] border-ink ${i < s.hintsUsed ? "bg-ink" : ""}`} />
                  ))}
                </span>
                <span className={`tag ${st.cls}`}>{s.status === "open" && s.hintsUsed > 0 ? `Gợi ý ${s.hintsUsed}` : st.label}</span>
                <span className="sr-only">, đã dùng {s.hintsUsed} gợi ý</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
