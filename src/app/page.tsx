import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { ConsentBanner } from "@/components/consent-banner";
import { consentPending } from "@/lib/account/profile";
import { requirePageUser } from "@/lib/session";
import { listRecentSessions, type RecentSessionView } from "@/lib/solve/service";
import { SolveStart } from "./solve-start";

export default function Home() {
  return (
    <main className="page flex flex-1 flex-col py-6">
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <HomeContent />
      </Suspense>
    </main>
  );
}

async function HomeContent() {
  const user = await requirePageUser();
  const pending = consentPending(user.profile);
  return (
    <>
      <AppHeader user={user} active="solve" />
      {pending && <ConsentBanner parentEmail={user.profile!.parentEmail} />}
      <h1 className="display text-[3rem] sm:text-[4.5rem]">
        Bí bài <span className="text-signal">nào?</span>
      </h1>
      <p className="mb-6 mt-3 max-w-md text-[0.9375rem] text-ink-soft">
        Chụp hoặc gõ đề. Mình gợi ý từng bước để bạn tự giải, bí quá mới xem lời giải.
      </p>
      <SolveStart defaultGrade={user.profile!.grade} imageAllowed={!pending} />
      <RecentSessions userId={user.id} />
    </>
  );
}

/** Đề có LaTeX → dòng chữ ngắn để liệt kê ($\frac{2}{3}$ → 2/3). */
function plain(md: string) {
  return md
    .replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2")
    .replace(/\\(cdot|times)/g, "·")
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[$\\{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const STATE: Record<RecentSessionView["status"], { label: string; cls: string }> = {
  open: { label: "Đang giải", cls: "" },
  solved: { label: "Tự giải", cls: "bg-signal text-[#0b1f3a] border-signal" },
  revealed: { label: "Lời giải", cls: "bg-ink text-paper" },
  abandoned: { label: "Bỏ dở", cls: "text-ink-soft border-rule" },
};

async function RecentSessions({ userId }: { userId: string }) {
  const sessions = await listRecentSessions(userId);
  if (sessions.length === 0) return null;
  const fmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
  return (
    <section aria-labelledby="recent" className="mt-12">
      <h2 id="recent" className="display mb-3 text-2xl">
        Bài gần đây
      </h2>
      <ul className="panel">
        {sessions.map((s) => {
          const st = STATE[s.status];
          return (
            <li key={s.id} className="[&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
              <Link href={`/giai/${s.id}`} className="grid h-12 grid-cols-[1fr_auto] items-center gap-3 px-3 hover:bg-wash">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate font-semibold">{plain(s.problemText)}</span>
                  <span className="hidden shrink-0 text-xs text-ink-soft sm:inline">{fmt.format(s.createdAt)}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span aria-hidden className="flex gap-0.5">
                    {Array.from({ length: s.maxHints }, (_, i) => (
                      <span key={i} className={`size-2.5 border-[1.5px] border-ink ${i < s.hintsUsed ? "bg-ink" : ""}`} />
                    ))}
                  </span>
                  <span className={`tag ${st.cls}`}>
                    {s.status === "open" && s.hintsUsed > 0 ? `Gợi ý ${s.hintsUsed}` : st.label}
                  </span>
                  <span className="sr-only">, đã dùng {s.hintsUsed} gợi ý</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
